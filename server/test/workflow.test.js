import assert from 'node:assert/strict';
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { after, before, beforeEach, test } from 'node:test';
import { requireIsolatedDatabase } from './require-isolated.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import mongoose from 'mongoose';

requireIsolatedDatabase();
process.env.TEST_SKIP_RATE_LIMIT = 'true';
process.env.PUBLIC_APP_URL = 'https://example.test';
process.env.CERTIFICATE_CLAIM_SECRET = 'synthetic-disposable-certificate-claim-key';
const { default: Organizer } = await import('../models/Organizer.js');
const { hashPassword } = await import('../utils/password.js');
const { default: Event } = await import('../models/Event.js');
const { default: Registration } = await import('../models/Registration.js');
const { default: Evaluation } = await import('../models/Evaluation.js');
const { default: Certificate } = await import('../models/Certificate.js');
const { setEmailTransport, resetEmailTransport } = await import('../services/emailProvider.js');
const { prepareRubric, calculateScore } = await import('../services/judging.js');
const { marksheetLimit } = await import('../routes/judging.js');
const { rankEvaluations } = await import('../services/results.js');

let server, base, sessionStore;
let existingParticipant;
const messages = [];
let failNextCertificate = false;
const password = 'SyntheticTestPass123!';
function client() {
  const cookies = new Map();
  let csrf;
  let token;
  async function api(path, method = 'GET', body) {
    const response = await fetch(base + path, {
      method,
      headers: {
        ...(token ? { authorization: 'Bearer ' + token } : {}),
        cookie: [...cookies].map(([name, value]) => name + '=' + value).join('; '),
        ...(csrf && method !== 'GET' ? { 'x-csrf-token': csrf } : {}),
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    for (const cookie of response.headers.getSetCookie()) {
      const item = cookie.split(';')[0];
      cookies.set(item.substring(0, item.indexOf('=')), item.substring(item.indexOf('=') + 1));
    }
    return response;
  }
  async function renew() { csrf = (await (await api('/api/auth/csrf')).json()).csrfToken; }
  return {
    api, renew, useLink(url) { token = new URL(url).hash.slice(1); },
    async login(email, role, signup = true) {
      await renew();
      if (signup) assert.equal((await api('/api/auth/signup', 'POST', { name: 'Workflow account', email, password, confirmPassword: password, role })).status, 201);
      assert.equal((await api('/api/auth/login', 'POST', { email, password, role })).status, 200);
      await renew();
      return (await (await api('/api/auth/me')).json()).user.id;
    },
  };
}

before(async () => {
  process.env.MONGODB_DB_NAME = 'eventflow_workflow_test';
  await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.MONGODB_DB_NAME });
  const { default: app } = await import('../index.js');
  sessionStore = app.locals.sessionStore;
  setEmailTransport(async (message) => {
    messages.push(message);
    if (message.attachments?.length && failNextCertificate) {
      failNextCertificate = false;
      return { ok: false, retryable: true, error: 'Fixture failure' };
    }
    return { ok: true, messageId: 'workflow-test' };
  });
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = 'http://127.0.0.1:' + server.address().port;
});

after(async () => {
  resetEmailTransport();
  if (server) await new Promise((resolve) => server.close(resolve));
  await sessionStore?.close();
  await Promise.allSettled(mongoose.connections.map((connection) => connection.close()));

});

beforeEach(() => {
  authLimiter.resetKey('127.0.0.1');
  marksheetLimit.resetKey('127.0.0.1');
});

test('rubric weights normalize and marks validate independently', () => {
  const legacy = [{ name: 'Clarity', maxScore: 20 }, { name: 'Depth', maxScore: 10 }];
  const prepared = prepareRubric(legacy);
  assert.notEqual(prepared[0].id, prepared[1].id);
  assert.deepEqual(prepareRubric(legacy, true).map(({ weight }) => weight), [50, 50]);
  assert.deepEqual(prepareRubric(legacy.map((criterion) => ({ ...criterion, weight: 25 })), true)
    .map(({ weight }) => weight), [50, 50]);
  assert.deepEqual(prepareRubric([...legacy, { name: 'Delivery', maxScore: 10 }], true)
    .map(({ weight }) => weight), [33.34, 33.33, 33.33]);
  assert.throws(() => prepareRubric([{ ...legacy[0], weight: 0 }], true), /at least one positive weight/);
  const rubric = prepareRubric(prepared.map((criterion, i) => ({ ...criterion, weight: i ? 30 : 70 })), true);
  assert.equal(rubric[0].id, prepared[0].id);
  const marks = [{ criterionId: rubric[0].id, value: 10 }, { criterionId: rubric[1].id, value: 10 }];
  assert.equal(calculateScore(rubric, marks, true), 65);
  assert.throws(() => calculateScore(rubric, marks.slice(1), true), /Complete/);
  for (const value of [-1, 21, Infinity]) assert.throws(() => calculateScore(rubric, [{ ...marks[0], value }], false));
  assert.throws(() => calculateScore(rubric, [marks[0], marks[0]], false));
  assert.throws(() => calculateScore(rubric, [{ criterionId: 'unknown', value: 0 }], false));
});

test('reusable links, frozen assignments, private scores and atomic marksheet submission', async () => {
  const owner = client();
  const judge = client();
  existingParticipant = client();
  const stranger = client();
  const organizerId = await owner.login('workflow-owner@example.test', 'organizer');
  const judgeEmail = 'workflow-judge@example.test';
  await existingParticipant.login(judgeEmail, 'participant');
  await judge.renew();
  await stranger.login('workflow-other@example.test', 'organizer');
  const event = await Event.create({
    organizerId, title: 'Judging workflow', type: 'Hackathon', description: 'Fixture for judging lifecycle.', rubric: [],
    locationType: 'in-person', venueOrLink: 'Room A', capacity: 10, slug: 'workflow',
    startDate: new Date(Date.now() + 2 * 86400000), endDate: new Date(Date.now() + 3 * 86400000),
    registrationDeadline: new Date(Date.now() + 86400000), status: 'published', formPublished: true,
  });
  const registration = await Registration.create({
    eventId: event.id, fullName: 'Entry One', email: 'entry@example.test', answers: { fullName: 'Entry One', email: 'entry@example.test' },
  });
  const secondEntry = await Registration.create({ eventId: event.id, fullName: 'Entry Two', email: 'entry-two@example.test' });
  const org = '/api/events/' + event.id + '/judging';
  const work = '/api/judge/marksheet';
  const selection = { confirm: true, participants: [registration.id, secondEntry.id] };
  assert.equal((await client().api(work)).status, 401);
  assert.equal((await stranger.api(org)).status, 404);
  assert.equal((await judge.api(work)).status, 401);
  const judgeDetails = { name: 'Judge One' };
  const addJudge = (body) => owner.api(org + '/marksheets', 'POST', body);
  assert.equal((await addJudge({ ...judgeDetails, participants: selection.participants })).status, 409);
  assert.equal((await owner.api(org + '/close', 'POST', { confirm: true })).status, 200);
  assert.equal((await addJudge(judgeDetails)).status, 400);
  assert.equal((await addJudge({ ...judgeDetails, participants: [organizerId] })).status, 409);
  assert.equal((await addJudge({ ...judgeDetails, participants: selection.participants })).status, 409);
  assert.equal((await (await owner.api(org)).json()).judges.length, 0);
  const rubric = prepareRubric([{ name: 'Quality', maxScore: 20, weight: 35 }]);
  assert.equal((await owner.api('/api/events/' + event.id, 'PATCH', { rubric })).status, 200);
  const created = await addJudge({ ...judgeDetails, participants: selection.participants });
  assert.equal(created.status, 201);
  const { url: originalLink, id: judgeInvitationId } = await created.json();
  assert.equal((await addJudge({ name: 'Conflicting Judge', participants: [registration.id] })).status, 409);
  const linkPath = org + '/marksheets/' + judgeInvitationId;
  judge.useLink(originalLink);
  const immediate = await judge.api(work);
  assert.equal(immediate.status, 200);
  assert.equal(immediate.headers.get('set-cookie'), null);
  const ready = (await immediate.json()).event;
  assert.deepEqual(ready.roster.map(({ registrationId }) => registrationId), selection.participants);
  assert.equal(ready.rubric[0].maxScore, 20);
  assert.equal(ready.rubric[0].weight, 100);
  const replaced = await owner.api(linkPath + '/link', 'POST');
  assert.equal(replaced.status, 200);
  const { url: newLink } = await replaced.json();
  assert.equal((await judge.api(work)).status, 404);
  assert.notEqual(newLink, originalLink);
  judge.useLink(newLink);
  assert.ok(!(await (await owner.api(org)).text()).includes(new URL(newLink).hash.slice(1)));
  assert.equal((await stranger.api(linkPath + '/link', 'POST')).status, 404);
  assert.equal((await judge.api('/api/auth/me')).status, 401);
  const closed = await client().api('/api/register/workflow', 'POST', { answers: { fullName: 'Late Entry', email: 'late@example.test' } });
  assert.equal(closed.status, 409);
  assert.equal((await closed.json()).code, 'REGISTRATION_CLOSED');
  assert.equal((await owner.api('/api/events/' + event.id, 'PATCH', { rubric })).status, 409);
  const scorecard = work + '/evaluations/' + registration.id;
  assert.equal((await judge.api(work + '/submit', 'POST', { confirm: true })).status, 409);
  assert.equal((await judge.api(scorecard, 'PUT', { marks: [{ criterionId: rubric[0].id, value: 25 }] })).status, 400);
  assert.equal((await judge.api(scorecard, 'PUT', { marks: [{ criterionId: rubric[0].id, value: 15 }] })).status, 200);
  assert.equal((await (await owner.api(org)).json()).drafts, 1);
  const results = '/api/events/' + event.id + '/results';
  assert.equal((await owner.api(results + '/publish', 'POST', { confirm: true })).status, 409);
  assert.equal((await (await owner.api(results)).json()).rows[0].score, null);
  const final = { marks: [{ criterionId: rubric[0].id, value: 15 }], notes: 'Private scorecard note' };
  const secondCard = work + '/evaluations/' + secondEntry.id;
  assert.equal((await judge.api(secondCard, 'PUT', final)).status, 200);
  const reopened = client();
  reopened.useLink(newLink);
  assert.equal((await (await reopened.api(work)).json()).evaluations.length, 2);
  assert.equal((await judge.api(work + '/evaluations/' + organizerId, 'PUT', final)).status, 404);
  const competing = await Promise.all([judge, reopened].map((browser) => browser.api(work + '/submit', 'POST', { confirm: true })));
  assert.deepEqual(competing.map(({ status }) => status).sort(), [200, 409]);
  assert.ok((await (await reopened.api(work)).json()).evaluations.every(({ status }) => status === 'submitted'));
  assert.equal((await judge.api(scorecard, 'PUT', { marks: [] })).status, 409);
  const summary = await (await owner.api(org)).json();
  assert.equal(summary.submitted, 2);
  assert.equal(summary.judges[0].submittedAll, true);
  const submitted = await (await owner.api(linkPath)).json();
  assert.equal(submitted.evaluations.find(({ registrationId }) => registrationId === secondEntry.id).notes, final.notes);
  assert.equal(await Evaluation.countDocuments({ eventId: event.id, judgeId: judgeInvitationId }), 2);
  assert.equal((await Evaluation.findOne({ eventId: event.id })).total, 75);
  assert.equal((await stranger.api(results)).status, 404);
  const secondJudge = client();
  const secondCreated = await addJudge({ name: 'Second Judge' });
  assert.equal(secondCreated.status, 201);
  secondJudge.useLink((await secondCreated.json()).url);
  const secondSheet = await (await secondJudge.api(work)).json();
  assert.deepEqual(secondSheet.event.roster, ready.roster);
  assert.deepEqual(secondSheet.event.rubric, ready.rubric);
  assert.equal((await owner.api(results + '/publish', 'POST', { confirm: true })).status, 409);
  for (const id of selection.participants) {
    assert.equal((await secondJudge.api(work + '/evaluations/' + id, 'PUT', final)).status, 200);
  }
  assert.equal((await secondJudge.api(work + '/submit', 'POST', { confirm: true })).status, 200);
  const unresolved = await owner.api(results + '/publish', 'POST', { confirm: true });
  assert.equal(unresolved.status, 409);
  assert.equal((await unresolved.json()).code, 'TIES_UNRESOLVED');
  assert.equal((await owner.api(results + '/tie', 'PUT', { scoreKey: 7500, order: [registration.id, registration.id] })).status, 400);
  const tie = { scoreKey: 7500, order: [registration.id, secondEntry.id] };
  assert.equal((await owner.api(results + '/tie', 'PUT', tie)).status, 200);
  assert.equal((await owner.api(results + '/publish', 'POST', { confirm: true })).status, 200);
  assert.equal((await owner.api(results + '/tie', 'PUT', tie)).status, 409);
  assert.equal((await owner.api(results + '/publish', 'POST', { confirm: true })).status, 409);
  const published = await (await client().api('/api/results/workflow')).json();
  assert.deepEqual(published.rows, [{ rank: 1, name: 'Entry One', score: 75 }, { rank: 2, name: 'Entry Two', score: 75 }]);
  assert.equal((await owner.api(results + '/export')).status, 200);
  const certificatePath = '/api/events/' + event.id + '/certificates';
  assert.equal((await owner.api(certificatePath + '/issue', 'POST', selection)).status, 409);
  assert.equal((await owner.api('/api/events/' + event.id, 'PATCH', { status: 'completed' })).status, 200);
  const result = await owner.api(certificatePath + '/issue', 'POST', selection);
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), { issued: 2 });
  const certificate = await Certificate.findOne({ eventId: event.id, registrationId: registration.id }).lean();
  assert.equal(certificate.rank, 1);
  assert.equal(certificate.recipientName, 'Entry One');
});

