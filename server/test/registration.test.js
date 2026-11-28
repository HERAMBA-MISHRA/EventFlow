import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { inflateRawSync } from 'node:zlib';
import express from 'express';
import cookieParser from 'cookie-parser';
import { requireIsolatedDatabase } from './require-isolated.js';
import mongoose from 'mongoose';
import { mandatoryFields } from '../../shared/registrationForm.js';

requireIsolatedDatabase();
process.env.NODE_ENV = 'test';
process.env.MONGODB_DB_NAME = 'eventflow_automated_test';
process.env.TEST_SKIP_RATE_LIMIT = 'true';
process.env.RESEND_API_KEY = '';
process.env.EMAIL_PROVIDER = 'resend';
process.env.GMAIL_APP_PASSWORD = '';
process.env.EMAIL_FROM = '';

const { default: Event } = await import('../models/Event.js');
const { default: Registration } = await import('../models/Registration.js');
const { default: Organizer } = await import('../models/Organizer.js');
const { default: EmailCampaign } = await import('../models/EmailCampaign.js');
const { default: EmailDelivery } = await import('../models/EmailDelivery.js');
const { default: EmailTemplate } = await import('../models/EmailTemplate.js');
const { connectDB, disconnectDB } = await import('../config/db.js');
const { createSessionMiddleware } = await import('../config/session.js');
const { default: authRouter } = await import('../routes/auth.js');
const { default: eventsRouter } = await import('../routes/events.js');
const { default: publicRouter } = await import('../routes/publicRegistration.js');
const { handleCsrfError } = await import('../middleware/csrf.js');
const { errorHandler } = await import('../middleware/security.js');

const runId = Date.now();
const identities = ['owner', 'other'].map((role) => `${role}-${runId}@eventflow.test`);
const password = 'SyntheticRegistrationTest123!';
const questions = [
  ...mandatoryFields,
  { id: 'track', label: 'Track', type: 'select', required: true, options: ['Web', 'Mobile'] },
  { id: 'notes', label: 'Notes', type: 'textarea' },
  { id: 'experience', label: 'Years of experience', type: 'number' },
  { id: 'sessionDate', label: 'Preferred date', type: 'date' },
  { id: 'agree', label: 'Consent', type: 'checkbox', required: true },
];
const answers = (email = 'guest@eventflow.test') => ({ fullName: 'Test Guest', email, track: 'Web', agree: true });
let base;
let server;
let sessions;
let owner;
let other;
let ownerId;
const eventIds = [];

