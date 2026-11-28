import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import express from 'express';
import cookieParser from 'cookie-parser';
import { requireIsolatedDatabase } from './require-isolated.js';
import nodemailer from 'nodemailer';

requireIsolatedDatabase();
process.env.NODE_ENV = 'test';
process.env.MONGODB_DB_NAME = 'eventflow_automated_test';
process.env.TEST_SKIP_RATE_LIMIT = 'true';
process.env.RESEND_API_KEY = '';
process.env.EMAIL_PROVIDER = '';
process.env.GMAIL_USER = '';
process.env.GMAIL_APP_PASSWORD = '';
process.env.EMAIL_FROM = '';

const { default: Event } = await import('../models/Event.js');
const { default: Registration } = await import('../models/Registration.js');
const { default: Organizer } = await import('../models/Organizer.js');
const { default: EmailTemplate } = await import('../models/EmailTemplate.js');
const { default: EmailCampaign } = await import('../models/EmailCampaign.js');
const { default: EmailDelivery } = await import('../models/EmailDelivery.js');
const { connectDB, disconnectDB } = await import('../config/db.js');
const { createSessionMiddleware } = await import('../config/session.js');
const { default: authRouter } = await import('../routes/auth.js');
const { default: eventsRouter } = await import('../routes/events.js');
const { default: publicRouter } = await import('../routes/publicRegistration.js');
const { handleCsrfError } = await import('../middleware/csrf.js');
const { errorHandler } = await import('../middleware/security.js');
const {
  getEmailProviderStatus, sendEmail, setEmailTransport, resetEmailTransport, verifyGmailConnection,
} = await import('../services/emailProvider.js');
const { recoverInterruptedEmailJobs, sendRegistrationConfirmationEmail } = await import('../services/emailQueue.js');

const runId = Date.now();
const password = 'SyntheticEmailTest123!';
let base;
let server;
let sessions;
let owner;
let other;
let guest;
let eventDoc;
let ownerId;
const eventIds = [];
const sentLog = [];

function client() {
  const cookies = new Map();
  let token;
  const api = async (path, method = 'GET', payload, protectedRequest = false) => {
    const response = await fetch(base + path, {
      method,
      headers: {
        Cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join('; '),
        ...(payload !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(protectedRequest ? { 'x-csrf-token': token } : {}),
      },
      body: payload === undefined ? undefined : JSON.stringify(payload),
    });
    for (const cookie of response.headers.getSetCookie()) {
      const part = cookie.split(';', 1)[0];
      const eq = part.indexOf('=');
      cookies.set(part.slice(0, eq), part.slice(eq + 1));
    }
    return response;
  };
  const renew = async () => {
    token = (await (await api('/api/auth/csrf')).json()).csrfToken;
  };
  return { api, renew };
}

async function waitForCampaign(eventId, campaignId, timeoutMs = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const res = await owner.api(`/api/events/${eventId}/emails/campaigns/${campaignId}`);
    const data = await res.json();
    if (!['pending', 'processing'].includes(data.campaign?.status)) return data;
    await new Promise((r) => setTimeout(r, 60));
  }
  throw new Error('Timed out waiting for email campaign to finish');
}

before(async () => {
  await connectDB();
  const app = express();
  app.use('/api/register', publicRouter);
  app.use(express.json({ limit: '192kb' }));
  app.use(cookieParser(process.env.SESSION_SECRET || 'test_secret_32_chars_minimum_required'));
  sessions = createSessionMiddleware();
  app.use(sessions);
  app.use('/api/auth', authRouter);
  app.use('/api/events', eventsRouter);
  app.use(handleCsrfError);
  app.use(errorHandler);

  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      base = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });

  owner = client();
  other = client();
  guest = client();

  for (const [idx, c] of [owner, other].entries()) {
    const email = `email-org-${idx}-${runId}@eventflow.test`;
    await c.renew();
    await c.api('/api/auth/signup', 'POST', {
      name: `Email Org ${idx}`,
      email,
      password,
      confirmPassword: password,
      role: 'organizer',
    }, true);
    await c.api('/api/auth/login', 'POST', { email, password, role: 'organizer' }, true);
    await c.renew();
  }

  const me = await (await owner.api('/api/auth/me')).json();
  ownerId = me.user.id;
  assert.ok(ownerId);

  const start = new Date(Date.now() + 86_400_000 * 3).toISOString();
  const end = new Date(Date.now() + 86_400_000 * 4).toISOString();
  const deadline = new Date(Date.now() + 86_400_000 * 2).toISOString();

  const createRes = await owner.api('/api/events', 'POST', {
    title: 'Email Test Summit 2026',
    type: 'Hackathon',
    description: 'Testing email templates, auto confirmation, campaigns, and retry logic.',
    locationType: 'in-person',
    venueOrLink: 'Auditorium B',
    capacity: 100,
    startDate: start,
    endDate: end,
    registrationDeadline: deadline,
  }, true);
  const created = await createRes.json();
  eventDoc = created.event;
  eventIds.push(eventDoc._id);

  await owner.api(`/api/events/${eventDoc._id}`, 'PATCH', {
    status: 'published',
    formPublished: true,
  }, true);
});