test('arithmetic mean ignores drafts and missing evaluations; tied ranks require an explicit order', () => {
  const roster = [{ registrationId: 'a', name: 'A' }, { registrationId: 'b', name: 'B' }];
  const judges = ['x', 'y'].map((accountId) => ({ name: accountId, accountId, acceptedAt: new Date() }));
  const row = (registrationId, judgeId, total, status = 'submitted') => ({ registrationId, judgeId, total, status });
  const rows = [row('a', 'x', 70), row('a', 'y', 90), row('b', 'x', 80), row('b', 'y', 0, 'draft')];
  const provisional = rankEvaluations(roster, judges, rows, []);
  assert.equal(provisional.complete, false);
  assert.deepEqual(provisional.rows.map(({ score, rank }) => [score, rank]), [[80, 1], [80, 1]]);
  rows[3] = row('b', 'y', 80.005 - 0.001);
  const resolved = rankEvaluations(roster, judges, rows, [{ scoreKey: 8000, order: ['b', 'a'] }]);
  assert.equal(resolved.complete, true);
  assert.deepEqual(resolved.rows.map(({ name, rank }) => [name, rank]), [['B', 1], ['A', 2]]);
});

test('workshop certificates generate one PDF per active selection, verify publicly, and deliver and claim securely', async () => {
  const owner = client();
  const participant = client();
  const stranger = existingParticipant;
  const organizerId = await owner.login('cert-owner@example.test', 'organizer');
  await participant.login('cert-participant@example.test', 'participant');
  const event = await Event.create({
    organizerId, title: 'Workshop certificate lifecycle', type: 'Workshop / Session', description: 'Noncompetitive fixture.',
    locationType: 'in-person', venueOrLink: 'Room A', capacity: 10, slug: 'workshop-certificates',
    startDate: new Date(), endDate: new Date(Date.now() + 86400000),
    registrationDeadline: new Date(Date.now() - 86400000), status: 'completed',
  });
  const [active, cancelled, second] = await Registration.create([
    { eventId: event.id, fullName: 'Workshop Participant', email: 'cert-participant@example.test' },
    { eventId: event.id, fullName: 'Cancelled', email: 'cert-cancelled@example.test', status: 'cancelled' },
    { eventId: event.id, fullName: 'Workshop Participant Two', email: 'cert-second@example.test' },
  ]);
  const path = '/api/events/' + event.id + '/certificates';
  const template = {
    issuer: 'Workshop host', participationWording: 'For completing', winnerWording: 'In recognition of achievement at', signatory: 'Host',
  };
  assert.equal((await owner.api(path + '/template', 'PUT', { ...template, issuer: '' })).status, 400);
  assert.equal((await owner.api(path + '/template', 'PUT', template)).status, 200);
  assert.equal((await owner.api(path + '/preview', 'POST', { winner: true, template: { ...template, logo: 'bm90LWEtanBlZw==' } })).status, 400);
  const preview = await owner.api(path + '/preview', 'POST', { winner: true, template });
  assert.equal(preview.status, 200);
  assert.equal(Buffer.from(await preview.arrayBuffer()).subarray(0, 4).toString(), '%PDF');
  assert.equal(await Certificate.countDocuments({ eventId: event.id }), 0);
  const issue = (ids) => owner.api(path + '/issue', 'POST', { confirm: true, participants: ids });
  assert.equal((await issue([cancelled.id])).status, 409);
  const issued = await Promise.all([issue([active.id, second.id]), issue([active.id, second.id])]);
  assert.deepEqual((await Promise.all(issued.map(async (res) => {
    assert.equal(res.status, 200);
    return (await res.json()).issued;
  }))).sort(), [0, 2]);
  const config = await (await owner.api(path)).json();
  assert.equal(config.certificates.length, 2);
  assert.equal(config.certificates[0].issuer, template.issuer);
  assert.notEqual(config.certificates[0].publicId, config.certificates[1].publicId);
  const id = config.certificates.find((row) => row.registrationId === active.id).publicId;
  assert.match(id, /^[a-f0-9]{48}$/);
  assert.equal((await stranger.api(path + '/pdf/' + id)).status, 403);
  const pdf = await owner.api(path + '/pdf/' + id);
  assert.equal(pdf.status, 200);
  assert.match(pdf.headers.get('content-type'), /application\/pdf/);
  assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0, 4).toString(), '%PDF');
  const zip = await owner.api(path + '/zip');
  assert.equal(zip.status, 200);
  const JSZip = (await import('jszip')).default;
  const archive = await JSZip.loadAsync(await zip.arrayBuffer());
  assert.equal(Object.keys(archive.files).length, 2);
  assert.equal((await archive.file('eventflow-' + id + '.pdf').async('nodebuffer')).subarray(0, 4).toString(), '%PDF');
  const verify = await client().api('/api/certificates/verify/' + id);
  assert.equal(verify.status, 200);
  const original = await verify.json();
  assert.equal(verify.headers.get('cache-control'), 'no-store');
  assert.deepEqual(Object.keys(original).sort(), ['achievement', 'eventDate', 'eventName', 'eventType', 'issuedAt', 'issuer', 'name', 'publicId', 'status', 'type'].sort());
  assert.equal(original.status, 'valid');
  const account = '/api/participant/certificates';
  assert.equal((await participant.api(account + '/pdf/' + id)).status, 404);
  assert.equal((await participant.api(account + '/claim', 'POST', { id, code: 'a'.repeat(64) })).status, 404);
  failNextCertificate = true;
  const queue = () => owner.api(path + '/email', 'POST', { confirm: true, certificates: [id] });
  assert.deepEqual(await (await queue()).json(), { queued: 1 });
  assert.deepEqual(await (await queue()).json(), { queued: 0 });

  async function waitFor(expected) {
    for (let i = 0; i < 120; i++) {
      const data = await (await owner.api(path)).json();
      if (data.certificates.find(({ publicId }) => publicId === id)?.delivery?.status === expected) return;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    assert.fail('Delivery did not reach ' + expected);
  }
  await waitFor('failed');
  assert.deepEqual(await (await owner.api(path + '/retry', 'POST', { confirm: true })).json(), { retried: 1 });
  await waitFor('provider_accepted');
  assert.deepEqual(await (await owner.api(path + '/retry', 'POST', { confirm: true })).json(), { retried: 0 });
  const attachment = messages.at(-1).attachments[0];
  assert.equal(attachment.content.subarray(0, 4).toString(), '%PDF');
  const [claimId, code] = new URL(messages.at(-1).text.split(' ').at(-1)).hash.slice(1).split('.');
  assert.equal(claimId, id);
  assert.equal((await stranger.api(account + '/claim', 'POST', { id, code })).status, 404);
  assert.equal((await participant.api(account + '/claim', 'POST', { id, code })).status, 200);
  assert.equal((await participant.api(account + '/pdf/' + id)).status, 200);
  assert.equal((await stranger.api(account + '/pdf/' + id)).status, 404);
  const verification = '/api/certificates/verify/' + id;
  const admin = client();
  await Organizer.create({ name: 'Fixture admin', email: 'credential-admin@example.test', role: 'admin', passwordHash: await hashPassword(password) });
  const adminId = await admin.login('credential-admin@example.test', 'admin', false);
  const revokePath = '/api/admin/credentials/' + id + '/revoke';
  const revocation = { confirm: true, reason: 'Fixture revocation reason' };
  assert.equal((await participant.api(revokePath, 'POST', revocation)).status, 403);
  assert.equal((await client().api(revokePath, 'POST', revocation)).status, 401);
  assert.equal((await owner.api('/api/auth/me', 'PATCH', { name: 'Renamed organizer' })).status, 200);
  assert.equal((await owner.api('/api/events/' + event.id, 'PATCH', { title: 'Renamed event' })).status, 200);
  assert.equal((await owner.api('/api/auth/logout', 'POST')).status, 200);
  assert.deepEqual(await (await client().api(verification)).json(), original);
  assert.equal((await admin.api('/api/admin/organizers/' + organizerId + '/status', 'PATCH', { status: 'suspended', reason: 'Fixture review' })).status, 200);
  assert.deepEqual(await (await client().api(verification)).json(), original);
  assert.equal((await admin.api('/api/admin/organizers/' + organizerId + '/status', 'PATCH', { status: 'active' })).status, 200);
  await owner.login('cert-owner@example.test', 'organizer', false);
  assert.equal((await owner.api('/api/events/' + event.id, 'DELETE')).status, 200);
  assert.equal(await Event.exists({ _id: event.id }), null);
  assert.deepEqual(await (await client().api(verification)).json(), original);
  assert.equal((await participant.api(account + '/pdf/' + id)).status, 200);
  await Organizer.deleteOne({ _id: organizerId });
  assert.deepEqual(await (await client().api(verification)).json(), original);
  assert.equal((await admin.api(revokePath, 'POST', revocation)).status, 200);
  assert.equal((await admin.api(revokePath, 'POST', revocation)).status, 409);
  const revoked = await (await client().api(verification)).json();
  assert.equal(revoked.status, 'revoked');
  assert.ok(revoked.revokedAt);
  const { status, revokedAt, ...unchanged } = revoked;
  assert.deepEqual(unchanged, Object.fromEntries(Object.entries(original).filter(([key]) => key !== 'status')));
  assert.equal((await (await admin.api('/api/admin/credentials/' + id)).json()).revokedBy, adminId);
  const filtered = await (await admin.api('/api/admin/credentials?q=workshop&status=revoked')).json();
  assert.deepEqual(filtered.credentials.map(({ publicId }) => publicId), [id]);
  assert.equal((await client().api('/api/certificates/verify/invalid')).status, 400);
  assert.equal((await client().api('/api/certificates/verify/' + 'a'.repeat(48))).status, 404);

});

