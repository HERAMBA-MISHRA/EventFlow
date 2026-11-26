import express from 'express';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import EmailTemplate from '../models/EmailTemplate.js';
import EmailCampaign from '../models/EmailCampaign.js';
import EmailDelivery from '../models/EmailDelivery.js';
import { doubleCsrfProtection } from '../middleware/csrf.js';
import {
  EMAIL_PLACEHOLDERS,
  EMAIL_TEMPLATE_TYPES,
  buildPlaceholderValues,
  getSamplePlaceholderValues,
  renderEmailContent,
} from '../../shared/emailTemplates.js';
import {
  createCampaignSchema,
  emailSettingsSchema,
  previewEmailSchema,
  templateCreateSchema,
  templateUpdateSchema,
  testEmailSchema,
} from '../validators/email.js';
import { getEmailProviderStatus, sendEmail } from '../services/emailProvider.js';
import {
  ensureDefaultTemplates,
  isEmailRetryHeld,
  kickEmailQueue,
  retryFailedCampaignDeliveries,
} from '../services/emailQueue.js';

const router = express.Router({ mergeParams: true });

const sendLimiter = rateLimit({
  windowMs: 60_000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    code: 'EMAIL_RATE_LIMITED',
    message: 'Too many email send requests. Please wait a minute before trying again.',
  },
  skip: () => process.env.NODE_ENV === 'test' && process.env.TEST_SKIP_RATE_LIMIT === 'true',
});

const isValidObjectId = (id) => mongoose.isObjectIdOrHexString(id);

function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const issues = result.error.issues || [];
      return res.status(400).json({
        success: false,
        code: 'VALIDATION_ERROR',
        message: issues[0]?.message || 'Invalid email request payload.',
        errors: issues.map((issue) => ({
          field: Array.isArray(issue.path) ? issue.path.join('.') : String(issue.path || ''),
          message: issue.message,
        })),
      });
    }
    req.validatedData = result.data;
    next();
  };
}