after(async () => {
  resetEmailTransport();
  if (eventIds.length) {
    await EmailDelivery.deleteMany({ eventId: { $in: eventIds } });
    await EmailCampaign.deleteMany({ eventId: { $in: eventIds } });
    await EmailTemplate.deleteMany({ eventId: { $in: eventIds } });
    await Registration.deleteMany({ eventId: { $in: eventIds } });
    await Event.deleteMany({ _id: { $in: eventIds } });
  }
  await Organizer.deleteMany({ email: { $regex: `${runId}@eventflow\\.test$` } });
  await sessions?.store?.close?.();
  await new Promise((resolve) => server?.close(resolve) ?? resolve());
  await disconnectDB();
});

test('template CRUD, unknown placeholders, and unsafe HTML rejection', async () => {
  const [listRes, overviewRes] = await Promise.all([
    owner.api(`/api/events/${eventDoc._id}/emails/templates`),
    owner.api(`/api/events/${eventDoc._id}/emails/overview`),
  ]);
  assert.equal(listRes.status, 200);
  const { templates } = await listRes.json();
  assert.equal(templates.length, 5);
  assert.equal((await overviewRes.json()).stats.templates, 5);
  assert.equal(await EmailTemplate.countDocuments({ eventId: eventDoc._id }), 5);

  const badPlaceholder = await owner.api(`/api/events/${eventDoc._id}/emails/templates`, 'POST', {
    name: 'Bad Placeholder',
    type: 'general_announcement',
    subject: 'Hello {{unknownField}}',
    body: 'Body text',
  }, true);
  assert.equal(badPlaceholder.status, 400);

  const badHtml = await owner.api(`/api/events/${eventDoc._id}/emails/templates`, 'POST', {
    name: 'Bad HTML',
    type: 'general_announcement',
    subject: 'Hello {{participantName}}',
    body: 'Click <script>alert(1)</script>',
  }, true);
  assert.equal(badHtml.status, 400);

  const createdRes = await owner.api(`/api/events/${eventDoc._id}/emails/templates`, 'POST', {
    name: 'Custom Welcome',
    type: 'general_announcement',
    subject: 'Welcome {{participantName}} to {{eventName}}',
    body: 'Venue: {{eventVenue}} | ID: {{registrationId}}',
  }, true);
  assert.equal(createdRes.status, 201);
  const { template } = await createdRes.json();

  const updateRes = await owner.api(`/api/events/${eventDoc._id}/emails/templates/${template._id}`, 'PATCH', {
    name: 'Custom Welcome v2',
  }, true);
  assert.equal(updateRes.status, 200);
  assert.equal((await updateRes.json()).template.name, 'Custom Welcome v2');

  const dupRes = await owner.api(`/api/events/${eventDoc._id}/emails/templates/${template._id}/duplicate`, 'POST', undefined, true);
  assert.equal(dupRes.status, 201);
  const dupId = (await dupRes.json()).template._id;

  const delRes = await owner.api(`/api/events/${eventDoc._id}/emails/templates/${dupId}`, 'DELETE', undefined, true);
  assert.equal(delRes.status, 200);
});

test('placeholder replacement and personalized preview', async () => {
  const res = await owner.api(`/api/events/${eventDoc._id}/emails/preview`, 'POST', {
    subject: 'Hi {{participantName}} at {{eventName}}',
    body: 'Date {{eventDate}}, Venue {{eventVenue}}, Organizer {{organizerName}}',
  }, true);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.isSample, true);
  assert.match(data.preview.subject, /Aarav Sharma/);
  assert.match(data.preview.subject, /Email Test Summit 2026/);
  assert.match(data.preview.text, /Auditorium B/);
  assert.match(data.preview.text, /Email Org 0/);
});

test('event ownership enforcement blocks cross-organizer email access', async () => {
  const getRes = await other.api(`/api/events/${eventDoc._id}/emails/overview`);
  assert.equal(getRes.status, 404);

  const postRes = await other.api(`/api/events/${eventDoc._id}/emails/campaigns`, 'POST', {
    name: 'Hijack',
    subject: 'Hi',
    body: 'Test',
    recipientFilter: { scope: 'all_active' },
  }, true);
  assert.equal(postRes.status, 404);
});