test('registration claim proves mailbox possession, consumes challenge and exposes only personal published results', async () => {
  const owner = client();
  const participant = client();
  const stranger = client();
  const organizerId = await owner.login('claim-owner@example.test', 'organizer');
  const email = 'claim-participant@example.test';
  const participantId = await participant.login(email, 'participant');
  await stranger.login('claim-other@example.test', 'participant');
  const event = await Event.create({
    organizerId, title: 'Registration claim fixture', type: 'Hackathon', description: 'Fixture for the registration claim.',
    locationType: 'in-person', venueOrLink: 'Room A', capacity: 10, slug: 'registration-claim',
    startDate: new Date(), endDate: new Date(Date.now() + 86400000),
    registrationDeadline: new Date(Date.now() - 86400000), status: 'completed',
  });
  const own = await Registration.create({ eventId: event.id, fullName: 'Claimed Participant', email });
  const other = await Registration.create({ eventId: event.id, fullName: 'Other Participant', email: 'private@example.test' });
  const path = '/api/participant/registrations';
  assert.deepEqual(await (await participant.api(path)).json(), { registrations: [] });
  assert.equal((await owner.api(path)).status, 403);
  assert.equal((await participant.api(path + '/claim-request', 'POST')).status, 202);
  const token = new URL(messages.at(-1).text.split(' ').at(-1)).hash.slice(1);
  assert.equal((await stranger.api(path + '/claim', 'POST', { token })).status, 404);
  await Organizer.updateOne({ _id: participantId }, { $set: { registrationClaimExpiresAt: new Date(0) } });
  assert.equal((await participant.api(path + '/claim', 'POST', { token })).status, 404);
  await Organizer.updateOne({ _id: participantId }, { $set: { registrationClaimExpiresAt: new Date(Date.now() + 10000) } });
  const attempts = await Promise.all([1, 2].map(() => participant.api(path + '/claim', 'POST', { token })));
  assert.deepEqual(attempts.map(({ status }) => status).sort(), [200, 404]);
  assert.equal((await (await participant.api(path)).json()).registrations[0].result, null);
  await Event.updateOne({ _id: event.id }, { $set: { publishedResults: {
    title: event.title, publishedAt: new Date(), rows: [
      { registrationId: own.id, name: own.fullName, score: 80, rank: 2 },
      { registrationId: other.id, name: other.fullName, score: 90, rank: 1 },
    ],
  } } });
  const { registrations } = await (await participant.api(path)).json();
  assert.equal(registrations.length, 1);
  assert.equal(registrations[0].result.rank, 2);
  assert.equal(registrations[0].result.score, 80);
  assert.equal(JSON.stringify(registrations).includes(other.fullName), false);
  assert.deepEqual(await (await stranger.api(path)).json(), { registrations: [] });
});

