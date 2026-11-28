import express from 'express';
import mongoose from 'mongoose';
import JSZip from 'jszip';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import Certificate from '../models/Certificate.js';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import EmailDelivery from '../models/EmailDelivery.js';
import EmailCampaign from '../models/EmailCampaign.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { doubleCsrfProtection } from '../middleware/csrf.js';
import { confirmed, endpoint, objectId, ownedEvent } from './judging.js';
import { certificatePdf, certificateType, checkClaimCode, claimCode, validCertificateLogo, verificationUrl } from '../services/certificates.js';
import { fail } from '../services/judging.js';
import { kickEmailQueue, retryFailedCampaignDeliveries, isEmailRetryHeld } from '../services/emailQueue.js';

export const organizerCertificates = express.Router({ mergeParams: true });
export const publicCertificates = express.Router();
export const participantCertificates = express.Router();
participantCertificates.use(requireAuth, requireRole('participant'));

const publicId = z.string().regex(/^[a-f0-9]{48}$/);
const templateInput = z.object({
  issuer: z.string().trim().min(1).max(120),
  participationWording: z.string().trim().min(1).max(320),
  winnerWording: z.string().trim().min(1).max(320),
  signatory: z.string().trim().max(120),
  logo: z.string().max(56000).regex(/^[A-Za-z0-9+/]*={0,2}$/).refine(validCertificateLogo).optional(),
}).strict();
const selection = confirmed.extend({ participants: z.array(objectId).min(1).max(250) });
const send = confirmed.extend({ certificates: z.array(publicId).min(1).max(50000).optional() });
const writeLimit = rateLimit({ windowMs: 60_000, limit: 20 });
const publicLimit = rateLimit({ windowMs: 60_000, limit: 100 });

function template(event, issuer) {
  return event.certificateTemplate?.toObject() ?? {
    issuer, signatory: '', participationWording: 'For participating in',
    winnerWording: 'In recognition of outstanding achievement at',
  };
}
function eligibility(event) {
  if (event.status !== 'completed') return 'Mark the event Completed before issuing certificates.';
  if (event.judgingStartedAt && !event.publishedResults) return 'Publish final results before issuing certificates.';
  return null;
}
async function eligibleRows(event, session = null) {
  const roster = event.judgingStartedAt ? new Map(event.judgingRoster.map(({ registrationId, email }) => [String(registrationId), email])) : null;
  const rows = await Registration.find({
    eventId: event.id, status: 'active', ...(roster ? { _id: { $in: [...roster.keys()] } } : {}),
  }).select('fullName email').session(session).lean();
  return roster ? rows.filter(({ _id, email }) => roster.get(String(_id)) === email) : rows;
}
export function certificateMetadata(certificate) {
  const { publicId, recipientName, eventName, eventDate, eventType, issuer, rank, issuedAt, wording, revokedAt } = certificate;
  return { publicId, name: recipientName, eventName, eventDate, eventType, issuer, rank, issuedAt,
    achievement: wording, type: certificateType(certificate), status: certificate.status ?? 'valid', revokedAt };
}
async function sendPdf(res, certificate) {
  res.set('Cache-Control', 'private, no-store').attachment('eventflow-' + certificate.publicId + '.pdf')
    .type('application/pdf').send(await certificatePdf(certificate));
}

organizerCertificates.get('/', endpoint(async (req, res) => {
  const event = await ownedEvent(req);
  const [participants, certificates, deliveries] = await Promise.all([
    eligibleRows(event),
    Certificate.find({ eventId: event.id }).sort({ issuedAt: 1 }).lean(),
    EmailDelivery.find({ eventId: event.id, kind: 'certificate' }).lean(),
  ]);
  const deliveryByCertificate = new Map(deliveries.map((delivery) => [String(delivery.certificateId), delivery]));
  const ranks = new Map((event.publishedResults?.rows ?? []).map(({ registrationId, rank }) => [String(registrationId), rank]));
  res.json({
    reason: eligibility(event),
    template: template(event, req.user.name),
    participants: participants.map(({ _id, fullName }) => ({ id: _id, name: fullName, rank: ranks.get(String(_id)) })),
    certificates: certificates.map((row) => {
      const delivery = deliveryByCertificate.get(String(row._id));
      return {
        ...certificateMetadata(row), registrationId: row.registrationId,
        delivery: delivery ? { status: isEmailRetryHeld(delivery) ? 'needs_review' : delivery.status, attempts: delivery.attemptCount } : null,
      };
    }),
  });
}));

organizerCertificates.put('/template', doubleCsrfProtection, endpoint(async (req, res) => {
  const event = await ownedEvent(req);
  event.certificateTemplate = templateInput.parse(req.body);
  await event.save();
  res.json({ ok: true });
}));