test('automatic registration confirmation, duplicate prevention, and resilience on provider failure', async () => {
  sentLog.length = 0;
  setEmailTransport(async (payload) => {
    sentLog.push(payload);
    return { ok: true, messageId: `msg_${sentLog.length}` };
  });

  // 1. Successful public registration triggers confirmation email
  const regRes = await guest.api(`/api/register/${eventDoc.slug}`, 'POST', {
    answers: { fullName: 'Alice Guest', email: `alice-${runId}@example.com` },
  });
  assert.equal(regRes.status, 201);
  const regData = await regRes.json();
  assert.equal(regRes.headers.get('X-Confirmation-Email-Status'), 'provider_accepted');
  assert.equal(sentLog.length, 1);
  assert.deepEqual(sentLog[0].to, [`alice-${runId}@example.com`]);

  // 2. Idempotency check: re-invoking confirmation for same registration does not send duplicate
  const regRow = await Registration.findOne({ registrationId: regData.registrationId }).lean();
  const dupConfirm = await sendRegistrationConfirmationEmail({ event: eventDoc, registration: regRow });
  assert.equal(dupConfirm.status, 'duplicate_prevented');
  assert.equal(sentLog.length, 1);

  // 3. Duplicate registration rejected with 409 and sends zero emails
  const dupRegRes = await guest.api(`/api/register/${eventDoc.slug}`, 'POST', {
    answers: { fullName: 'Alice Guest', email: `alice-${runId}@example.com` },
  });
  assert.equal(dupRegRes.status, 409);
  assert.equal(sentLog.length, 1);

  // 4. Registration succeeds even if email provider fails
  setEmailTransport(async () => ({ ok: false, retryable: true, error: 'Simulated outage' }));
  const bobRes = await guest.api(`/api/register/${eventDoc.slug}`, 'POST', {
    answers: { fullName: 'Bob Resilient', email: `bob-${runId}@example.com` },
  });
  assert.equal(bobRes.status, 201);
  const bobData = await bobRes.json();
  assert.equal(bobRes.headers.get('X-Confirmation-Email-Status'), 'failed');
  assert.ok(await Registration.exists({ registrationId: bobData.registrationId }));
});

test('campaign creation, cancelled exclusion, provider failure handling, and retry-failed', async () => {
  // Add a 3rd participant and cancel them so we verify cancelled participants are excluded
  const carolRes = await guest.api(`/api/register/${eventDoc.slug}`, 'POST', {
    answers: { fullName: 'Carol Cancelled', email: `carol-${runId}@example.com` },
  });
  assert.equal(carolRes.status, 201);
  const carolReg = await Registration.findOne({ email: `carol-${runId}@example.com`, eventId: eventDoc._id }).lean();
  await owner.api(`/api/events/${eventDoc._id}/registrations/${carolReg._id}`, 'PATCH', { status: 'cancelled' }, true);

  sentLog.length = 0;
  setEmailTransport(async (payload) => {
    sentLog.push(payload);
    if (payload.to[0].startsWith('bob-')) {
      return { ok: false, retryable: true, error: 'Temporary 429 rate limit' };
    }
    return { ok: true, messageId: `camp_msg_${sentLog.length}` };
  });

  const campRes = await owner.api(`/api/events/${eventDoc._id}/emails/campaigns`, 'POST', {
    name: 'Schedule Update',
    subject: 'Update for {{participantName}}',
    body: 'See you at {{eventVenue}}, {{participantName}}!',
    recipientFilter: { scope: 'all_active' },
  }, true);
  assert.equal(campRes.status, 201);
  const { campaign } = await campRes.json();
  assert.equal(campaign.totalRecipients, 2); // Alice + Bob only; Carol excluded

  const finished = await waitForCampaign(eventDoc._id, campaign._id);
  assert.equal(finished.campaign.status, 'completed_with_errors');
  assert.equal(finished.campaign.acceptedCount, 1);
  assert.equal(finished.campaign.failedCount, 1);
  assert.deepEqual(finished.deliveries.map(({ status }) => status).sort(), ['failed', 'provider_accepted']);
  const failedKey = sentLog.find(({ to }) => to[0].startsWith('bob-')).idempotencyKey;
  assert.ok(failedKey);
  // Each delivery had exactly 1 recipient (never shared To/CC)
  assert.ok(sentLog.every((m) => m.to.length === 1));

  // Retry failed: Bob should be retried and Alice MUST NOT be resent
  sentLog.length = 0;
  setEmailTransport(async (payload) => {
    sentLog.push(payload);
    return { ok: true, messageId: 'retry_ok_1' };
  });

  const retryRes = await owner.api(`/api/events/${eventDoc._id}/emails/campaigns/${campaign._id}/retry`, 'POST', undefined, true);
  assert.equal(retryRes.status, 200);
  assert.equal((await retryRes.json()).retriedCount, 1);

  const afterRetry = await waitForCampaign(eventDoc._id, campaign._id);
  assert.equal(afterRetry.campaign.status, 'completed');
  assert.equal(afterRetry.campaign.acceptedCount, 2);
  assert.equal(afterRetry.campaign.failedCount, 0);
  assert.equal(sentLog.length, 1);
  assert.equal(sentLog[0].to[0], `bob-${runId}@example.com`);
  assert.equal(sentLog[0].idempotencyKey, failedKey);
});