test('profile editing is self-only and wrong passwords cannot disclose role', async () => {
  const account = client();
  const anonymous = client();
  const email = 'profile-fixture@example.test';
  const accountId = await account.login(email, 'participant');
  await anonymous.renew();
  const mismatch = await anonymous.api('/api/auth/login', 'POST', { email, password: 'WrongPassword123!', role: 'admin' });
  assert.equal(mismatch.status, 401);
  const failure = await mismatch.json();
  assert.equal(failure.code, 'INVALID_CREDENTIALS');
  assert.equal(failure.actualRole, undefined);
  assert.equal((await anonymous.api('/api/auth/me', 'PATCH', { name: 'Forbidden' })).status, 401);
  assert.equal((await account.api('/api/auth/me', 'PATCH', { name: 'Rejected', role: 'admin' })).status, 400);
  assert.equal((await account.api('/api/auth/me', 'PATCH', { name: 'Rejected', email: 'changed@example.test' })).status, 400);
  const response = await account.api('/api/auth/me', 'PATCH', { name: 'Updated Profile' });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).user.id, accountId);
  assert.equal((await (await account.api('/api/auth/me')).json()).user.name, 'Updated Profile');
});

test('legacy judge identity survives reissue and a replacement can finish after revocation', async () => {
  const owner = client();
  const legacyClient = client();
  const replacement = client();
  const organizerId = await owner.login('replacement-owner@example.test', 'organizer');
  const historical = new mongoose.Types.ObjectId();
  const [criterion] = prepareRubric([{ name: 'Quality', maxScore: 10, weight: 100 }]);
  const event = await Event.create({
    organizerId, title: 'Replacement judging fixture', type: 'Hackathon', description: 'Fixture for replacement judging.',
    locationType: 'in-person', venueOrLink: 'Room A', capacity: 10, slug: 'replacement-judging',
    startDate: new Date(), endDate: new Date(Date.now() + 86400000),
    registrationDeadline: new Date(Date.now() - 86400000), status: 'completed',
    judgingStartedAt: new Date(), registrationClosed: true, rubric: [criterion],
    judgeInvitations: [{ name: 'Legacy Judge', email: 'legacy-judge@example.test', acceptedAt: new Date(1), sentAt: new Date(1), accountId: historical }],
  });
  const registrations = await Registration.create([
    { eventId: event.id, fullName: 'First Entry', email: 'first-replacement@example.test' },
    { eventId: event.id, fullName: 'Second Entry', email: 'second-replacement@example.test' },
  ]);
  await Event.updateOne({ _id: event.id }, { $set: {
    judgingRoster: registrations.map(({ _id, fullName, email }) => ({ registrationId: _id, name: fullName, email })),
  } });
  const score = { marks: [{ criterionId: criterion.id, value: 9 }], total: 90 };
  await Evaluation.create([
    { ...score, eventId: event.id, judgeId: historical, registrationId: registrations[0].id, status: 'submitted', submittedAt: new Date() },
    { ...score, eventId: event.id, judgeId: historical, registrationId: registrations[1].id, status: 'draft' },
  ]);
  const org = '/api/events/' + event.id + '/judging';
  const results = '/api/events/' + event.id + '/results';
  const marksheet = '/api/judge/marksheet';
  const invitationId = event.judgeInvitations[0].id;
  const legacyLink = await owner.api(org + '/marksheets/' + invitationId + '/link', 'POST');
  assert.equal(legacyLink.status, 200);
  legacyClient.useLink((await legacyLink.json()).url);
  assert.equal((await (await legacyClient.api(marksheet)).json()).evaluations.length, 2);
  assert.equal((await owner.api(org + '/marksheets/' + invitationId, 'DELETE')).status, 200);
  assert.equal((await legacyClient.api(marksheet)).status, 404);
  assert.equal((await legacyClient.api(marksheet + '/evaluations/' + registrations[1].id, 'PUT', { marks: score.marks })).status, 404);
  assert.equal((await owner.api(results + '/publish', 'POST', { confirm: true })).status, 409);
  const created = await owner.api(org + '/marksheets', 'POST', { name: 'Replacement Judge' });
  assert.equal(created.status, 201);
  const replacementLink = await created.json();
  replacement.useLink(replacementLink.url);
  assert.deepEqual((await (await replacement.api(marksheet)).json()).evaluations, []);
  for (const [index, registration] of registrations.entries()) {
    assert.equal((await replacement.api(marksheet + '/evaluations/' + registration.id, 'PUT', {
      marks: [{ criterionId: criterion.id, value: index + 5 }],
    })).status, 200);
  }
  assert.equal((await replacement.api(marksheet + '/submit', 'POST', { confirm: true })).status, 200);
  assert.equal((await owner.api(results + '/publish', 'POST', { confirm: true })).status, 200);
  assert.deepEqual((await (await client().api('/api/results/replacement-judging')).json()).rows.map(({ score }) => score), [70, 60]);
  assert.equal(await Evaluation.countDocuments({ judgeId: historical, status: 'submitted' }), 1);

  assert.equal((await owner.api(org + '/marksheets/' + replacementLink.id, 'DELETE')).status, 200);
  assert.equal((await replacement.api(marksheet)).status, 404);
  assert.deepEqual((await (await client().api('/api/results/replacement-judging')).json()).rows.map(({ score }) => score), [70, 60]);
});

