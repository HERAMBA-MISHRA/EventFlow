import { createHash, randomBytes } from 'node:crypto';
import express from 'express';
import mongoose from 'mongoose';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import Event from '../models/Event.js';
import Organizer from '../models/Organizer.js';
import Registration from '../models/Registration.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { doubleCsrfProtection } from '../middleware/csrf.js';
import { sendEmail } from '../services/emailProvider.js';
import { fail, publicAppUrl } from '../services/judging.js';
import { endpoint } from './judging.js';

const router = express.Router();
const limit = rateLimit({ windowMs: 15 * 60_000, limit: 15 });
const tokenHash = (token) => createHash('sha256').update(token).digest('hex');
router.use(requireAuth, requireRole('participant'));

router.post('/claim-request', limit, doubleCsrfProtection, endpoint(async (req, res) => {
  const token = randomBytes(32).toString('hex');
  const url = publicAppUrl('/registrations/claim');
  url.hash = token;
  const now = new Date();
  const account = await Organizer.findOneAndUpdate({
    _id: req.user._id,
    $or: [
      { registrationClaimSentAt: null },
      { registrationClaimSentAt: { $lte: new Date(now.getTime() - 60_000) } },
    ],
  }, { $set: {
    registrationClaimHash: tokenHash(token),
    registrationClaimExpiresAt: new Date(now.getTime() + 30 * 60_000),
    registrationClaimSentAt: now,
  } }).select('_id');
  if (!account) fail(429, 'CLAIM_WAIT', 'Wait one minute before requesting another link.');
  const delivery = await sendEmail({
    to: req.user.email, subject: 'Claim your EventFlow registrations',
    text: 'Open this link within 30 minutes and confirm the claim in EventFlow: ' + url.href,
  });
  if (!delivery.ok) fail(503, 'CLAIM_DELIVERY_FAILED', 'The claim link could not be emailed. Try again shortly.');
  res.status(202).json({ ok: true });
}));

router.post('/claim', limit, doubleCsrfProtection, endpoint(async (req, res) => {
  const { token } = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/) }).strict().parse(req.body);
  await mongoose.connection.transaction(async (session) => {
    const account = await Organizer.findOneAndUpdate({
      _id: req.user._id, email: req.user.email, role: 'participant', status: { $ne: 'suspended' },
      registrationClaimHash: tokenHash(token), registrationClaimExpiresAt: { $gt: new Date() },
    }, { $unset: { registrationClaimHash: 1, registrationClaimExpiresAt: 1 } }, { session }).select('_id');
    if (!account) fail(404, 'CLAIM_UNAVAILABLE', 'This claim link has expired or is unavailable for this account.');
    await Registration.updateMany({ email: req.user.email, claimedBy: null, status: { $ne: 'removed' } },
      { $set: { claimedBy: account._id, claimedAt: new Date() } }, { session });
  });
  res.json({ ok: true });
}));

router.get('/', endpoint(async (req, res) => {
  const registrations = await Registration.find({ claimedBy: req.user._id, status: { $ne: 'removed' } })
    .select('eventId fullName answers questions status registeredAt').sort({ registeredAt: -1 }).lean();
  const events = await Event.find({ _id: { $in: registrations.map(({ eventId }) => eventId) } })
    .select('title type status locationType venueOrLink startDate endDate slug +publishedResults').lean();
  const byId = new Map(events.map((event) => [String(event._id), event]));
  res.json({ registrations: registrations.flatMap((registration) => {
    const event = byId.get(String(registration.eventId));
    if (!event) return [];
    const published = event.publishedResults?.publishedAt;
    const result = published && event.publishedResults.rows.find(({ registrationId }) => String(registrationId) === String(registration._id));
    return [{
      id: registration._id, fullName: registration.fullName, status: registration.status,
      submittedAt: registration.registeredAt,
      answers: (registration.questions ?? []).map(({ id, label }) => ({ label, value: registration.answers?.[id] })),
      event: {
        title: event.title, type: event.type, status: event.status, startDate: event.startDate,
        endDate: event.endDate, locationType: event.locationType, venue: event.locationType === 'in-person' || registration.status === 'active' ? event.venueOrLink : undefined,
      },
      result: result ? { rank: result.rank, score: result.score, publishedAt: published, slug: event.slug } : null,
    }];
  }) });
}));

export default router;