test('missing provider configuration is reported and the auto-confirm setting controls public signups', async () => {
  resetEmailTransport();
  const path = `/api/events/${eventDoc._id}/emails`;
  const overview = await (await owner.api(`${path}/overview`)).json();
  assert.equal(overview.provider.configured, false);
  const testEmail = await owner.api(`${path}/test`, 'POST', { subject: 'Test', body: 'Body' }, true);
  assert.equal(testEmail.status, 503);
  assert.equal((await testEmail.json()).code, 'PROVIDER_NOT_CONFIGURED');

  const withoutCsrf = await owner.api(`${path}/settings`, 'PATCH', { autoConfirmEmail: false });
  assert.equal(withoutCsrf.status, 403);
  const setting = await owner.api(`${path}/settings`, 'PATCH', { autoConfirmEmail: false }, true);
  assert.equal(setting.status, 200);
  assert.equal((await setting.json()).autoConfirmEmail, false);

  const email = `disabled-${runId}@example.com`;
  const registration = await guest.api(`/api/register/${eventDoc.slug}`, 'POST', {
    answers: { fullName: 'Disabled Confirmation', email },
  });
  assert.equal(registration.status, 201);
  assert.equal(registration.headers.get('X-Confirmation-Email-Status'), 'disabled');
  assert.equal(await EmailDelivery.countDocuments({ eventId: eventDoc._id, recipientEmail: email }), 0);
});

test('test email uses only the organizer address and rejects recipient overrides', async () => {
  sentLog.length = 0;
  setEmailTransport(async (payload) => {
    sentLog.push(payload);
    return { ok: true, messageId: 'test-accepted' };
  });
  const path = `/api/events/${eventDoc._id}/emails/test`;
  assert.equal((await owner.api(path, 'POST', { subject: 'Test', body: 'Body', to: 'other@example.com' }, true)).status, 400);
  const result = await owner.api(path, 'POST', { subject: 'Hi {{participantName}}', body: 'Body' }, true);
  assert.equal(result.status, 200);
  assert.match((await result.json()).message, /accepted by provider/);
  assert.equal(sentLog.length, 1);
  assert.deepEqual(sentLog[0].to, [`email-org-0-${runId}@eventflow.test`]);
});

test('stale processing records recover without resending and expired uncertain attempts stay out of retries', async () => {
  const campaign = await EmailCampaign.create({
    eventId: eventDoc._id, organizerId: ownerId,
    name: 'Interrupted campaign', subject: 'Test', body: 'Body', status: 'processing',
  });
  const row = await EmailDelivery.create({
    campaignId: campaign._id, eventId: eventDoc._id, recipientEmail: 'interrupted@example.com',
    status: 'processing', attemptCount: 1, processingStartedAt: new Date(Date.now() - 25 * 60 * 60 * 1000),
  });
  const calls = sentLog.length;
  await recoverInterruptedEmailJobs();
  const recovered = await EmailDelivery.findById(row._id).lean();
  assert.equal(recovered.status, 'failed');
  assert.equal(+recovered.uncertainSince, +row.processingStartedAt);
  assert.equal((await EmailCampaign.findById(campaign._id).lean()).failedCount, 1);
  const response = await owner.api(`/api/events/${eventDoc._id}/emails/campaigns/${campaign._id}/retry`, 'POST', undefined, true);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).retriedCount, 0);
  assert.equal(sentLog.length, calls);
});

test('recipient picker includes the full active roster and rejects a stale reviewed count', async () => {
  const event = await Event.findById(eventDoc._id);
  event.capacity = 200;
  await event.save();
  await Registration.insertMany(Array.from({ length: 101 }, (_, index) => ({
    eventId: event._id, fullName: 'Large Roster Fixture', email: `large-${index}@example.com`,
  })));
  const path = `/api/events/${event._id}/emails`;
  assert.equal((await other.api(`${path}/recipients`)).status, 404);
  const { recipients } = await (await owner.api(`${path}/recipients`)).json();
  assert.equal(recipients.filter(({ email }) => email.startsWith('large-')).length, 101);
  assert.ok(!recipients.some(({ email }) => email.startsWith('carol-')));
  const response = await owner.api(`${path}/campaigns`, 'POST', {
    name: 'Stale review', subject: 'Test', body: 'Body', expectedRecipientCount: 100,
    recipientFilter: { scope: 'filtered', q: '  Large Roster Fixture  ' },
  }, true);
  assert.equal(response.status, 409);
  assert.equal((await response.json()).code, 'RECIPIENTS_CHANGED');
  assert.equal(await EmailCampaign.countDocuments({ eventId: event._id, name: 'Stale review' }), 0);
});

