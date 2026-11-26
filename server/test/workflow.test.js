import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.TEST_SKIP_RATE_LIMIT = 'true';
process.env.PUBLIC_APP_URL = 'https://example.test';
process.env.CERTIFICATE_CLAIM_SECRET = 'synthetic-disposable-certificate-claim-key';
const { default: Event } = await import('../models/Event.js');
const { default: Registration } = await import('../models/Registration.js');
const { default: Evaluation } = await import('../models/Evaluation.js');
const { default: Certificate } = await import('../models/Certificate.js');
const { setEmailTransport, resetEmailTransport } = await import('../services/emailProvider.js');
const { prepareRubric, calculateScore } = await import('../services/judging.js');
const { rankEvaluations } = await import('../services/results.js');

let db, server, base, sessionStore;
let existingParticipant;
const messages = [];
let failNextCertificate = false;
const password = 'SyntheticTestPass123!';
function client() {
  const cookies = new Map();
  let csrf;
  async function api(path, method = 'GET', body) {
    const response = await fetch(base + path, {
      method,
      headers: {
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
    api,
    async login(email, role) {
      await renew();
      assert.equal((await api('/api/auth/signup', 'POST', { name: 'Workflow account', email, password, confirmPassword: password, role })).status, 201);
      assert.equal((await api('/api/auth/login', 'POST', { email, password, role })).status, 200);
      await renew();
      return (await (await api('/api/auth/me')).json()).user.id;
    },
  };
}

before(async () => {
  db = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.MONGODB_URI = db.getUri();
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
  await db?.stop();
});

test('legacy criteria remain editable and require confirmed weights; scores validate independently', () => {
  const legacy = [{ name: 'Clarity', maxScore: 20 }, { name: 'Depth', maxScore: 10 }];
  const prepared = prepareRubric(legacy);
  assert.notEqual(prepared[0].id, prepared[1].id);
  assert.throws(() => prepareRubric(legacy, true), /weights totaling/);
  const rubric = prepareRubric(prepared.map((criterion, i) => ({ ...criterion, weight: i ? 30 : 70 })), true);
  assert.equal(rubric[0].id, prepared[0].id);
  const marks = [{ criterionId: rubric[0].id, value: 10 }, { criterionId: rubric[1].id, value: 10 }];
  assert.equal(calculateScore(rubric, marks, true), 65);
  assert.throws(() => calculateScore(rubric, marks.slice(1), true), /Complete/);
  for (const value of [-1, 21, Infinity]) assert.throws(() => calculateScore(rubric, [{ ...marks[0], value }], false));
  assert.throws(() => calculateScore(rubric, [marks[0], marks[0]], false));
  assert.throws(() => calculateScore(rubric, [{ criterionId: 'unknown', value: 0 }], false));
});

test('invitation, frozen assignments, private scores and immutable bulk finalization', async () => {
  const owner = client();
  const judge = client();
  existingParticipant = judge;
  const stranger = client();
  const organizerId = await owner.login('workflow-owner@example.test', 'organizer');
  const judgeEmail = 'workflow-judge@example.test';
  const judgeId = await judge.login(judgeEmail, 'participant');
  await stranger.login('workflow-other@example.test', 'organizer');
  const event = await Event.create({
    organizerId, title: 'Judging workflow', type: 'Hackathon', description: 'Fixture for judging lifecycle.',
    locationType: 'in-person', venueOrLink: 'Room A', capacity: 10, slug: 'workflow',
    startDate: new Date(Date.now() + 2 * 86400000), endDate: new Date(Date.now() + 3 * 86400000),
    registrationDeadline: new Date(Date.now() + 86400000), status: 'published', formPublished: true,
  });
  const registration = await Registration.create({
    eventId: event.id, fullName: 'Entry One', email: 'entry@example.test', answers: { fullName: 'Entry One', email: 'entry@example.test' },
  });
  const secondEntry = await Registration.create({ eventId: event.id, fullName: 'Entry Two', email: 'entry-two@example.test' });
  const org = '/api/events/' + event.id + '/judging';
  const work = '/api/judge/events/' + event.id;
  const selection = { confirm: true, participants: [registration.id, secondEntry.id] };
  assert.equal((await client().api(work)).status, 401);
  assert.equal((await stranger.api(org)).status, 404);
  assert.equal((await judge.api(work)).status, 404);
  assert.equal((await owner.api(org + '/start', 'POST', selection)).status, 409);
  assert.equal((await owner.api(org + '/invitations', 'POST', { name: 'Judge One', email: judgeEmail })).status, 201);
  const originalToken = new URL(messages.at(-1).text.split(' ').at(-1)).hash.slice(1);
  const judgeInvitationId = (await (await owner.api(org)).json()).judges[0].id;
  const resend = () => owner.api(org + '/invitations/' + judgeInvitationId + '/resend', 'POST');
  assert.equal((await resend()).status, 429);
  await Event.updateOne({ _id: event.id }, { $set: { 'judgeInvitations.0.sentAt': new Date(0) } });
  assert.equal((await resend()).status, 200);
  const token = new URL(messages.at(-1).text.split(' ').at(-1)).hash.slice(1);
  assert.notEqual(token, originalToken);
  assert.equal((await judge.api('/api/judge/accept', 'POST', { token: originalToken })).status, 409);
  assert.doesNotMatch(await (await owner.api(org)).text(), new RegExp(token));
  assert.equal((await stranger.api('/api/judge/accept', 'POST', { token })).status, 409);
  await Event.updateOne({ _id: event.id }, { $set: { 'judgeInvitations.0.expiresAt': new Date(0) } });
  assert.equal((await judge.api('/api/judge/accept', 'POST', { token })).status, 409);
  await Event.updateOne({ _id: event.id }, { $set: { 'judgeInvitations.0.expiresAt': new Date(Date.now() + 10000) } });
  assert.equal((await judge.api('/api/judge/accept', 'POST', { token })).status, 200);
  assert.equal((await judge.api('/api/judge/accept', 'POST', { token })).status, 409);
  assert.equal((await owner.api(org + '/close', 'POST', { confirm: true })).status, 200);
  const closed = await client().api('/api/register/workflow', 'POST', { answers: { fullName: 'Late Entry', email: 'late@example.test' } });
  assert.equal(closed.status, 409);
  assert.equal((await closed.json()).code, 'REGISTRATION_CLOSED');
  assert.equal((await owner.api(org + '/start', 'POST', selection)).status, 409);
  const rubric = prepareRubric([{ name: 'Quality', maxScore: 20, weight: 100 }]);
  assert.equal((await owner.api('/api/events/' + event.id, 'PATCH', { rubric })).status, 200);
  assert.equal((await owner.api(org + '/start', 'POST', selection)).status, 200);
  assert.equal((await owner.api('/api/events/' + event.id, 'PATCH', { rubric })).status, 409);
  assert.equal((await owner.api(org + '/start', 'POST', selection)).status, 409);
  const scorecard = work + '/evaluations/' + registration.id;
  assert.equal((await judge.api(work + '/submit-all', 'POST', { confirm: true })).status, 409);
  assert.equal((await judge.api(scorecard, 'PUT', { marks: [{ criterionId: rubric[0].id, value: 25 }], final: false })).status, 400);
  assert.equal((await judge.api(scorecard, 'PUT', { marks: [{ criterionId: rubric[0].id, value: 15 }], final: false })).status, 200);
  assert.equal((await (await owner.api(org)).json()).drafts, 1);
  const results = '/api/events/' + event.id + '/results';
  assert.equal((await owner.api(results + '/publish', 'POST', { confirm: true })).status, 409);
  assert.equal((await (await owner.api(results)).json()).rows[0].score, null);
  const final = { marks: [{ criterionId: rubric[0].id, value: 15 }], notes: 'Private scorecard note', final: true };
  const secondCard = work + '/evaluations/' + secondEntry.id;
  const competing = await Promise.all([judge.api(secondCard, 'PUT', final), judge.api(secondCard, 'PUT', final)]);
  assert.deepEqual(competing.map(({ status }) => status).sort(), [200, 409]);
  assert.equal((await judge.api(work + '/submit-all', 'POST', { confirm: true })).status, 200);
  assert.equal((await judge.api(work + '/submit-all', 'POST', { confirm: true })).status, 200);
  assert.equal((await judge.api(scorecard, 'PUT', { marks: [], final: false })).status, 409);
  assert.equal((await (await owner.api(org)).json()).submitted, 2);
  assert.equal(await Evaluation.countDocuments({ eventId: event.id, judgeId }), 2);
  assert.equal((await Evaluation.findOne({ eventId: event.id })).total, 75);
  assert.equal((await stranger.api(results)).status, 404);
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
  assert.deepEqual(Object.keys(await verify.json()).sort(), ['eventName', 'issuedAt', 'issuer', 'name', 'publicId', 'type'].sort());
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
});