function client() {
  const cookies = new Map();
  let token;
  const api = async (path, method = 'GET', payload, protectedRequest = false) => {
    const response = await fetch(base + path, {
      method,
      headers: {
        Cookie: [...cookies].map(([key, value]) => `${key}=${value}`).join('; '),
        ...(payload !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(protectedRequest ? { 'x-csrf-token': token } : {}),
      },
      body: payload === undefined ? undefined : JSON.stringify(payload),
    });
    for (const cookie of response.headers.getSetCookie()) {
      const part = cookie.split(';', 1)[0];
      const equals = part.indexOf('=');
      cookies.set(part.slice(0, equals), part.slice(equals + 1));
    }
    return response;
  };
  const renew = async () => { token = (await (await api('/api/auth/csrf')).json()).csrfToken; };
  return { api, renew };
}

const guest = client();
const publicPath = (event) => `/api/register/${event.slug}`;
const rosterPath = (event) => `/api/events/${event._id}/registrations`;
const guestSubmit = (event, data) => guest.api(publicPath(event), 'POST', { answers: data });
const manual = (event, data) => owner.api(rosterPath(event), 'POST', { answers: data }, true);
const patchEvent = (event, data) => owner.api(`/api/events/${event._id}`, 'PATCH', data, true);
const change = (event, id, data) => owner.api(`${rosterPath(event)}/${id}`, 'PATCH', data, true);
const remove = (event, id) => owner.api(`${rosterPath(event)}/${id}`, 'DELETE', undefined, true);
const read = (event, query = '') => owner.api(rosterPath(event) + query).then((res) => res.json());
const checkCount = async (event, count) => {
  assert.equal(await Registration.countDocuments({ eventId: event._id, status: 'active' }), count);
  assert.equal((await Event.findById(event._id).lean()).registrationCount, count);
};
async function fixture(overrides = {}) {
  const when = (hours) => new Date(Date.now() + hours * 3600000);
  const event = await Event.create({
    organizerId: ownerId, title: 'Registration Test Event', slug: `registration-test-${runId}-${eventIds.length}`,
    type: 'Hackathon', description: 'Synthetic event for registration integration tests.',
    startDate: when(4), endDate: when(6), registrationDeadline: when(3),
    locationType: 'in-person', venueOrLink: 'Campus Hall', capacity: 10,
    status: 'published', formPublished: true, formSchema: questions,
    formDetails: { title: 'Guest Form', description: 'Reserve a spot', instructions: 'Bring your ID' },
    ...overrides,
  });
  eventIds.push(event._id);
  return event;
}

before(async () => {
  await connectDB();
  assert.equal(mongoose.connection.name, 'eventflow_automated_test');
  await Promise.all([Event.init(), Registration.init()]);
  const app = express();
  app.use('/api/register', publicRouter);
  app.use(express.json({ limit: '192kb' }));
  app.use(cookieParser(process.env.SESSION_SECRET || 'synthetic_cookie_parser_config'));
  sessions = createSessionMiddleware();
  app.use(sessions);
  app.use('/api/auth', authRouter);
  app.use('/api/events', eventsRouter);
  app.use(handleCsrfError, errorHandler);
  await new Promise((resolve) => { server = app.listen(0, '127.0.0.1', resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  [owner, other] = [client(), client()];
  for (const [index, account] of [owner, other].entries()) {
    const email = identities[index];
    await account.renew();
    assert.equal((await account.api('/api/auth/signup', 'POST', {
      name: 'Registration Test Organizer', email, password, confirmPassword: password, role: 'organizer',
    }, true)).status, 201);
    assert.equal((await account.api('/api/auth/login', 'POST', { email, password, role: 'organizer' }, true)).status, 200);
    await account.renew();
  }
  ownerId = (await Organizer.findOne({ email: identities[0] }))._id;
});

after(async () => {
  if (server) {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
  if (mongoose.connection.name === 'eventflow_automated_test') {
    const eventId = { $in: eventIds };
    await Promise.all([EmailDelivery, EmailCampaign, EmailTemplate].map((model) => model.deleteMany({ eventId })));
    await Registration.deleteMany({ eventId: { $in: eventIds } });
    await Event.deleteMany({ _id: { $in: eventIds } });
    await Organizer.deleteMany({ email: { $in: identities } });
  }
  if (sessions?.store?.close) await sessions.store.close();
  await disconnectDB();
});

test('public form returns only whitelisted metadata and saved questions', async () => {
  const event = await fixture();
  const response = await guest.api(publicPath(event));
  assert.equal(response.status, 200);
  assert.match(response.headers.get('cache-control'), /no-store/);
  const form = (await response.json()).event;
  assert.equal(form.formDetails.instructions, 'Bring your ID');
  assert.equal(form.venue, 'Campus Hall');
  assert.equal(form.accepting, true);
  assert.deepEqual(form.fields.map(({ id }) => id), questions.map(({ id }) => id));
  for (const key of ['_id', 'organizerId', 'rubric', 'registrationCount', 'registrations']) assert.ok(!(key in form));
});

test('draft events, unpublished forms and cancelled events reject public reads and submissions', async () => {
  for (const state of [{ status: 'draft' }, { formPublished: false }, { status: 'cancelled' }]) {
    const event = await fixture(state);
    assert.equal((await guest.api(publicPath(event))).status, 404);
    assert.equal((await guestSubmit(event, answers())).status, 404);
    await checkCount(event, 0);
  }
});

test('virtual meeting links are excluded from public event information', async () => {
  const event = await fixture({ locationType: 'virtual', venueOrLink: 'https://example.test/private-meeting' });
  const body = await (await guest.api(publicPath(event))).json();
  assert.equal(body.event.venue, null);
  assert.equal(JSON.stringify(body).includes('private-meeting'), false);
});

test('guest submission stores normalized identity, typed answers and a question snapshot', async () => {
  const event = await fixture();
  const response = await guestSubmit(event, { ...answers('  Guest@EventFlow.Test '), experience: 2.5, sessionDate: '2028-02-29' });
  assert.equal(response.status, 201);
  const receipt = await response.json();
  assert.deepEqual(Object.keys(receipt), ['registrationId']);
  const row = await Registration.findOne({ eventId: event._id }).lean();
  assert.equal(row.registrationId, receipt.registrationId);
  assert.equal(row.email, 'guest@eventflow.test');
  assert.equal(row.answers.experience, 2.5);
  assert.equal(row.answers.sessionDate, '2028-02-29');
  assert.equal(row.questions.find(({ id }) => id === 'track').label, 'Track');
  await checkCount(event, 1);
});

test('missing identity and required questions produce field errors without claiming capacity', async () => {
  const event = await fixture();
  const response = await guestSubmit(event, { fullName: 'Participant' });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.deepEqual(body.errors.map(({ field }) => field), ['email', 'track', 'agree']);
  await checkCount(event, 0);
});

test('invalid typed, choice and unknown answers and mass assignment are rejected', async () => {
  const event = await fixture();
  const response = await guestSubmit(event, {
    ...answers(), agree: false, track: 'Other', experience: '4', sessionDate: '2027-02-29', another: 'unexpected',
  });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).errors.length, 5);
  assert.equal((await guest.api(publicPath(event), 'POST', { answers: answers(), status: 'active' })).status, 400);
  await checkCount(event, 0);
});

test('duplicate normalized email is rejected, including simultaneous attempts', async () => {
  const event = await fixture();
  const results = await Promise.all([
    guestSubmit(event, answers('Duplicate@eventflow.test')),
    guestSubmit(event, answers(' duplicate@eventflow.test ')),
  ]);
  assert.deepEqual(results.map(({ status }) => status).sort(), [201, 409]);
  assert.equal((await results.find(({ status }) => status === 409).json()).code, 'DUPLICATE_REGISTRATION');
  await checkCount(event, 1);
});

test('registration deadline closes the public form and blocks submission', async () => {
  const event = await fixture({ registrationDeadline: new Date(Date.now() - 60_000) });
  const form = (await (await guest.api(publicPath(event))).json()).event;
  assert.equal(form.accepting, false);
  assert.match(form.reason, /deadline/i);
  assert.equal((await guestSubmit(event, answers())).status, 409);
  await checkCount(event, 0);
});

test('parallel requests cannot overfill capacity and closed state reflects committed counts', async () => {
  const event = await fixture({ capacity: 2 });
  const results = await Promise.all(Array.from({ length: 7 }, (_, index) =>
    guestSubmit(event, answers(`guest${index}@eventflow.test`))
  ));
  assert.deepEqual(results.map(({ status }) => status).sort(), [201, 201, 409, 409, 409, 409, 409]);
  await checkCount(event, 2);
  const form = (await (await guest.api(publicPath(event))).json()).event;
  assert.equal(form.accepting, false);
  assert.match(form.reason, /capacity/i);
  assert.equal((await patchEvent(event, { capacity: 1 })).status, 409);
});

test('manual entry, filters, sorting, pagination and permitted edits use real registration rows', async () => {
  const event = await fixture({ status: 'draft', formPublished: false });
  const result = await manual(event, { ...answers(), notes: 'First response' });
  assert.equal(result.status, 201);
  const created = (await result.json()).participant;
  assert.equal((await manual(event, { ...answers('other@eventflow.test'), fullName: 'Alpha Guest' })).status, 201);
  const page = await read(event, '?pageSize=1&sort=fullName&direction=asc');
  assert.equal(page.total, 2);
  assert.equal(page.rows[0].fullName, 'Alpha Guest');
  assert.equal((await read(event, '?q=first%20response')).rows[0].id, created.id);
  const edited = await change(event, created.id, { answers: { ...answers('new@eventflow.test'), track: 'Mobile' } });
  assert.equal(edited.status, 200);
  assert.equal((await edited.json()).participant.email, 'new@eventflow.test');
  await checkCount(event, 2);
});

test('another organizer cannot list, edit, delete, manually add or export private registrations', async () => {
  const event = await fixture();
  const row = (await (await manual(event, answers())).json()).participant;
  const path = `${rosterPath(event)}/${row.id}`;
  assert.equal((await guest.api(rosterPath(event))).status, 401);
  assert.equal((await other.api(rosterPath(event))).status, 404);
  assert.equal((await other.api(path, 'PATCH', { status: 'cancelled' }, true)).status, 404);
  assert.equal((await other.api(path, 'DELETE', undefined, true)).status, 404);
  assert.equal((await other.api(rosterPath(event), 'POST', { answers: answers() }, true)).status, 404);
  assert.equal((await other.api(`${rosterPath(event)}/export`, 'POST', { format: 'csv' }, true)).status, 404);
  assert.equal((await owner.api(path, 'PATCH', { status: 'cancelled' })).status, 403);
  const anotherEvent = await fixture();
  assert.equal((await change(anotherEvent, row.id, { status: 'cancelled' })).status, 404);
});

test('cancel and remove release active slots while retaining immutable history', async () => {
  const event = await fixture({ capacity: 1 });
  const first = (await (await manual(event, answers())).json()).participant;
  assert.equal((await change(event, first.id, { status: 'cancelled' })).status, 200);
  await checkCount(event, 0);
  assert.equal((await read(event, '?status=cancelled')).rows.length, 1);
  const second = (await (await manual(event, answers('second@eventflow.test'))).json()).participant;
  assert.equal((await change(event, first.id, { status: 'active' })).status, 409);
  assert.equal((await remove(event, second.id)).status, 200);
  await checkCount(event, 0);
  assert.equal((await remove(event, second.id)).status, 404);
  assert.equal((await read(event)).total, 1);
  assert.equal(await Registration.countDocuments({ eventId: event._id, status: 'removed' }), 1);
  assert.equal((await change(event, first.id, { status: 'active' })).status, 200);
  await checkCount(event, 1);
});

test('form history rejects incompatible changes but permits optional additions and retains original labels', async () => {
  const event = await fixture();
  assert.equal((await guestSubmit(event, answers())).status, 201);
  assert.equal((await patchEvent(event, { formSchema: questions.filter(({ id }) => id !== 'notes') })).status, 409);
  const renamed = questions.map((field) => field.id === 'track' ? { ...field, label: 'Technology Track', options: ['Web', 'Mobile', 'Other'] } : field);
  assert.equal((await patchEvent(event, { formSchema: [...renamed, { id: 'newField', type: 'text', label: 'Extra', required: true }] })).status, 409);
  assert.equal((await patchEvent(event, {
    formSchema: [...renamed, { id: 'newField', type: 'text', label: 'Extra' }],
    formDetails: { title: 'Revised', description: '', instructions: 'Updated instructions' },
    formPublished: true,
  })).status, 200);
  assert.equal((await read(event)).rows[0].questions.find(({ id }) => id === 'track').label, 'Track');
  assert.equal((await owner.api(`/api/events/${event._id}`, 'DELETE', undefined, true)).status, 409);
  assert.ok(await Event.exists({ _id: event._id }));
});

function unzipXml(buffer) {
  const end = buffer.lastIndexOf(Buffer.from('504b0506', 'hex'));
  assert.ok(end >= 0, 'Excel file contains a ZIP central directory');
  const entries = buffer.readUInt16LE(end + 10);
  let cursor = buffer.readUInt32LE(end + 16);
  const xml = new Map();
  for (let i = 0; i < entries; i++) {
    assert.equal(buffer.readUInt32LE(cursor), 0x02014b50);
    const compression = buffer.readUInt16LE(cursor + 10);
    const length = buffer.readUInt32LE(cursor + 20);
    const nameLength = buffer.readUInt16LE(cursor + 28);
    const extraLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const local = buffer.readUInt32LE(cursor + 42);
    const name = buffer.toString('utf8', cursor + 46, cursor + 46 + nameLength);
    const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
    const data = buffer.subarray(start, start + length);
    xml.set(name, (compression === 8 ? inflateRawSync(data) : data).toString());
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  return xml;
}

test('Excel and CSV downloads contain all requested rows and neutralize formula input', async () => {
  const event = await fixture();
  const selected = (await (await manual(event, { ...answers(), notes: '=1+2' })).json()).participant;
  const foreignEvent = await fixture();
  const foreign = (await (await manual(foreignEvent, answers('foreign@eventflow.test'))).json()).participant;
  await Registration.insertMany(Array.from({ length: 21 }, (_, index) => ({
    eventId: event._id, fullName: `Export Row ${index}`, email: `export${index}@eventflow.test`,
    answers: { track: 'Web' }, status: 'cancelled', questions,
  })));
  assert.equal((await read(event)).rows.length, 20);
  const exportFile = (options) => owner.api(`${rosterPath(event)}/export`, 'POST', options, true);
  const all = await exportFile({ format: 'csv' });
  assert.equal(all.status, 200);
  assert.match(all.headers.get('content-disposition'), /\.csv/);
  const csv = await all.text();
  assert.equal(csv.split('\r\n').length, 23);
  assert.match(csv, /Registration ID/);
  assert.match(csv, /"Notes"/);
  assert.match(csv, /"'=1\+2"/);
  const filtered = await exportFile({ format: 'csv', scope: 'filtered', status: 'active' });
  assert.equal((await filtered.text()).split('\r\n').length, 2);
  const xlsx = await exportFile({ format: 'xlsx', scope: 'selected', ids: [selected.id, foreign.id] });
  assert.equal(xlsx.status, 200);
  assert.match(xlsx.headers.get('content-type'), /spreadsheetml/);
  const workbook = unzipXml(Buffer.from(await xlsx.arrayBuffer()));
  assert.ok(workbook.has('xl/workbook.xml'));
  const sheet = workbook.get('xl/worksheets/sheet1.xml');
  assert.equal((sheet.match(/<row[ >]/g) ?? []).length, 2);
  assert.doesNotMatch(sheet, /<f[ >]/);
  assert.match([...workbook.values()].join(''), /=1\+2/);
});

test('public submission limiter rejects excess requests without accepting an invalid body', async () => {
  process.env.TEST_SKIP_RATE_LIMIT = 'false';
  try {
    const event = await fixture();
    for (let i = 0; i < 25; i++) assert.equal((await guestSubmit(event, {})).status, 400);
    assert.equal((await guestSubmit(event, answers())).status, 429);
    await checkCount(event, 0);
  } finally {
    process.env.TEST_SKIP_RATE_LIMIT = 'true';
  }
});