test('Resend adapter requires a message ID and handles rate limits, timeouts, and redacted errors', async (t) => {
  resetEmailTransport();
  assert.equal(getEmailProviderStatus().provider, 'resend');
  const apiKey = 're_synthetic_test_only';
  process.env.RESEND_API_KEY = apiKey;
  process.env.EMAIL_FROM = 'EventFlow <sender@example.com>';
  const response = (status, data) => new Response(JSON.stringify(data), { status });
  const outcomes = [
    response(200, { id: 'provider-id' }),
    response(200, {}),
    response(429, { message: `Temporary rate limit for ${apiKey}` }),
    new DOMException('Timed out', 'TimeoutError'),
  ];
  const transport = t.mock.method(globalThis, 'fetch', async () => {
    const next = outcomes.shift();
    if (next instanceof Error) throw next;
    return next;
  });
  const payload = {
    to: 'participant@example.com', subject: 'Header\r\nValue',
    html: '<p>Body</p>', text: 'Body', idempotencyKey: 'stable-delivery-key',
  };
  try {
    assert.deepEqual(await sendEmail(payload), { ok: true, messageId: 'provider-id' });
    const [, request] = transport.mock.calls[0].arguments;
    assert.equal(request.headers['Idempotency-Key'], payload.idempotencyKey);
    assert.equal(JSON.parse(request.body).subject, 'Header Value');
    assert.equal((await sendEmail(payload)).code, 'PROVIDER_INVALID_RESPONSE');
    const limited = await sendEmail(payload);
    assert.equal(limited.code, 'PROVIDER_RATE_LIMITED');
    assert.equal(limited.retryable, true);
    assert.match(limited.error, /\[REDACTED_KEY\]/);
    assert.equal((await sendEmail(payload)).code, 'PROVIDER_TIMEOUT');
  } finally {
    process.env.RESEND_API_KEY = '';
    process.env.EMAIL_FROM = '';
  }
});

function mockGmail(t, sendMail) {
  resetEmailTransport();
  process.env.EMAIL_PROVIDER = 'gmail';
  process.env.GMAIL_USER = 'gmail-sender@example.com';
  process.env.GMAIL_APP_PASSWORD = 'test smtp password';
  process.env.EMAIL_FROM = 'EventFlow <different-sender@example.com>';
  process.env.EMAIL_REPLY_TO = 'reply@example.com';
  t.after(() => {
    for (const name of ['EMAIL_PROVIDER', 'GMAIL_USER', 'GMAIL_APP_PASSWORD', 'EMAIL_FROM', 'EMAIL_REPLY_TO']) {
      process.env[name] = '';
    }
  });
  const verify = t.mock.fn(async () => true);
  const send = t.mock.fn(sendMail);
  const createTransport = t.mock.method(nodemailer, 'createTransport', () => ({ verify, sendMail: send }));
  return { createTransport, verify, send };
}

test('Gmail selection exposes only public config, verifies SMTP and sends a single accepted message with a PDF', async (t) => {
  const transport = mockGmail(t, async (message) => ({ accepted: [message.to], messageId: '<gmail-test>' }));
  const payload = {
    to: 'recipient@example.com', subject: 'Hello\r\nParticipant', text: 'Hello Participant',
    html: '<p>Hello Participant</p>',
    attachments: [{ filename: 'certificate.pdf', content: Buffer.from('%PDF'), contentType: 'application/pdf' }],
  };
  process.env.GMAIL_APP_PASSWORD = '';
  const missing = getEmailProviderStatus();
  assert.equal(missing.provider, 'gmail');
  assert.equal(missing.configured, false);
  assert.match(missing.configurationError, /GMAIL_APP_PASSWORD/);
  assert.equal((await sendEmail(payload)).code, 'PROVIDER_NOT_CONFIGURED');
  assert.equal(transport.createTransport.mock.callCount(), 0);

  process.env.GMAIL_APP_PASSWORD = 'test smtp password';
  const configured = getEmailProviderStatus();
  assert.equal(configured.configured, true);
  assert.equal(configured.from, 'EventFlow <gmail-sender@example.com>');
  assert.match(configured.configurationWarning, /different address/);
  assert.ok(!JSON.stringify(configured).includes('test smtp password'));
  assert.deepEqual(await verifyGmailConnection(), { ok: true });
  assert.equal(transport.verify.mock.callCount(), 1);
  assert.equal(transport.send.mock.callCount(), 0);
  const [options] = transport.createTransport.mock.calls[0].arguments;
  assert.equal(options.host, 'smtp.gmail.com');
  assert.equal(options.port, 465);
  assert.equal(options.secure, true);
  assert.equal(options.tls.rejectUnauthorized, true);
  assert.equal(options.auth.user, 'gmail-sender@example.com');
  assert.equal(options.auth.pass, 'testsmtppassword');
  assert.ok(options.connectionTimeout > 0 && options.socketTimeout > 0);

  assert.deepEqual(await sendEmail(payload), { ok: true, messageId: '<gmail-test>' });
  const [message] = transport.send.mock.calls[0].arguments;
  assert.equal(message.to, 'recipient@example.com');
  assert.equal(message.from.address, 'gmail-sender@example.com');
  assert.equal(message.subject, 'Hello Participant');
  assert.equal(message.text, payload.text);
  assert.equal(message.html, payload.html);
  assert.equal(message.replyTo, 'reply@example.com');
  assert.deepEqual(message.attachments[0].content, Buffer.from('%PDF'));
});