// Enforce event ownership for every /api/events/:id/emails/* endpoint
router.use(async (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, code: 'INVALID_ID', message: 'Invalid event ID.' });
  }
  try {
    const event = await Event.findOne({ _id: req.params.id, organizerId: req.user._id }).lean();
    if (!event) {
      return res.status(404).json({ success: false, code: 'EVENT_NOT_FOUND', message: 'Event not found.' });
    }
    req.event = event;
    next();
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/events/:id/emails/overview
 */
router.get('/overview', async (req, res, next) => {
  try {
    const eventId = req.event._id;
    const [templates, campaigns, deliveryStats] = await Promise.all([
      ensureDefaultTemplates(eventId),
      EmailCampaign.find({ eventId }).sort({ createdAt: -1 }).limit(20).lean(),
      EmailDelivery.aggregate([
        { $match: { eventId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const counts = {
      pending: 0,
      processing: 0,
      provider_accepted: 0,
      delivered: 0,
      bounced: 0,
      failed: 0,
    };
    for (const row of deliveryStats) counts[row._id] = row.count;

    const eligibleRecipients = await Registration.countDocuments({ eventId, status: 'active' });

    res.json({
      success: true,
      provider: getEmailProviderStatus(),
      autoConfirmEmail: req.event.autoConfirmEmail !== false,
      placeholders: EMAIL_PLACEHOLDERS,
      templateTypes: EMAIL_TEMPLATE_TYPES,
      stats: {
        templates: templates.length,
        campaigns: await EmailCampaign.countDocuments({ eventId, kind: 'campaign' }),
        eligibleRecipients,
        accepted: counts.provider_accepted + counts.delivered,
        pending: counts.pending + counts.processing,
        failed: counts.failed + counts.bounced,
      },
      campaigns,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/events/:id/emails/settings
 */
router.patch('/settings', doubleCsrfProtection, validateBody(emailSettingsSchema), async (req, res, next) => {
  try {
    const updated = await Event.findOneAndUpdate(
      { _id: req.event._id, organizerId: req.user._id },
      { $set: { autoConfirmEmail: req.validatedData.autoConfirmEmail } },
      { returnDocument: 'after' }
    ).lean();
    res.json({ success: true, autoConfirmEmail: updated.autoConfirmEmail !== false });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/events/:id/emails/templates
 */
router.get('/templates', async (req, res, next) => {
  try {
    const templates = await ensureDefaultTemplates(req.event._id);
    res.json({ success: true, templates });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/events/:id/emails/templates
 */
router.post('/templates', doubleCsrfProtection, validateBody(templateCreateSchema), async (req, res, next) => {
  try {
    const template = await EmailTemplate.create({
      ...req.validatedData,
      eventId: req.event._id,
      isDefault: false,
    });
    res.status(201).json({ success: true, template });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/events/:id/emails/templates/:templateId
 */
router.patch('/templates/:templateId', doubleCsrfProtection, validateBody(templateUpdateSchema), async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.templateId)) {
      return res.status(400).json({ success: false, code: 'INVALID_ID', message: 'Invalid template ID.' });
    }
    const template = await EmailTemplate.findOneAndUpdate(
      { _id: req.params.templateId, eventId: req.event._id },
      { $set: req.validatedData },
      { returnDocument: 'after', runValidators: true }
    );
    if (!template) {
      return res.status(404).json({ success: false, code: 'TEMPLATE_NOT_FOUND', message: 'Email template not found.' });
    }
    res.json({ success: true, template });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/events/:id/emails/templates/:templateId/duplicate
 */
router.post('/templates/:templateId/duplicate', doubleCsrfProtection, async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.templateId)) {
      return res.status(400).json({ success: false, code: 'INVALID_ID', message: 'Invalid template ID.' });
    }
    const source = await EmailTemplate.findOne({ _id: req.params.templateId, eventId: req.event._id }).lean();
    if (!source) {
      return res.status(404).json({ success: false, code: 'TEMPLATE_NOT_FOUND', message: 'Email template not found.' });
    }
    const duplicate = await EmailTemplate.create({
      eventId: req.event._id,
      name: `${source.name} (Copy)`.slice(0, 120),
      type: source.type,
      subject: source.subject,
      body: source.body,
      isDefault: false,
    });
    res.status(201).json({ success: true, template: duplicate });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/events/:id/emails/templates/:templateId
 */
router.delete('/templates/:templateId', doubleCsrfProtection, async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.templateId)) {
      return res.status(400).json({ success: false, code: 'INVALID_ID', message: 'Invalid template ID.' });
    }
    const deleted = await EmailTemplate.findOneAndDelete({
      _id: req.params.templateId,
      eventId: req.event._id,
    });
    if (!deleted) {
      return res.status(404).json({ success: false, code: 'TEMPLATE_NOT_FOUND', message: 'Email template not found.' });
    }
    res.json({ success: true, message: 'Template deleted.' });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/events/:id/emails/preview
 */
router.post('/preview', doubleCsrfProtection, validateBody(previewEmailSchema), async (req, res, next) => {
  try {
    const { subject, body, registrationId } = req.validatedData;
    let registration = null;
    if (registrationId) {
      registration = await Registration.findOne({
        _id: registrationId,
        eventId: req.event._id,
        status: { $ne: 'removed' },
      }).lean();
      if (!registration) {
        return res.status(404).json({
          success: false,
          code: 'PARTICIPANT_NOT_FOUND',
          message: 'Selected participant not found in this event.',
        });
      }
    }

    const values = registration
      ? buildPlaceholderValues({ event: req.event, registration, organizerName: req.user.name })
      : getSamplePlaceholderValues(req.event, req.user.name);

    const rendered = renderEmailContent({ subject, body, values });
    res.json({
      success: true,
      isSample: !registration,
      preview: {
        ...rendered,
        recipientName: values.participantName,
        recipientEmail: values.participantEmail,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/events/:id/emails/test
 * Sends a single test email strictly to the authenticated organizer's own email address.
 */
router.post('/test', doubleCsrfProtection, sendLimiter, validateBody(testEmailSchema), async (req, res, next) => {
  try {
    const { subject, body, registrationId } = req.validatedData;
    let registration = null;
    if (registrationId) {
      registration = await Registration.findOne({
        _id: registrationId,
        eventId: req.event._id,
        status: { $ne: 'removed' },
      }).lean();
      if (!registration) {
        return res.status(404).json({
          success: false,
          code: 'PARTICIPANT_NOT_FOUND',
          message: 'Selected participant not found in this event.',
        });
      }
    }

    const values = registration
      ? buildPlaceholderValues({ event: req.event, registration, organizerName: req.user.name })
      : getSamplePlaceholderValues(req.event, req.user.name);

    const rendered = renderEmailContent({
      subject: `[TEST] ${subject}`,
      body,
      values,
    });

    const result = await sendEmail({
      to: req.user.email,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });

    if (!result.ok) {
      const status = { PROVIDER_NOT_CONFIGURED: 503, GMAIL_THROTTLED: 429 }[result.code] || 502;
      return res.status(status).json({
        success: false,
        code: result.code || 'TEST_EMAIL_FAILED',
        message: result.error || 'Failed to send test email.',
      });
    }

    res.json({
      success: true,
      message: `Test email accepted by provider for ${req.user.email}.`,
      messageId: result.messageId || null,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Resolves eligible active recipients strictly on the backend.
 */
async function resolveRecipients(eventId, filter) {
  const query = { eventId, status: 'active' };
  if (filter.scope === 'selected') {
    if (!filter.registrationIds?.length) return [];
    query._id = { $in: filter.registrationIds };
  } else if (filter.scope === 'filtered' && filter.q) {
    const regex = new RegExp(filter.q.replace(/[|\\{}()[\]^$+*?.]/g, '\\$&'), 'i');
    query.$or = [{ fullName: regex }, { email: regex }, { registrationId: regex }];
  }
  return Registration.find(query).select('_id fullName email registrationId').lean();
}

router.get('/recipients', async (req, res) => {
  const recipients = await resolveRecipients(req.event._id, { scope: 'all_active' });
  res.json({ success: true, recipients });
});

/**
 * GET /api/events/:id/emails/campaigns
 */
router.get('/campaigns', async (req, res, next) => {
  try {
    const campaigns = await EmailCampaign.find({ eventId: req.event._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.json({ success: true, campaigns });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/events/:id/emails/campaigns
 */
router.post('/campaigns', doubleCsrfProtection, sendLimiter, validateBody(createCampaignSchema), async (req, res, next) => {
  try {
    const { name, templateId, subject, body, recipientFilter, expectedRecipientCount } = req.validatedData;
    const eventId = req.event._id;

    if (templateId) {
      const tpl = await EmailTemplate.findOne({ _id: templateId, eventId }).lean();
      if (!tpl) {
        return res.status(404).json({ success: false, code: 'TEMPLATE_NOT_FOUND', message: 'Selected template does not belong to this event.' });
      }
    }

    const recipients = await resolveRecipients(eventId, recipientFilter);
    if (expectedRecipientCount !== undefined && expectedRecipientCount !== recipients.length) {
      return res.status(409).json({
        success: false,
        code: 'RECIPIENTS_CHANGED',
        message: 'The recipient count changed. Review the updated selection before sending.',
      });
    }

    if (!recipients.length) {
      return res.status(400).json({
        success: false,
        code: 'NO_ELIGIBLE_RECIPIENTS',
        message: 'No active eligible participants match your recipient selection.',
      });
    }

    const campaign = await mongoose.connection.transaction(async (session) => {
      const campaign = await new EmailCampaign({
        eventId,
        organizerId: req.user._id,
        templateId: templateId || null,
        kind: 'campaign',
        name,
        subject,
        body,
        recipientFilter: {
          scope: recipientFilter.scope,
          q: recipientFilter.q || '',
          status: 'active',
          registrationIds: recipientFilter.scope === 'selected' ? recipients.map((r) => r._id) : [],
        },
        totalRecipients: recipients.length,
        pendingCount: recipients.length,
        status: 'pending',
        startedAt: new Date(),
      }).save({ session });

      const deliveries = recipients.map((recipient) => ({
        campaignId: campaign._id,
        eventId,
        templateId: templateId || null,
        registrationId: recipient._id,
        recipientName: recipient.fullName,
        recipientEmail: recipient.email,
        kind: 'campaign',
        status: 'pending',
      }));

      await EmailDelivery.insertMany(deliveries, { session });
      return campaign;
    });
    kickEmailQueue();

    res.status(201).json({
      success: true,
      campaign,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/events/:id/emails/campaigns/:campaignId
 */
router.get('/campaigns/:campaignId', async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.campaignId)) {
      return res.status(400).json({ success: false, code: 'INVALID_ID', message: 'Invalid campaign ID.' });
    }
    const campaign = await EmailCampaign.findOne({
      _id: req.params.campaignId,
      eventId: req.event._id,
    }).lean();

    if (!campaign) {
      return res.status(404).json({ success: false, code: 'CAMPAIGN_NOT_FOUND', message: 'Email campaign not found.' });
    }

    const deliveries = await EmailDelivery.find({
      campaignId: campaign._id,
      eventId: req.event._id,
    })
      .sort({ createdAt: 1 })
      .lean();

    res.json({
      success: true,
      campaign,
      deliveries: deliveries.map((delivery) => ({
        ...delivery,
        needsReview: delivery.status === 'failed' && isEmailRetryHeld(delivery),
      })),
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/events/:id/emails/campaigns/:campaignId/retry
 */
router.post('/campaigns/:campaignId/retry', doubleCsrfProtection, sendLimiter, async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.campaignId)) {
      return res.status(400).json({ success: false, code: 'INVALID_ID', message: 'Invalid campaign ID.' });
    }
    const campaign = await EmailCampaign.findOne({
      _id: req.params.campaignId,
      eventId: req.event._id,
    }).lean();

    if (!campaign) {
      return res.status(404).json({ success: false, code: 'CAMPAIGN_NOT_FOUND', message: 'Email campaign not found.' });
    }

    const outcome = await retryFailedCampaignDeliveries(campaign._id, req.event._id);
    res.json({
      success: true,
      retriedCount: outcome.retriedCount,
      campaign: outcome.campaign,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
