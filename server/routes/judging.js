import { createHash, randomBytes } from 'node:crypto';
import express from 'express';
import mongoose from 'mongoose';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import Evaluation from '../models/Evaluation.js';
import { doubleCsrfProtection } from '../middleware/csrf.js';
import { calculateScore, fail, prepareRubric, publicAppUrl } from '../services/judging.js';

export const objectId = z.string().regex(/^[a-f0-9]{24}$/i).transform((value) => value.toLowerCase());
export const confirmed = z.object({ confirm: z.literal(true) }).strict();
const tokenPattern = /^[a-f0-9]{64}$/;
const rosterSelection = z.object({ participants: z.array(objectId).max(50000).optional() }).strict();
const score = z.object({
  marks: z.array(z.object({ criterionId: z.uuid(), value: z.number().nonnegative() }).strict()).max(50),
  notes: z.string().trim().max(2000).optional(),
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
judgeRouter.use((req, res, next) => { res.set('Cache-Control', 'private, no-store'); next(); });

export async function ownedEvent(req, session = null) {
  const event = await Event.findOne({ _id: objectId.parse(req.params.id), organizerId: req.user._id })
    .select('+judgeInvitations +judgingRoster +tieDecisions +publishedResults +certificateTemplate').session(session);
  if (!event) fail(404, 'EVENT_NOT_FOUND', 'Event not found.');
  return event;
}

function requireEditableSetup(event) {
  if (event.judgingStartedAt || event.status === 'cancelled') {
    fail(409, 'JUDGING_LOCKED', 'Judging setup is locked.');
  }
}

function summarize(event, scores) {
  const roster = event.judgingRoster;
  const judges = event.judgeInvitations.map((judge) => {
    const evaluations = scores.filter((row) => String(row.judgeId) === String(judge.accountId ?? judge._id));
    const assigned = Boolean(judge.linkNonce || judge.acceptedAt);
    const submitted = new Set(evaluations.filter((row) => row.status === 'submitted').map((row) => String(row.registrationId)));
    return {
      id: judge.id, name: judge.name, revokedAt: judge.revokedAt,
      submittedAll: roster.length > 0 && submitted.size === roster.length,
      assigned: judge.revokedAt ? submitted.size : assigned ? roster.length : 0, submitted: submitted.size,
      drafts: evaluations.length - submitted.size,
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
    participantCount: event.judgingRoster.length,
    closed: Boolean(event.publishedResults?.publishedAt) || event.status === 'cancelled',
    registrationClosed: event.registrationClosed || event.registrationDeadline <= new Date() || event.status === 'completed',
    participants: rows.map(({ _id, fullName }) => ({ id: _id, name: fullName })),
    ...summarize(event, scores),
  });
}));

organizerJudging.post('/close', doubleCsrfProtection, endpoint(async (req, res) => {
  confirmed.parse(req.body);
  const event = await ownedEvent(req);
  requireEditableSetup(event);
  event.registrationClosed = true;
  await event.save();
  res.json({ ok: true });
}));

export const marksheetLimit = rateLimit({ windowMs: 60_000, limit: 10 });

function createMarksheetLink(sheet) {
  const token = randomBytes(32).toString('hex');
  const url = publicAppUrl('/judge');
  url.hash = token;
  sheet.tokenHash = hash(token);
  sheet.acceptedAt ??= new Date(); // Preserve the ranking engine's legacy assignment marker.
  sheet.expiresAt = undefined;
  sheet.revokedAt = undefined;
  return url.href;
}

function requireOpenJudging(event) {
  if (event.status === 'cancelled' || event.publishedResults?.publishedAt) {
    fail(409, 'JUDGING_LOCKED', 'Judging is closed.');
  }
}

function findJudge(event, req) {
  const judge = event.judgeInvitations.id(objectId.parse(req.params.judgeId));
  if (!judge) fail(404, 'INVITATION_NOT_FOUND', 'Judge not found.');
  return judge;
}

organizerJudging.post('/marksheets', marksheetLimit, doubleCsrfProtection, endpoint(async (req, res) => {
  const { participants, name } = rosterSelection.extend({ name: z.string().trim().min(1).max(120) }).parse(req.body);
  const link = await mongoose.connection.transaction(async (session) => {
    const event = await ownedEvent(req, session);
    requireOpenJudging(event);
    if (event.judgeInvitations.length >= 50) fail(409, 'MARKSHEET_LIMIT', 'This event has reached its marksheet limit.');
    await initializeMarksheet(event, participants, session);
    const sheet = event.judgeInvitations.create({ name });
    const url = createMarksheetLink(sheet);
    event.judgeInvitations.push(sheet);
    await saveMarksheet(event, session);
    return { id: sheet.id, url };
  });
  res.status(201).json(link);
}));

organizerJudging.post('/marksheets/:judgeId/link', marksheetLimit, doubleCsrfProtection, endpoint(async (req, res) => {
  const { participants } = rosterSelection.parse(req.body ?? {});
  const link = await mongoose.connection.transaction(async (session) => {
    const event = await ownedEvent(req, session);
    requireOpenJudging(event);
    const sheet = findJudge(event, req);
    await initializeMarksheet(event, participants, session);
    const url = createMarksheetLink(sheet);
    await saveMarksheet(event, session);
    return { id: sheet.id, url };
  });
  res.json(link);
}));

organizerJudging.get('/marksheets/:judgeId', endpoint(async (req, res) => {
  const event = await ownedEvent(req);
  const judge = findJudge(event, req);
  const names = new Map(event.judgingRoster.map((row) => [String(row.registrationId), row.name]));
  const evaluations = await Evaluation.find({ eventId: event.id, judgeId: judge.accountId ?? judge._id, status: 'submitted' })
    .select('registrationId marks total notes').lean();
  res.json({ rubric: event.rubric, evaluations: evaluations.map((row) => ({
    ...row, name: names.get(String(row.registrationId)),
  })) });
}));

organizerJudging.delete('/marksheets/:judgeId', doubleCsrfProtection, endpoint(async (req, res) => {
  const event = await ownedEvent(req);
  const judge = event.judgeInvitations.id(objectId.parse(req.params.judgeId));
  if (!judge) fail(404, 'INVITATION_NOT_FOUND', 'Invitation not found.');
  if (judge.revokedAt) fail(409, 'INVITATION_UNAVAILABLE', 'Judge access is already revoked.');
  judge.revokedAt = new Date();
  judge.tokenHash = undefined;
  await event.save();
  res.json({ ok: true });
}));

function requireFrozenMarksheet(event) {
  if (!event.judgingStartedAt || !event.judgingRoster.length) {
    fail(409, 'MARKSHEET_SETUP_REQUIRED', 'This older marksheet needs setup. Ask your organizer to select a roster and prepare the link.');
  }
}

async function initializeMarksheet(event, participants, session) {
  if (event.judgingStartedAt) {
    requireFrozenMarksheet(event);
    const supplied = new Set(participants);
    if (participants && (participants.length !== event.judgingRoster.length ||
      supplied.size !== participants.length ||
      event.judgingRoster.some(({ registrationId }) => !supplied.has(String(registrationId))))) {
      fail(409, 'ROSTER_LOCKED', 'Another marksheet already locked the participant roster. Refresh before adding a judge.');
    }
    return;
  }
  if (!['published', 'completed'].includes(event.status)) {
    fail(409, 'EVENT_NOT_PUBLISHED', 'Publish this event before creating a marksheet.');
  }
  if (!event.registrationClosed && event.registrationDeadline > new Date() && event.status !== 'completed') {
    fail(409, 'REGISTRATION_OPEN', 'Close registration before creating a marksheet.');
  }
  if (!participants?.length) fail(400, 'PARTICIPANTS_REQUIRED', 'Select at least one eligible participant.');
  const eligible = await Registration.find({ eventId: event.id, _id: { $in: participants }, status: 'active' })
    .select('fullName email').session(session).lean();
  if (eligible.length !== participants.length) fail(409, 'INVALID_ASSIGNMENTS', 'Select distinct eligible participants.');
  event.rubric = prepareRubric(event.rubric, true);
  const byId = new Map(eligible.map((row) => [String(row._id), row]));
  event.judgingRoster = participants.map((id) => {
    const { _id, fullName, email } = byId.get(id);
    return { registrationId: _id, name: fullName, email };
  });
  event.registrationClosed = true;
  event.judgingStartedAt = new Date();
}

async function saveMarksheet(event, session) {
  const futureRanking = event.judgingRoster.map(({ registrationId, name }) => ({ registrationId, name, score: 100, rank: 50000 }));
  const size = mongoose.mongo.BSON.calculateObjectSize(event.toObject()) +
    mongoose.mongo.BSON.calculateObjectSize({ rows: futureRanking }) + futureRanking.length * 48;
  if (size > 15 * 1024 * 1024) {
    fail(409, 'ROSTER_TOO_LARGE', 'Select a smaller roster to keep the marksheets and results within storage limits.');
  }
  await event.save({ session });
}

async function assignedEvent(req, session = null) {
  const token = req.get('Authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!tokenPattern.test(token ?? '')) fail(401, 'MARKSHEET_REQUIRED', 'Open the private marksheet link from your organizer.');
  const tokenHash = hash(token);
  const event = await Event.findOne({ judgeInvitations: { $elemMatch: {
    tokenHash, revokedAt: null, expiresAt: null,
  } } }).select('+judgeInvitations +judgingRoster +publishedResults').session(session);
  const invite = event?.judgeInvitations.find((judge) => judge.tokenHash === tokenHash && !judge.revokedAt);
  if (!invite) fail(404, 'MARKSHEET_UNAVAILABLE', 'This marksheet link is invalid or disabled. Ask your organizer for a current link.');
  requireFrozenMarksheet(event);
  req.judgeId = invite.accountId ?? invite._id;
  req.judgeName = invite.name;
  return event;
}

judgeRouter.get('/marksheet', endpoint(async (req, res) => {
  const event = await assignedEvent(req);
  const evaluations = await Evaluation.find({ eventId: event.id, judgeId: req.judgeId })
    .select('registrationId marks total notes status').lean();
  res.json({ event: {
    judgeName: req.judgeName, closed: Boolean(event.publishedResults?.publishedAt) || event.status === 'cancelled',
    title: event.title, description: event.description,
    startDate: event.startDate, endDate: event.endDate,
    rubric: event.rubric,
    roster: event.judgingRoster.map(({ registrationId, name }) => ({ registrationId, name })),
  }, evaluations });
}));

async function writableAssignment(req, session) {
  const event = await assignedEvent(req, session);
  requireOpenJudging(event);
  // Serialize scoring with event revocation and publication.
  await Event.updateOne({ _id: event.id }, { $inc: { __v: 1 } }, { session, timestamps: false });
  return event;
}

judgeRouter.put('/marksheet/evaluations/:registrationId', endpoint(async (req, res) => {
  const payload = score.parse(req.body);
  const registrationId = objectId.parse(req.params.registrationId);
  await Evaluation.init();
  const evaluation = await mongoose.connection.transaction(async (session) => {
    const event = await writableAssignment(req, session);
    if (!event.judgingRoster.some((row) => String(row.registrationId) === registrationId)) {
      fail(404, 'ASSIGNMENT_NOT_FOUND', 'This participant is outside your judging assignments.');
    }
    const total = calculateScore(event.rubric, payload.marks, false);
    const key = { eventId: event.id, judgeId: req.judgeId, registrationId };
    const existing = await Evaluation.findOne(key).select('status').session(session);
    if (existing?.status === 'submitted') fail(409, 'SCORE_LOCKED', 'This evaluation has already been submitted.');
    const fields = { marks: payload.marks, notes: payload.notes ?? '', total, status: 'draft' };
    const saved = await Evaluation.findOneAndUpdate({ ...key, status: 'draft' }, { $set: fields }, {
      upsert: !existing, returnDocument: 'after', session,
    });
    if (!saved) fail(409, 'SCORE_LOCKED', 'This evaluation has already been submitted.');
    return saved;
  });
  res.json({ evaluation });
}));

judgeRouter.post('/marksheet/submit', endpoint(async (req, res) => {
  confirmed.parse(req.body);
  await mongoose.connection.transaction(async (session) => {
    const event = await writableAssignment(req, session);
    const filter = { eventId: event.id, judgeId: req.judgeId, registrationId: { $in: event.judgingRoster.map((row) => row.registrationId) } };
    const rows = await Evaluation.find(filter).session(session);
    if (rows.length !== event.judgingRoster.length) fail(409, 'INCOMPLETE_MARKS', 'Save a complete scorecard for every assigned participant first.');
    const drafts = rows.filter(({ status }) => status === 'draft');
    if (!drafts.length) fail(409, 'SCORE_LOCKED', 'This marksheet has already been submitted.');
    const submittedAt = new Date();
    const operations = drafts.map((row) => ({
      updateOne: {
        filter: { _id: row._id, status: 'draft' },
        update: { $set: { total: calculateScore(event.rubric, row.marks, true), status: 'submitted', submittedAt } },
      },
    }));
    await Evaluation.bulkWrite(operations, { session });
  });
  res.json({ ok: true });
}));
