import mongoose from 'mongoose';
import Event from '../models/Event.js';
import Organizer from '../models/Organizer.js';
import Registration from '../models/Registration.js';
import EmailTemplate from '../models/EmailTemplate.js';
import EmailCampaign from '../models/EmailCampaign.js';
import EmailDelivery from '../models/EmailDelivery.js';
import Certificate from '../models/Certificate.js';
import { certificateClaimUrl, certificatePdf } from './certificates.js';
import {
  DEFAULT_EMAIL_TEMPLATES,
  buildPlaceholderValues,
  renderEmailContent,
} from '../../shared/emailTemplates.js';
import { getEmailProviderName, getEmailQueueDelay, sendEmail } from './emailProvider.js';

const CONCURRENCY_LIMIT = 3;
const MAX_ATTEMPTS = 5;
const STALE_PROCESSING_MS = 5 * 60 * 1000;
// Resend retains idempotency keys for 24 hours. Leave time for the queue to drain.
const UNCERTAIN_RETRY_MS = 23 * 60 * 60 * 1000;
const uncertaintyCutoff = () => new Date(Date.now() - UNCERTAIN_RETRY_MS);

let queueRunning = false;
let queueReschedule = false;
let activeClaims = 0;
let queueWaitingForSlot = false;
let queueWakeTimer;
const queueConcurrency = () => getEmailProviderName() === 'gmail' ? 1 : CONCURRENCY_LIMIT;

export function isEmailRetryHeld(delivery) {
  return Boolean(delivery.uncertainSince) && (
    getEmailProviderName() !== 'resend' ||
    ['gmail', 'mailjet'].includes(delivery.provider) ||
    delivery.uncertainSince <= uncertaintyCutoff()
  );
}

export async function ensureDefaultTemplates(eventId) {
  if (!await Event.exists({ _id: eventId, emailTemplatesInitialized: true })) {
    await mongoose.connection.transaction(async (session) => {
      const claimed = await Event.updateOne(
        { _id: eventId, emailTemplatesInitialized: { $ne: true } },
        { $set: { emailTemplatesInitialized: true } },
        { session, timestamps: false }
      );
      if (!claimed.modifiedCount) return;
      const existingTypes = await EmailTemplate.distinct('type', { eventId, isDefault: true }).session(session);
      const missing = DEFAULT_EMAIL_TEMPLATES.filter((template) => !existingTypes.includes(template.type));
      await EmailTemplate.insertMany(missing.map((template) => ({ ...template, eventId })), { session });
    });
  }
  return EmailTemplate.find({ eventId }).sort({ isDefault: -1, createdAt: 1 }).lean();
}

export async function syncCampaignStats(campaignId) {
  const id = new mongoose.Types.ObjectId(campaignId);
  // Recompute if another worker published a newer aggregate while this one was reading.
  while (true) {
    const campaign = await EmailCampaign.findById(id).select('__v completedAt').lean();
    if (!campaign) return null;
    const updated = await updateCampaignStats(id, campaign);
    if (updated) return updated;
  }
}

