import { createHash, randomBytes } from 'node:crypto';
import express from 'express';
import mongoose from 'mongoose';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import Organizer from '../models/Organizer.js';
import Evaluation from '../models/Evaluation.js';
import { requireAuth } from '../middleware/auth.js';
import { doubleCsrfProtection } from '../middleware/csrf.js';
import { sendEmail } from '../services/emailProvider.js';
import { calculateScore, fail, prepareRubric, publicAppUrl } from '../services/judging.js';

export const objectId = z.string().regex(/^[a-f0-9]{24}$/i).transform((value) => value.toLowerCase());
export const confirmed = z.object({ confirm: z.literal(true) }).strict();
const invitation = z.object({ name: z.string().trim().min(1).max(120), email: z.email().max(254).transform((value) => value.toLowerCase()) }).strict();
const acceptance = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/) }).strict();
const start = confirmed.extend({ participants: z.array(objectId).min(1).max(50000) });
const score = z.object({
  marks: z.array(z.object({ criterionId: z.uuid(), value: z.number().nonnegative() }).strict()).max(50),
  notes: z.string().trim().max(2000).optional(),
  final: z.boolean(),
}).strict();
const hash = (token) => createHash('sha256').update(token).digest('hex');

export const endpoint = (handler) => async (req, res, next) => {
  if (req.user) res.set('Cache-Control', 'private, no-store');
  try { await handler(req, res); }
  catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ message: 'Check the submitted fields and identifiers.' });
    if (error.status && error.code) return res.status(error.status).json({ code: error.code, message: error.message });
    if (error instanceof mongoose.Error.VersionError || error.code === 11000) {
      return res.status(409).json({ message: 'The record changed. Refresh and try again.' });
    }
    next(error);
  }
};

export const organizerJudging = express.Router({ mergeParams: true });
export const judgeRouter = express.Router();
judgeRouter.use(requireAuth);

export async function ownedEvent(req, session = null) {
  const event = await Event.findOne({ _id: objectId.parse(req.params.id), organizerId: req.user._id })
    .select('+judgeInvitations +judgingRoster +tieDecisions +publishedResults +certificateTemplate').session(session);
  if (!event) fail(404, 'EVENT_NOT_FOUND', 'Event not found.');
  return event;
}

function beforeStart(event) {
  if (event.judgingStartedAt || event.status === 'cancelled') {
    fail(409, 'JUDGING_LOCKED', 'Judging setup is locked.');
  }
}

function summarize(event, scores) {
  const roster = event.judgingRoster;
  const judges = event.judgeInvitations.map((judge) => {
    const evaluations = scores.filter((row) => String(row.judgeId) === String(judge.accountId));
    const submitted = new Set(evaluations.filter((row) => row.status === 'submitted').map((row) => String(row.registrationId)));
    return {
      id: judge.id, name: judge.name, email: judge.email,
      acceptedAt: judge.acceptedAt, expiresAt: judge.expiresAt, sentAt: judge.sentAt,
      assigned: judge.acceptedAt ? roster.length : 0, submitted: submitted.size,
      drafts: evaluations.length - submitted.size,
      pending: judge.acceptedAt ? roster.filter((row) => !submitted.has(String(row.registrationId))).map(({ name }) => name) : [],
    };
  });
  return {
    judges,
    assigned: judges.reduce((sum, judge) => sum + judge.assigned, 0),
    submitted: scores.filter(({ status }) => status === 'submitted').length,
    drafts: scores.filter(({ status }) => status === 'draft').length,
  };
}

organizerJudging.get('/', endpoint(async (req, res) => {
  const event = await ownedEvent(req);
  const rows = event.judgingStartedAt ? [] : await Registration.find({ eventId: event.id, status: 'active' }).select('fullName').lean();
  const scores = await Evaluation.find({ eventId: event.id }).select('judgeId registrationId status').lean();
  res.json({
    startedAt: event.judgingStartedAt,
    registrationClosed: event.registrationClosed || event.registrationDeadline <= new Date() || event.status === 'completed',
    participants: rows.map(({ _id, fullName }) => ({ id: _id, name: fullName })),
    ...summarize(event, scores),
  });
}));

organizerJudging.post('/close', doubleCsrfProtection, endpoint(async (req, res) => {
  confirmed.parse(req.body);
  const event = await ownedEvent(req);
  beforeStart(event);
  event.registrationClosed = true;
  await event.save();
  res.json({ ok: true });
}));