test('Gmail selected campaign retries only definite failures and never resends accepted recipients', async (t) => {
  let rejectBob = true;
  const transport = mockGmail(t, async (message) => {
    if (rejectBob && message.to.startsWith('bob-')) {
      throw Object.assign(new Error('test smtp password in raw error'), { code: 'EAUTH', responseCode: 535 });
    }
    return { accepted: [message.to], messageId: '<accepted-campaign>' };
  });
  const recipients = await Registration.find({
    eventId: eventDoc._id, email: { $in: [`alice-${runId}@example.com`, `bob-${runId}@example.com`] },
  }).select('_id').lean();
  assert.equal(recipients.length, 2);
  const path = `/api/events/${eventDoc._id}/emails/campaigns`;
  const submitted = await owner.api(path, 'POST', {
    name: 'Gmail selection', subject: 'Hi {{participantName}}', body: 'Your event is {{eventName}}.',
    recipientFilter: { scope: 'selected', registrationIds: recipients.map(({ _id }) => String(_id)) },
  }, true);
  assert.equal(submitted.status, 201);
  const { campaign } = await submitted.json();
  const first = await waitForCampaign(eventDoc._id, campaign._id, 15_000);
  assert.equal(first.campaign.acceptedCount, 1);
  const bob = first.deliveries.find(({ recipientEmail }) => recipientEmail.startsWith('bob-'));
  assert.equal(bob.provider, 'gmail');
  assert.equal(bob.status, 'failed');
  assert.equal(bob.needsReview, false);
  assert.match(bob.lastError, /Gmail rejected authentication/);
  assert.ok(!bob.lastError.includes('test smtp password'));
  assert.equal(transport.send.mock.callCount(), 2);

  rejectBob = false;
  const response = await owner.api(`${path}/${campaign._id}/retry`, 'POST', undefined, true);
  assert.equal((await response.json()).retriedCount, 1);
  const completed = await waitForCampaign(eventDoc._id, campaign._id, 15_000);
  assert.deepEqual(completed.deliveries.map(({ status }) => status), ['provider_accepted', 'provider_accepted']);
  assert.equal(transport.send.mock.callCount(), 3);
  assert.match(transport.send.mock.calls[2].arguments[0].subject, /Bob Resilient/);
});

test('Gmail timeout preserves registration and holds unknown or interrupted sends across provider switches', async (t) => {
  const transport = mockGmail(t, async () => {
    throw Object.assign(new Error('simulated SMTP socket timeout'), { code: 'ETIMEDOUT', timeoutType: 'SOCKET_TIMEOUT' });
  });
  const path = `/api/events/${eventDoc._id}/emails`;
  const setting = await owner.api(`${path}/settings`, 'PATCH', { autoConfirmEmail: true }, true);
  assert.equal(setting.status, 200);
  const email = `gmail-timeout-${runId}@example.com`;
  const registration = await guest.api(`/api/register/${eventDoc.slug}`, 'POST', {
    answers: { fullName: 'Gmail Timeout', email },
  });
  assert.equal(registration.status, 201);
  assert.equal(registration.headers.get('X-Confirmation-Email-Status'), 'failed');
  assert.ok(await Registration.exists({ email, eventId: eventDoc._id }));
  const timedOut = await EmailDelivery.findOne({ eventId: eventDoc._id, recipientEmail: email }).lean();
  assert.equal(timedOut.provider, 'gmail');
  assert.ok(timedOut.uncertainSince);
  assert.match(timedOut.lastError, /timed out/);

  const interrupted = await EmailDelivery.create({
    campaignId: timedOut.campaignId, eventId: eventDoc._id, recipientEmail: 'interrupted-gmail@example.com',
    provider: 'gmail', status: 'processing', attemptCount: 1,
    processingStartedAt: new Date(Date.now() - 6 * 60 * 1000),
  });
  await recoverInterruptedEmailJobs();
  const campaignPath = `${path}/campaigns/${timedOut.campaignId}`;
  const { deliveries } = await (await owner.api(campaignPath)).json();
  assert.equal(deliveries.length, 2);
  assert.ok(deliveries.every(({ status, needsReview }) => status === 'failed' && needsReview));
  assert.equal(+(await EmailDelivery.findById(interrupted._id)).uncertainSince, +interrupted.processingStartedAt);
  for (const provider of ['gmail', 'resend']) {
    process.env.EMAIL_PROVIDER = provider;
    const retry = await owner.api(`${campaignPath}/retry`, 'POST', undefined, true);
    assert.equal((await retry.json()).retriedCount, 0);
  }
  assert.equal(transport.send.mock.callCount(), 1);
  assert.equal(await EmailDelivery.countDocuments({ campaignId: timedOut.campaignId, status: 'failed' }), 2);
});

