import express from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import { doubleCsrfProtection } from '../middleware/csrf.js';
import { answerPayload } from '../validators/registration.js';
import { isCustomField } from '../../shared/registrationForm.js';
import {
  checkedAnswers, checkCapacity, countActive, createRegistration, mutateRegistrations,
  publicQuestions, RegistrationError, registrationHandler, validatedQuestions,
} from '../services/registrations.js';
import { sendRegistrationExport } from '../services/registrationExport.js';

const router = express.Router({ mergeParams: true });
const filters = {
  q: z.string().trim().max(120).default(''),
  status: z.enum(['all', 'active', 'cancelled']).default('all'),
  sort: z.string().max(110).default('registeredAt'),
  direction: z.enum(['asc', 'desc']).default('desc'),
};
const listQuery = z.object({
  ...filters,
  page: z.coerce.number().int().min(1).max(5000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
const exportQuery = z.strictObject({
  ...filters,
  format: z.enum(['csv', 'xlsx']),
  scope: z.enum(['all', 'filtered', 'selected']).default('all'),
  ids: z.array(z.string().refine((id) => mongoose.isObjectIdOrHexString(id))).max(5000).optional(),
});
const updatePayload = z.strictObject({
  answers: answerPayload.shape.answers.optional(),
  status: z.enum(['active', 'cancelled']).optional(),
}).refine(({ answers, status }) => answers !== undefined || status !== undefined);
const coreSort = new Set(['fullName', 'email', 'registrationId', 'registeredAt', 'status']);
const objectId = (id) => mongoose.isObjectIdOrHexString(id);

function parse(schema, input) {
  const result = schema.safeParse(input);
  if (!result.success) throw new RegistrationError(400, 'INVALID_REQUEST', 'Invalid participant request.');
  return result.data;
}

function rosterQuery(event, settings) {
  const { q, status, sort, direction } = settings;
  const fields = event.formSchema.filter(isCustomField);
  const query = { eventId: event._id, status: status === 'all' ? { $ne: 'removed' } : status };
  if (q) {
    const regex = new RegExp(q.replace(/[|\\{}()[\]^$+*?.]/g, '\\$&'), 'i');
    const paths = ['fullName', 'email', 'registrationId', ...fields.map(({ id }) => `answers.${id}`)];
    query.$or = paths.map((path) => ({ [path]: regex }));
  }
  const sortPath = coreSort.has(sort) ? sort : fields.some(({ id }) => sort === `field:${id}`)
    ? `answers.${sort.slice(6)}` : 'registeredAt';
  return { query, order: { [sortPath]: direction === 'asc' ? 1 : -1, _id: 1 } };
}

function participantView(row) {
  const { _id, fullName, email, registrationId, registeredAt, status, answers, questions } = row;
  return { id: _id.toString(), fullName, email, registrationId, registeredAt, status, answers, questions };
}

router.use(async (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (!objectId(req.params.id)) return res.status(400).json({ code: 'INVALID_ID', message: 'Invalid event ID.' });
  try {
    req.event = await Event.findOne({ _id: req.params.id, organizerId: req.user._id })
      .select('organizerId formSchema slug capacity status').lean();
    if (!req.event) return res.status(404).json({ code: 'EVENT_NOT_FOUND', message: 'Event not found.' });
    req.eventScope = { _id: req.event._id, organizerId: req.user._id };
    next();
  } catch (error) {
    next(error);
  }
});

router.get('/', registrationHandler(async (req, res) => {
  const settings = parse(listQuery, req.query);
  const { query, order } = rosterQuery(req.event, settings);
  const [rows, total, registrationCount, any] = await Promise.all([
    Registration.find(query).sort(order).skip((settings.page - 1) * settings.pageSize).limit(settings.pageSize).lean(),
    Registration.countDocuments(query),
    countActive(req.event._id),
    Registration.exists({ eventId: req.event._id }),
  ]);
  res.json({ rows: rows.map(participantView), total, registrationCount, hasRegistrations: Boolean(any) });
}));

router.post('/export', doubleCsrfProtection, registrationHandler(async (req, res) => {
  const settings = parse(exportQuery, req.body);
  const scoped = settings.scope === 'filtered' ? settings : { ...settings, q: '', status: 'all' };
  const { query, order } = rosterQuery(req.event, scoped);
  if (settings.scope === 'selected') {
    if (!settings.ids?.length) throw new RegistrationError(400, 'NO_SELECTION', 'Select participants to export.');
    query._id = { $in: settings.ids };
  }
  const rows = await Registration.find(query).sort(order).lean();
  await sendRegistrationExport(res, settings.format, req.event.slug, req.event.formSchema, rows);
}));

router.post('/', doubleCsrfProtection, registrationHandler(async (req, res) => {
  const { answers } = parse(answerPayload, req.body);
  const { result, registrationCount } = await createRegistration(req.eventScope, answers);
  res.status(201).json({ participant: participantView(result), registrationCount });
}));

const findParticipant = async (id, eventId, session) => {
  if (!objectId(id)) throw new RegistrationError(400, 'INVALID_ID', 'Invalid participant ID.');
  const participant = await Registration.findOne({ _id: id, eventId, status: { $ne: 'removed' } }).select('+claimedBy +claimedAt').session(session);
  if (!participant) throw new RegistrationError(404, 'PARTICIPANT_NOT_FOUND', 'Participant not found.');
  return participant;
};

router.patch('/:registrationId', doubleCsrfProtection, registrationHandler(async (req, res) => {
  const updates = parse(updatePayload, req.body);
  const { result, registrationCount } = await mutateRegistrations(req.eventScope, async ({ event, used, session }) => {
    const participant = await findParticipant(req.params.registrationId, event._id, session);
    if (updates.status === 'active' && participant.status !== 'active') {
      if (['cancelled', 'completed'].includes(event.status)) {
        throw new RegistrationError(409, 'EVENT_CLOSED', 'This event is closed to reactivation.');
      }
      checkCapacity(event, used);
    }
    if (updates.status) participant.status = updates.status;
    if (updates.answers) {
      const fields = validatedQuestions(event);
      const answers = checkedAnswers(fields, updates.answers);
      if (answers.email !== participant.email) participant.set({ claimedBy: undefined, claimedAt: undefined });
      participant.set(answers);
      const known = new Set(participant.questions.map(({ id }) => id));
      participant.questions.push(...publicQuestions(fields.filter(({ id }) => !known.has(id))));
    }
    return participant.save({ session });
  });
  res.json({ participant: participantView(result), registrationCount });
}));

router.delete('/:registrationId', doubleCsrfProtection, registrationHandler(async (req, res) => {
  const { registrationCount } = await mutateRegistrations(req.eventScope, async ({ event, session }) => {
    const participant = await findParticipant(req.params.registrationId, event._id, session);
    participant.status = 'removed';
    await participant.save({ session });
  });
  res.json({ registrationCount });
}));

export default router;