const invitationLimit = rateLimit({ windowMs: 60_000, limit: 10 });
async function deliverInvitation(event, judge) {
  const token = randomBytes(32).toString('hex');
  const url = publicAppUrl('/judge/accept');
  url.hash = token;
  judge.tokenHash = hash(token);
  judge.expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
  judge.sentAt = new Date();
  await event.save();
  return sendEmail({
    to: judge.email, subject: 'EventFlow judge invitation',
    text: 'You have been invited to judge ' + event.title +
      '. Sign into EventFlow with the invited email and open this link within 48 hours: ' + url.href,
    idempotencyKey: 'judge-' + judge.id + '-' + judge.sentAt.getTime(),
  });
}

organizerJudging.post('/invitations', invitationLimit, doubleCsrfProtection, endpoint(async (req, res) => {
  const data = invitation.parse(req.body);
  const event = await ownedEvent(req);
  beforeStart(event);
  if (event.judgeInvitations.length >= 50 || event.judgeInvitations.some(({ email }) => email === data.email)) {
    fail(409, 'INVITATION_EXISTS', 'This email is already invited or the event judge limit was reached.');
  }
  const judge = event.judgeInvitations.create(data);
  event.judgeInvitations.push(judge);
  const delivery = await deliverInvitation(event, event.judgeInvitations.id(judge.id));
  res.status(201).json({ delivered: delivery.ok });
}));

organizerJudging.post('/invitations/:judgeId/resend', invitationLimit, doubleCsrfProtection, endpoint(async (req, res) => {
  const event = await ownedEvent(req);
  beforeStart(event);
  const judge = event.judgeInvitations.id(objectId.parse(req.params.judgeId));
  if (!judge || judge.acceptedAt) fail(409, 'INVITATION_UNAVAILABLE', 'Choose a pending invitation.');
  if (Date.now() - judge.sentAt.getTime() < 60_000) fail(429, 'RESEND_WAIT', 'Wait one minute before resending.');
  const delivery = await deliverInvitation(event, judge);
  res.json({ delivered: delivery.ok });
}));

organizerJudging.delete('/invitations/:judgeId', doubleCsrfProtection, endpoint(async (req, res) => {
  const event = await ownedEvent(req);
  beforeStart(event);
  const judge = event.judgeInvitations.id(objectId.parse(req.params.judgeId));
  if (!judge) fail(404, 'INVITATION_NOT_FOUND', 'Invitation not found.');
  judge.deleteOne();
  await event.save();
  res.json({ ok: true });
}));

organizerJudging.post('/start', doubleCsrfProtection, endpoint(async (req, res) => {
  const { participants } = start.parse(req.body);
  await mongoose.connection.transaction(async (session) => {
    const event = await ownedEvent(req, session);
    beforeStart(event);
    if (!['published', 'completed'].includes(event.status) ||
        (!event.registrationClosed && event.registrationDeadline > new Date() && event.status !== 'completed')) {
      fail(409, 'REGISTRATION_OPEN', 'Publish the event and close registration before starting judging.');
    }
    if (!event.judgeInvitations.some(({ acceptedAt }) => acceptedAt)) {
      fail(409, 'NO_JUDGES', 'At least one judge must accept an invitation.');
    }
    const acceptedAccounts = event.judgeInvitations.filter(({ acceptedAt }) => acceptedAt).map(({ accountId }) => accountId);
    const activeAccounts = await Organizer.countDocuments({ _id: { $in: acceptedAccounts }, status: { $ne: 'suspended' } }).session(session);
    if (activeAccounts !== acceptedAccounts.length) fail(409, 'JUDGES_INACTIVE', 'Revoke access for unavailable judge accounts before starting.');
    const eligible = await Registration.find({ eventId: event.id, _id: { $in: participants }, status: 'active' })
      .select('fullName email').session(session).lean();
    if (eligible.length !== participants.length) fail(409, 'INVALID_ASSIGNMENTS', 'Select distinct eligible participants.');
    event.rubric = prepareRubric(event.rubric, true);
    event.judgingRoster = eligible.map(({ _id, fullName, email }) => ({ registrationId: _id, name: fullName, email }));
    for (const judge of event.judgeInvitations) judge.tokenHash = undefined;
    event.registrationClosed = true;
    event.judgingStartedAt = new Date();
    const futureRanking = event.judgingRoster.map(({ registrationId, name }) => ({ registrationId, name, score: 100, rank: 50000 }));
    const size = mongoose.mongo.BSON.calculateObjectSize(event.toObject()) +
      mongoose.mongo.BSON.calculateObjectSize({ rows: futureRanking }) + futureRanking.length * 48;
    if (size > 15 * 1024 * 1024) {
      fail(409, 'ROSTER_TOO_LARGE', 'Select a smaller judging roster to keep the frozen roster and results within storage limits.');
    }
    await event.save();
  });
  res.json({ ok: true });
}));