test('Gmail throttling pauses further SMTP submissions', async (t) => {
  const transport = mockGmail(t, async () => {
    throw Object.assign(new Error('simulated SMTP rate limit'), { code: 'EMESSAGE', responseCode: 421 });
  });
  const payload = { to: 'recipient@example.com', subject: 'Test', text: 'Body' };
  const rejected = await sendEmail(payload);
  assert.equal(rejected.code, 'GMAIL_THROTTLED');
  assert.equal(rejected.retryable, true);
  assert.ok(!rejected.uncertain);
  assert.equal((await sendEmail(payload)).code, 'GMAIL_THROTTLED');
  assert.equal(transport.send.mock.callCount(), 1);
});

function mockMailjet(t, respond) {
  resetEmailTransport();
  const config = {
    EMAIL_PROVIDER: 'mailjet', MAILJET_API_KEY: 'mailjet-test-key', MAILJET_API_SECRET: 'mailjet-test-secret',
    EMAIL_FROM: 'EventFlow <sender@example.com>', EMAIL_REPLY_TO: 'Support <reply@example.com>',
  };
  const original = Object.fromEntries(Object.keys(config).map((key) => [key, process.env[key]]));
  Object.assign(process.env, config);
  t.after(() => {
    for (const [key, value] of Object.entries(original)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  const localFetch = globalThis.fetch;
  return t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url === 'https://api.mailjet.com/v3.1/send') return respond(options);
    if (typeof url === 'string' && url.startsWith(base + '/')) return localFetch(url, options);
    throw new Error('Unexpected outbound request in test');
  });
}

const jetResponse = (status, data) => new Response(JSON.stringify(data), { status });
const jetAccepted = (email) => jetResponse(200, {
  Messages: [{ Status: 'success', To: [{ Email: email, MessageUUID: 'mailjet-message-fixture' }] }],
});

test('Mailjet validates configuration and sends MIME attachments, text, HTML and reply-to over HTTPS', async (t) => {
  const transport = mockMailjet(t, () => jetAccepted('recipient@example.com'));
  const payload = {
    to: 'recipient@example.com', subject: 'Results', text: 'Plain results', html: '<p>HTML results</p>',
    attachments: [
      { filename: 'certificate.pdf', content: Buffer.from('%PDF'), contentType: 'application/pdf' },
      { filename: 'results.csv', content: 'cmFuaw==', contentType: 'text/csv' },
    ],
  };
  process.env.MAILJET_API_SECRET = '';
  assert.match(getEmailProviderStatus().configurationError, /MAILJET_API_SECRET/);
  assert.equal((await sendEmail(payload)).code, 'PROVIDER_NOT_CONFIGURED');
  assert.equal(transport.mock.callCount(), 0);
  process.env.MAILJET_API_SECRET = 'mailjet-test-secret';
  assert.equal((await sendEmail({ ...payload, attachments: [null] })).code, 'INVALID_ATTACHMENT');
  assert.equal(transport.mock.callCount(), 0);
  assert.deepEqual(JSON.parse(JSON.stringify(getEmailProviderStatus())), {
    provider: 'mailjet', configured: true, from: 'EventFlow <sender@example.com>',
  });
  assert.deepEqual(await sendEmail(payload), { ok: true, messageId: 'mailjet-message-fixture' });
  const [url, request] = transport.mock.calls[0].arguments;
  assert.equal(url, 'https://api.mailjet.com/v3.1/send');
  assert.equal(request.method, 'POST');
  assert.equal(request.redirect, 'error');
  assert.equal(request.headers.Authorization, 'Basic ' + Buffer.from('mailjet-test-key:mailjet-test-secret').toString('base64'));
  assert.ok(request.signal instanceof AbortSignal);
  assert.deepEqual(JSON.parse(request.body), { Messages: [{
    From: { Email: 'sender@example.com', Name: 'EventFlow' },
    To: [{ Email: 'recipient@example.com' }],
    Subject: 'Results', TextPart: 'Plain results', HTMLPart: '<p>HTML results</p>',
    ReplyTo: { Email: 'reply@example.com', Name: 'Support' },
    Attachments: [
      { Filename: 'certificate.pdf', ContentType: 'application/pdf', Base64Content: Buffer.from('%PDF').toString('base64') },
      { Filename: 'results.csv', ContentType: 'text/csv', Base64Content: 'cmFuaw==' },
    ],
    TrackClicks: 'disabled',
  }] });
});