test('legacy uninitialized event can prepare marksheets without rotating an existing direct link', async () => {
  const owner = client();
  const judge = client();
  const organizerId = await owner.login('legacy-setup@example.test', 'organizer');
  const eventId = new mongoose.Types.ObjectId();
  const existingJudgeId = new mongoose.Types.ObjectId();
  const linkNonce = randomBytes(32).toString('hex');
  const token = createHmac('sha256', process.env.SESSION_SECRET)
    .update('judge-marksheet:' + eventId + ':' + existingJudgeId + ':' + linkNonce).digest('hex');
  const [criterion] = prepareRubric([{ name: 'Saved rubric', maxScore: 10, weight: 100 }]);
  const event = await Event.create({
    _id: eventId, organizerId, title: 'Legacy judging setup', type: 'Hackathon', description: 'Fixture for automatic legacy judging setup.',
    locationType: 'in-person', venueOrLink: 'Room A', capacity: 10, slug: 'legacy-judging-setup',
    startDate: new Date(), endDate: new Date(Date.now() + 86400000),
    registrationDeadline: new Date(Date.now() - 86400000), status: 'published', registrationClosed: true,
    rubric: [criterion], judgeInvitations: [
      { _id: existingJudgeId, name: 'Existing Link', email: 'existing-direct@example.test', linkNonce,
        tokenHash: createHash('sha256').update(token).digest('hex') },
      { name: 'Legacy Judge', email: 'legacy-setup-judge@example.test', acceptedAt: new Date(1),
        accountId: new mongoose.Types.ObjectId() },
    ],
  });
  const registration = await Registration.create({ eventId, fullName: 'Legacy participant', email: 'legacy-entry@example.test' });
  const base = '/api/events/' + event.id + '/judging';
  const legacyId = event.judgeInvitations[1].id;
  judge.useLink('https://example.test/judge#' + token);
  const before = await judge.api('/api/judge/marksheet');
  assert.equal(before.status, 409);
  assert.equal((await before.json()).code, 'MARKSHEET_SETUP_REQUIRED');
  assert.equal((await owner.api(base + '/start', 'POST', { confirm: true, participants: [registration.id] })).status, 404);
  assert.equal((await owner.api(base + '/marksheets/' + legacyId + '/link', 'POST', { participants: [registration.id] })).status, 200);
  const ready = await judge.api('/api/judge/marksheet');
  assert.equal(ready.status, 200);
  assert.deepEqual((await ready.json()).event.roster, [{ registrationId: registration.id, name: 'Legacy participant' }]);
});