judgeRouter.post('/accept', rateLimit({ windowMs: 60_000, limit: 20 }), doubleCsrfProtection, endpoint(async (req, res) => {
  const { token } = acceptance.parse(req.body);
  const match = { email: req.user.email, tokenHash: hash(token), expiresAt: { $gt: new Date() }, acceptedAt: null };
  const event = await Event.findOneAndUpdate({
    judgingStartedAt: null, status: { $ne: 'cancelled' }, judgeInvitations: { $elemMatch: match },
  }, {
    $set: { 'judgeInvitations.$.acceptedAt': new Date(), 'judgeInvitations.$.accountId': req.user._id },
    $unset: { 'judgeInvitations.$.tokenHash': 1 },
    $inc: { __v: 1 },
  }).select('_id');
  if (!event) fail(409, 'INVITATION_UNAVAILABLE', 'This invitation is unavailable. Sign in with the invited email or ask the organizer for a new invitation.');
  res.json({ ok: true });
}));

const judgeFilter = (req) => ({
  status: { $ne: 'cancelled' },
  judgeInvitations: { $elemMatch: { accountId: req.user._id, acceptedAt: { $ne: null } } },
});
async function assignedEvent(req) {
  const event = await Event.findOne({ ...judgeFilter(req), _id: objectId.parse(req.params.id) })
    .select('+judgingRoster');
  if (!event) fail(404, 'EVENT_NOT_FOUND', 'Assigned event not found.');
  return event;
}

judgeRouter.get('/events', endpoint(async (req, res) => {
  const events = await Event.find(judgeFilter(req)).select('title description startDate endDate judgingStartedAt');
  res.json({ events });
}));

judgeRouter.get('/events/:id', endpoint(async (req, res) => {
  const event = await assignedEvent(req);
  const evaluations = await Evaluation.find({ eventId: event.id, judgeId: req.user._id })
    .select('registrationId marks total notes status').lean();
  res.json({ event: {
    id: event.id, title: event.title, description: event.description, startedAt: event.judgingStartedAt,
    startDate: event.startDate, endDate: event.endDate,
    rubric: event.judgingStartedAt ? event.rubric : [],
    roster: event.judgingRoster.map(({ registrationId, name }) => ({ registrationId, name })),
  }, evaluations });
}));

judgeRouter.put('/events/:id/evaluations/:registrationId', doubleCsrfProtection, endpoint(async (req, res) => {
  const payload = score.parse(req.body);
  const event = await assignedEvent(req);
  const registrationId = objectId.parse(req.params.registrationId);
  if (!event.judgingStartedAt || !event.judgingRoster.some((row) => String(row.registrationId) === registrationId)) {
    fail(404, 'ASSIGNMENT_NOT_FOUND', 'This participant is outside your judging assignments.');
  }
  const total = calculateScore(event.rubric, payload.marks, payload.final);
  const key = { eventId: event.id, judgeId: req.user._id, registrationId };
  await Evaluation.init();
  const existing = await Evaluation.findOne(key).select('status');
  if (existing?.status === 'submitted') fail(409, 'SCORE_LOCKED', 'This evaluation has already been submitted.');
  const fields = { marks: payload.marks, notes: payload.notes ?? '', total, status: payload.final ? 'submitted' : 'draft' };
  if (payload.final) fields.submittedAt = new Date();
  const saved = await Evaluation.findOneAndUpdate({ ...key, status: 'draft' }, { $set: fields }, {
    upsert: !existing, returnDocument: 'after',
  });
  if (!saved) fail(409, 'SCORE_LOCKED', 'This evaluation has already been submitted.');
  res.json({ evaluation: saved });
}));

judgeRouter.post('/events/:id/submit-all', doubleCsrfProtection, endpoint(async (req, res) => {
  confirmed.parse(req.body);
  const event = await assignedEvent(req);
  if (!event.judgingStartedAt) fail(409, 'JUDGING_PENDING', 'Judging has not started.');
  const filter = { eventId: event.id, judgeId: req.user._id, registrationId: { $in: event.judgingRoster.map((row) => row.registrationId) } };
  await mongoose.connection.transaction(async (session) => {
    const rows = await Evaluation.find(filter).session(session);
    if (rows.length !== event.judgingRoster.length) fail(409, 'INCOMPLETE_MARKS', 'Save a complete scorecard for every assigned participant first.');
    for (const row of rows.filter(({ status }) => status === 'draft')) {
      row.total = calculateScore(event.rubric, row.marks, true);
      row.status = 'submitted';
      row.submittedAt = new Date();
      await row.save({ session });
    }
  });
  res.json({ ok: true });
}));