async function updateCampaignStats(campaignId, campaign) {
  const rows = await EmailDelivery.aggregate([
    { $match: { campaignId } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const counts = {
    pending: 0,
    processing: 0,
    provider_accepted: 0,
    delivered: 0,
    bounced: 0,
    failed: 0,
  };
  for (const row of rows) {
    counts[row._id] = row.count;
  }

  const totalRecipients =
    counts.pending +
    counts.processing +
    counts.provider_accepted +
    counts.delivered +
    counts.bounced +
    counts.failed;

  const acceptedCount = counts.provider_accepted + counts.delivered;
  const failedCount = counts.failed + counts.bounced;

  let status = 'pending';
  let completedAt = null;
  if (counts.processing > 0 || (counts.pending > 0 && (acceptedCount > 0 || failedCount > 0))) {
    status = 'processing';
  } else if (counts.pending > 0) {
    status = 'pending';
  } else if (totalRecipients > 0 && failedCount === totalRecipients) {
    status = 'failed';
    completedAt = new Date();
  } else if (failedCount > 0) {
    status = 'completed_with_errors';
    completedAt = new Date();
  } else if (totalRecipients > 0) {
    status = 'completed';
    completedAt = new Date();
  }

  return EmailCampaign.findOneAndUpdate(
    { _id: campaignId, __v: campaign.__v ?? { $exists: false } },
    {
      $inc: { __v: 1 },
      $set: {
        totalRecipients,
        pendingCount: counts.pending,
        processingCount: counts.processing,
        acceptedCount,
        failedCount,
        status,
        completedAt: completedAt ? campaign.completedAt || completedAt : null,
      },
    },
    { returnDocument: 'after' }
  ).lean();
}

async function deliverClaimedRecord(delivery) {
  const claim = { _id: delivery._id, status: 'processing', attemptCount: delivery.attemptCount };
  const finish = (fields) => EmailDelivery.updateOne(claim, {
    $set: { ...fields, processingStartedAt: null },
  });
  let outcome;
  try {
    if (isEmailRetryHeld(delivery)) {
      await finish({ status: 'failed', lastError: 'Provider acceptance is unknown. This message is held for review.' });
      return { status: 'failed' };
    }
    const [campaign, event, registration] = await Promise.all([
      EmailCampaign.findById(delivery.campaignId).lean(),
      Event.findById(delivery.eventId).lean(),
      delivery.registrationId ? Registration.findById(delivery.registrationId).lean() : null,
    ]);

    if (!campaign || !event || !registration || registration.status !== 'active' ||
        registration.email !== delivery.recipientEmail) {
      await finish({ status: 'failed', lastError: 'The event, campaign, or original active recipient is no longer available.' });
      return { status: 'failed' };
    }

    const organizer = await Organizer.findById(event.organizerId).select('name').lean();
    const values = buildPlaceholderValues({
      event,
      registration,
      organizerName: organizer?.name || 'Event Organizer',
    });

    const rendered = renderEmailContent({
      subject: campaign.subject,
      body: campaign.body,
      values,
    });

    let attachments;
    if (delivery.kind === 'certificate') {
      const certificate = await Certificate.findOne({
        status: { $ne: 'revoked' },
        _id: delivery.certificateId, eventId: delivery.eventId, registrationId: delivery.registrationId,
        recipientEmail: delivery.recipientEmail,
      }).lean();
      if (!certificate) {
        await finish({ status: 'failed', lastError: 'The issued certificate is unavailable.' });
        return { status: 'failed' };
      }
      rendered.text += '\n\nSign in with this email to claim your certificate: ' + certificateClaimUrl(certificate);
      attachments = [{ filename: 'eventflow-certificate.pdf', content: await certificatePdf(certificate), contentType: 'application/pdf' }];
    }
    const result = await sendEmail({
      to: delivery.recipientEmail,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      ...(attachments ? { attachments, html: undefined } : {}),
      idempotencyKey: delivery.idempotencyKey || `delivery-${delivery._id}`,
    });

    if (result.ok) {
      outcome = { status: 'provider_accepted', messageId: result.messageId };
      await finish({
        status: outcome.status,
        providerMessageId: result.messageId,
        lastError: null,
        uncertainSince: null,
        sentAt: new Date(),
      });
    } else {
      const error = delivery.kind === 'certificate' ? 'Certificate email was not accepted by the provider.' : result.error;
      outcome = { status: 'failed', error, uncertain: result.uncertain };
      await finish({
        status: outcome.status,
        lastError: error,
        ...(result.uncertain ? { uncertainSince: delivery.uncertainSince || delivery.processingStartedAt } : {}),
      });
    }
    return outcome;
  } catch {
    if (outcome?.status === 'provider_accepted') {
      // Preserve the claim for recovery if the provider accepted but the database write failed.
      console.error('[EmailQueue] Could not persist provider acceptance.');
      return outcome;
    }
    if (outcome?.uncertain) {
      // Leave the attempt in processing so restart recovery preserves the uncertainty.
      console.error('[EmailQueue] Could not persist an uncertain provider result.');
      return outcome;
    }
    await finish({ status: 'failed', lastError: 'Unexpected email processing error.' }).catch(() => {});
    return { status: 'failed', error: 'Unexpected email processing error.' };
  } finally {
    await syncCampaignStats(delivery.campaignId).catch(() => {
      console.error('[EmailQueue] Could not refresh campaign counts.');
    });
  }
}

async function claimNextPendingDelivery(deliveryId) {
  const provider = getEmailProviderName();
  return EmailDelivery.findOneAndUpdate(
    {
      ...(deliveryId ? { _id: deliveryId } : {}),
      status: 'pending',
      attemptCount: { $lt: MAX_ATTEMPTS },
    },
    [{
      $set: {
        status: 'processing',
        processingStartedAt: new Date(),
        attemptCount: { $add: [{ $ifNull: ['$attemptCount', 0] }, 1] },
        // Preserve the previous provider while retrying an uncertain attempt.
        provider: { $cond: [{ $ifNull: ['$uncertainSince', false] }, '$provider', provider === 'unsupported' ? null : provider] },
      },
    }],
    { sort: { createdAt: 1 }, returnDocument: 'after', updatePipeline: true }
  ).lean();
}

async function processPendingDelivery(deliveryId) {
  if (getEmailQueueDelay()) {
    kickEmailQueue();
    return null;
  }
  if (activeClaims >= queueConcurrency()) {
    queueWaitingForSlot = true;
    return null;
  }
  activeClaims += 1;
  try {
    const claimed = await claimNextPendingDelivery(deliveryId);
    return claimed ? await deliverClaimedRecord(claimed) : null;
  } finally {
    activeClaims -= 1;
    if (queueWaitingForSlot) {
      queueWaitingForSlot = false;
      kickEmailQueue();
    }
  }
}

async function workerLoop() {
  while (await processPendingDelivery()) {
    // A worker keeps its slot only while claiming and processing a delivery.
  }
}

export function kickEmailQueue() {
  const delay = getEmailQueueDelay();
  if (delay) {
    queueWakeTimer ??= setTimeout(() => {
      queueWakeTimer = undefined;
      kickEmailQueue();
    }, delay).unref();
    return;
  }
  if (queueRunning) {
    queueReschedule = true;
    return;
  }
  queueRunning = true;
  setImmediate(async () => {
    try {
      do {
        queueReschedule = false;
        const workers = Array.from({ length: queueConcurrency() }, () => workerLoop());
        const results = await Promise.allSettled(workers);
        if (results.some((result) => result.status === 'rejected')) {
          console.error('[EmailQueue] A worker could not claim a delivery.');
        }
      } while (queueReschedule);
    } catch (error) {
      console.error('[EmailQueue] Worker error:', error?.message);
    } finally {
      queueRunning = false;
    }
  });
}

/** Resumes pending work and records interrupted attempts for manual retry. */
export async function recoverInterruptedEmailJobs() {
  try {
    const cutoff = new Date(Date.now() - STALE_PROCESSING_MS);
    const stale = await EmailDelivery.find({
      status: 'processing',
      processingStartedAt: { $lte: cutoff },
    }).select('_id campaignId').lean();

    if (stale.length) {
      await EmailDelivery.updateMany(
        {
          _id: { $in: stale.map((d) => d._id) },
          status: 'processing',
          processingStartedAt: { $lte: cutoff },
        },
        [{
          $set: {
            status: 'failed',
            lastError: {
              $cond: [
                { $eq: ['$provider', 'gmail'] },
                'Gmail acceptance is unknown after an interruption. Review before sending a new message.',
                'Delivery interrupted before provider confirmation.',
              ],
            },
            uncertainSince: { $ifNull: ['$uncertainSince', '$processingStartedAt'] },
            processingStartedAt: null,
          },
        }],
        { updatePipeline: true }
      );
      const campaignIds = [...new Set(stale.map((d) => String(d.campaignId)))];
      for (const cid of campaignIds) {
        await syncCampaignStats(cid);
      }
    }

    const staleCampaigns = EmailCampaign.find({
      status: { $in: ['pending', 'processing'] },
      updatedAt: { $lte: cutoff },
    }).select('_id').lean().cursor();
    for await (const campaign of staleCampaigns) {
      await syncCampaignStats(campaign._id);
    }

    const pendingCount = await EmailDelivery.countDocuments({ status: 'pending' });
    if (pendingCount > 0) {
      kickEmailQueue();
    }
  } catch (error) {
    console.error('[EmailQueue] Recovery check failed:', error?.name);
  }
}

export async function retryFailedCampaignDeliveries(campaignId, eventId) {
  const safelyRetryable = [{ uncertainSince: null }];
  if (getEmailProviderName() === 'resend') {
    safelyRetryable.push({ provider: { $nin: ['gmail', 'mailjet'] }, uncertainSince: { $gt: uncertaintyCutoff() } });
  }
  const result = await EmailDelivery.updateMany(
    {
      campaignId, eventId, status: 'failed', attemptCount: { $lt: MAX_ATTEMPTS },
      $or: safelyRetryable,
    },
    { $set: { status: 'pending', processingStartedAt: null } }
  );
  if (result.modifiedCount > 0) {
    kickEmailQueue();
  }
  const campaign = await syncCampaignStats(campaignId);
  return { retriedCount: result.modifiedCount, campaign };
}

/**
 * Sends an automatic registration confirmation email after a registration has been committed.
 * Never throws; email failures never roll back or invalidate a registration.
 */
export async function sendRegistrationConfirmationEmail({ event, registration }) {
  try {
    if (!event || !registration) return { status: 'skipped' };
    if (event.autoConfirmEmail === false) return { status: 'disabled' };

    const idempotencyKey = `auto_confirm:${event._id}:${registration._id}`;
    const existing = await EmailDelivery.findOne({ idempotencyKey }).lean();
    if (existing) {
      return { status: 'duplicate_prevented', deliveryStatus: existing.status };
    }

    const templates = await ensureDefaultTemplates(event._id);
    const template = templates.find((t) => t.type === 'registration_confirmation')
      || DEFAULT_EMAIL_TEMPLATES.find((t) => t.type === 'registration_confirmation');

    let delivery;
    try {
      delivery = await mongoose.connection.transaction(async (session) => {
        const campaign = await new EmailCampaign({
          eventId: event._id,
          organizerId: event.organizerId,
          templateId: template?._id || null,
          kind: 'auto_confirmation',
          name: `Auto Confirmation — ${registration.fullName}`,
          subject: template.subject,
          body: template.body,
          recipientFilter: {
            scope: 'single',
            registrationIds: [registration._id],
          },
          totalRecipients: 1,
          pendingCount: 1,
          status: 'pending',
          startedAt: new Date(),
        }).save({ session });
        return new EmailDelivery({
          campaignId: campaign._id,
          eventId: event._id,
          templateId: template?._id || null,
          registrationId: registration._id,
          recipientName: registration.fullName,
          recipientEmail: registration.email,
          kind: 'auto_confirmation',
          idempotencyKey,
          status: 'pending',
        }).save({ session });
      });
    } catch (error) {
      if (error?.code === 11000) return { status: 'duplicate_prevented' };
      throw error;
    }

    const outcome = await processPendingDelivery(delivery._id);
    if (!outcome) {
      kickEmailQueue();
      return { status: 'pending' };
    }
    return { status: outcome.status, error: outcome.error || null };
  } catch (error) {
    console.error('[AutoConfirmEmail] Failed safely:', error?.name);
    return { status: 'failed', error: 'Unable to send confirmation email.' };
  }
}