organizerCertificates.post('/preview', writeLimit, doubleCsrfProtection, endpoint(async (req, res) => {
  const event = await ownedEvent(req);
  const { winner, template: config } = z.object({ winner: z.boolean(), template: templateInput }).strict().parse(req.body);
  const pdf = await certificatePdf({
    recipientName: 'Sample Participant', eventName: event.title, eventDate: event.startDate,
    issuer: config.issuer, signatory: config.signatory, logo: config.logo, issuedAt: new Date(),
    rank: winner ? 1 : undefined, wording: winner ? config.winnerWording : config.participationWording,
  }, { preview: true });
  res.set('Cache-Control', 'private, no-store').attachment('eventflow-certificate-preview.pdf').type('application/pdf').send(pdf);
}));

organizerCertificates.post('/issue', writeLimit, doubleCsrfProtection, endpoint(async (req, res) => {
  const { participants } = selection.parse(req.body);
  await Certificate.init();
  const issue = () => mongoose.connection.transaction(async (session) => {
    const event = await ownedEvent(req, session);
    const reason = eligibility(event);
    if (reason) fail(409, 'CERTIFICATES_UNAVAILABLE', reason);
    // Serialize issuance with registration mutations and event edits.
    await Event.updateOne({ _id: event.id }, { $inc: { __v: 1 } }, { session, timestamps: false });
    const selected = new Set(participants);
    const rows = (await eligibleRows(event, session)).filter(({ _id }) => selected.has(String(_id)));
    if (rows.length !== participants.length) fail(409, 'INELIGIBLE_PARTICIPANT', 'Select distinct, active, eligible participants.');
    const existing = await Certificate.find({ eventId: event.id, registrationId: { $in: participants } })
      .select('registrationId').session(session).lean();
    const alreadyIssued = new Set(existing.map(({ registrationId }) => String(registrationId)));
    const snapshot = new Map((event.publishedResults?.rows ?? []).map((row) => [String(row.registrationId), row]));
    const config = template(event, req.user.name);
    const issuedAt = new Date();
    const records = rows.filter(({ _id }) => !alreadyIssued.has(String(_id))).map((row) => {
      const entry = snapshot.get(String(row._id));
      const rank = entry?.rank <= 3 ? entry.rank : undefined;
      const certificate = new Certificate({
        eventId: event.id, registrationId: row._id, recipientName: entry?.name ?? row.fullName,
        recipientEmail: row.email, eventName: event.publishedResults?.title ?? event.title, eventDate: event.startDate,
        issuer: config.issuer, signatory: config.signatory, logo: config.logo, rank, issuedAt,
        eventType: event.type, organizerName: req.user.name, organizerId: req.user._id, renderingVersion: 2,
        wording: rank ? config.winnerWording : config.participationWording,
      });
      certificate.verificationUrl = verificationUrl(certificate.publicId);
      return certificate.toObject();
    });
    if (records.length) await Certificate.insertMany(records, { session });
    return records.length;
  });
  for (let attempt = 0; ; attempt++) {
    try {
      const issued = await issue();
      return res.json({ issued });
    } catch (error) {
      const identifierCollision = error.keyPattern?.publicId || /index: publicId_1\b/.test(error.message ?? '');
      if (attempt >= 2 || error.code !== 11000 || !identifierCollision) throw error;
    }
  }
}));

organizerCertificates.get('/zip', writeLimit, endpoint(async (req, res) => {
  const event = await ownedEvent(req);
  const certificates = await Certificate.find({ eventId: event.id }).lean();
  if (!certificates.length) fail(404, 'CERTIFICATES_NOT_FOUND', 'Issue certificates before downloading a ZIP.');
  const zip = new JSZip();
  // Generate on demand to keep memory bounded even for large rosters.
  const { Readable } = await import('node:stream');
  for (const certificate of certificates) {
    const contents = Readable.from((async function* () { yield await certificatePdf(certificate); })());
    zip.file('eventflow-' + certificate.publicId + '.pdf', contents);
  }
  res.set('Cache-Control', 'private, no-store').attachment('eventflow-certificates.zip');
  const stream = zip.generateNodeStream({ streamFiles: true });
  stream.once('error', (error) => res.destroy(error));
  res.once('close', () => stream.destroy());
  stream.pipe(res);
}));

organizerCertificates.get('/pdf/:publicId', endpoint(async (req, res) => {
  const event = await ownedEvent(req);
  const certificate = await Certificate.findOne({ eventId: event.id, publicId: publicId.parse(req.params.publicId) }).lean();
  if (!certificate) fail(404, 'CERTIFICATE_NOT_FOUND', 'Certificate not found.');
  await sendPdf(res, certificate);
}));