test('Mailjet rejects HTTP and message errors and conservatively holds uncertain failures', async (t) => {
  const outcomes = [
    jetResponse(401, { ErrorMessage: 'mailjet-test-secret' }),
    jetResponse(200, { Messages: [{ Status: 'error', Errors: [{ StatusCode: 400, ErrorMessage: 'private body' }] }] }),
    jetResponse(200, { Messages: [{ Status: 'error', Errors: [{ StatusCode: 403, ErrorMessage: 'unverified sender' }] }] }),
    jetResponse(429, {}),
    jetResponse(200, { Messages: [{ Status: 'error', Errors: [{ StatusCode: 400, ErrorMessage: 'daily limit exceeded' }] }] }),
    jetResponse(500, {}),
    jetResponse(200, { Messages: [{ Status: 'success', To: [] }] }),
    jetAccepted('different@example.com'),
    new TypeError('network failure with mailjet-test-secret'),
    new DOMException('timeout with private body', 'TimeoutError'),
  ];
  const transport = mockMailjet(t, () => {
    const result = outcomes.shift();
    if (result instanceof Error) throw result;
    return result;
  });
  const payload = { to: 'recipient@example.com', subject: 'Test', text: 'private body' };
  const expectations = [
    ['MAILJET_AUTH_FAILED', false, false], ['MAILJET_REJECTED', false, false], ['MAILJET_FORBIDDEN', false, false],
    ['MAILJET_RATE_LIMITED', true, false], ['MAILJET_QUOTA', false, false], ['MAILJET_UNCERTAIN', false, true],
    ['MAILJET_UNCERTAIN', false, true], ['MAILJET_UNCERTAIN', false, true],
    ['MAILJET_NETWORK_ERROR', false, true], ['MAILJET_TIMEOUT', false, true],
  ];
  for (const [code, retryable, uncertain] of expectations) {
    const result = await sendEmail(payload);
    assert.deepEqual([result.ok, result.code, result.retryable, result.uncertain], [false, code, retryable, uncertain]);
    assert.doesNotMatch(result.error, /mailjet-test-secret|private body/);
  }
  assert.equal(transport.mock.callCount(), expectations.length);
});

test('Mailjet registration confirmation and restart recovery preserve acceptance and prevent duplicate sends', async (t) => {
  let accepted = false;
  const transport = mockMailjet(t, (request) => {
    if (!accepted) throw new DOMException('fixture timeout', 'TimeoutError');
    return jetAccepted(JSON.parse(request.body).Messages[0].To[0].Email);
  });
  const eventPath = '/api/events/' + eventDoc._id + '/emails';
  assert.equal((await owner.api(eventPath + '/settings', 'PATCH', { autoConfirmEmail: true }, true)).status, 200);
  const email = 'mailjet-fixture-' + runId + '@example.com';
  const registration = await guest.api('/api/register/' + eventDoc.slug, 'POST', {
    answers: { fullName: 'Mailjet Fixture', email },
  });
  assert.equal(registration.status, 201);
  assert.equal(registration.headers.get('X-Confirmation-Email-Status'), 'failed');
  const delivery = await EmailDelivery.findOne({ eventId: eventDoc._id, recipientEmail: email }).lean();
  assert.equal(delivery.provider, 'mailjet');
  assert.ok(delivery.uncertainSince);
  const stale = await EmailDelivery.create({
    campaignId: delivery.campaignId, eventId: eventDoc._id, recipientEmail: email,
    registrationId: delivery.registrationId, provider: 'mailjet', status: 'processing', attemptCount: 1,
    processingStartedAt: new Date(Date.now() - 6 * 60_000),
  });
  await EmailDelivery.create({
    campaignId: delivery.campaignId, eventId: eventDoc._id, recipientEmail: email,
    registrationId: delivery.registrationId, provider: 'mailjet', status: 'pending',
  });
  accepted = true;
  await recoverInterruptedEmailJobs();
  const outcome = await waitForCampaign(eventDoc._id, delivery.campaignId);
  assert.equal(outcome.campaign.acceptedCount, 1);
  const resumed = outcome.deliveries.find(({ status }) => status === 'provider_accepted');
  assert.equal(resumed.provider, 'mailjet');
  assert.equal((await EmailDelivery.findById(stale.id)).status, 'failed');
  assert.equal(outcome.deliveries.filter(({ needsReview }) => needsReview).length, 2);
  for (const provider of ['mailjet', 'resend']) {
    process.env.EMAIL_PROVIDER = provider;
    const response = await owner.api(eventPath + '/campaigns/' + delivery.campaignId + '/retry', 'POST', undefined, true);
    assert.equal((await response.json()).retriedCount, 0);
  }
  assert.equal(transport.mock.calls.filter(({ arguments: [url] }) => url === 'https://api.mailjet.com/v3.1/send').length, 2);
});