organizerCertificates.post('/email', writeLimit, doubleCsrfProtection, endpoint(async (req, res) => {
  const { certificates: selected } = send.parse(req.body);
  const event = await ownedEvent(req);
  await EmailDelivery.init();
  const queued = await mongoose.connection.transaction(async (session) => {
    const certificates = await Certificate.find({
      eventId: event.id, status: { $ne: 'revoked' }, ...(selected ? { publicId: { $in: selected } } : {}),
    }).session(session).lean();
    if (selected && certificates.length !== selected.length) fail(400, 'INVALID_CERTIFICATES', 'Select issued certificates for this event.');
    if (!certificates.length) return 0;
    claimCode(certificates[0]);
    // Serialize overlapping requests for this event before checking existing jobs.
    await Event.updateOne({ _id: event.id }, { $inc: { __v: 1 } }, { session, timestamps: false });
    const existing = await EmailDelivery.find({ eventId: event.id, kind: 'certificate' }).select('certificateId').session(session).lean();
    const delivered = new Set(existing.map(({ certificateId }) => String(certificateId)));
    const pending = certificates.filter(({ _id }) => !delivered.has(String(_id)));
    if (!pending.length) return 0;
    const campaign = await new EmailCampaign({
      organizerId: req.user._id, eventId: event.id, kind: 'certificate', name: 'Certificate delivery',
      subject: 'Your EventFlow certificate', body: 'Your certificate is attached. Thank you for participating.',
      totalRecipients: pending.length, pendingCount: pending.length,
    }).save({ session });
    await EmailDelivery.insertMany(pending.map((certificate) => ({
      campaignId: campaign._id, eventId: event.id, kind: 'certificate', certificateId: certificate._id,
      registrationId: certificate.registrationId, recipientEmail: certificate.recipientEmail,
      recipientName: certificate.recipientName, idempotencyKey: 'certificate:' + certificate.publicId,
    })), { session });
    return pending.length;
  });
  kickEmailQueue();
  res.status(202).json({ queued });
}));

organizerCertificates.post('/retry', writeLimit, doubleCsrfProtection, endpoint(async (req, res) => {
  confirmed.parse(req.body);
  const event = await ownedEvent(req);
  const campaigns = await EmailCampaign.find({ eventId: event.id, kind: 'certificate' }).select('_id').lean();
  let retried = 0;
  for (const { _id } of campaigns) {
    const result = await retryFailedCampaignDeliveries(_id, event.id);
    retried += result.retriedCount;
  }
  res.status(202).json({ retried });
}));

publicCertificates.get('/verify/:publicId', publicLimit, endpoint(async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const certificate = await Certificate.findOne({ publicId: publicId.parse(req.params.publicId) }).lean();
  if (!certificate) fail(404, 'CERTIFICATE_NOT_FOUND', 'Certificate not found.');
  res.set('Cache-Control', 'no-store').json(certificateMetadata(certificate));
}));

participantCertificates.get('/', endpoint(async (req, res) => {
  const certificates = await Certificate.find({ claimedBy: req.user._id }).sort({ issuedAt: -1 }).lean();
  const events = await Event.find({
    _id: { $in: certificates.map(({ eventId }) => eventId) }, 'publishedResults.publishedAt': { $exists: true },
  }).select('slug').lean();
  const slugs = new Map(events.map(({ _id, slug }) => [String(_id), slug]));
  res.set('Cache-Control', 'private, no-store').json({
    certificates: certificates.map((certificate) => ({
      ...certificateMetadata(certificate), resultSlug: slugs.get(String(certificate.eventId)),
    })),
  });
}));

participantCertificates.get('/pdf/:publicId', endpoint(async (req, res) => {
  const certificate = await Certificate.findOne({
    publicId: publicId.parse(req.params.publicId), claimedBy: req.user._id,
  }).lean();
  if (!certificate) fail(404, 'CERTIFICATE_NOT_FOUND', 'Certificate not found in your account.');
  await sendPdf(res, certificate);
}));

participantCertificates.post('/claim', writeLimit, doubleCsrfProtection, endpoint(async (req, res) => {
  const { id, code } = z.object({ id: publicId, code: z.string().regex(/^[a-f0-9]{64}$/) }).strict().parse(req.body);
  const certificate = await Certificate.findOne({ publicId: id, recipientEmail: req.user.email }).lean();
  if (!certificate || !checkClaimCode(certificate, code)) fail(404, 'CERTIFICATE_NOT_FOUND', 'This claim link is unavailable for your account.');
  const claimed = await Certificate.updateOne({
    _id: certificate._id, $or: [{ claimedBy: null }, { claimedBy: req.user._id }],
  }, [{ $set: { claimedBy: req.user._id, claimedAt: { $ifNull: ['$claimedAt', new Date()] } } }], { updatePipeline: true });
  if (!claimed.matchedCount) fail(409, 'CERTIFICATE_CLAIMED', 'This certificate has already been claimed.');
  res.json({ ok: true });
}));
