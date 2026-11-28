import express from 'express';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import cookieParser from 'cookie-parser';
import { requireIsolatedDatabase } from './require-isolated.js';
import { connectDB, disconnectDB } from '../config/db.js';
import Organizer from '../models/Organizer.js';
import Event from '../models/Event.js';
import { hashPassword } from '../utils/password.js';
import { createSessionMiddleware } from '../config/session.js';
import { helmetMiddleware, corsMiddleware, errorHandler } from '../middleware/security.js';
import { handleCsrfError } from '../middleware/csrf.js';
import healthRouter from '../routes/health.js';
import authRouter from '../routes/auth.js';
import eventsRouter from '../routes/events.js';
import { mandatoryFields } from '../../shared/registrationForm.js';

requireIsolatedDatabase();

class CookieJar {
  constructor() {
    this.cookies = new Map();
  }

  saveCookies(res) {
    const setCookies = res.headers.getSetCookie
      ? res.headers.getSetCookie()
      : [res.headers.get('set-cookie')].filter(Boolean);
    for (const cookieStr of setCookies) {
      if (!cookieStr) continue;
      const [nameVal] = cookieStr.split(';');
      const firstEqual = nameVal.indexOf('=');
      if (firstEqual !== -1) {
        const name = nameVal.substring(0, firstEqual).trim();
        const val = nameVal.substring(firstEqual + 1).trim();
        if (cookieStr.includes('Expires=Thu, 01 Jan 1970') || cookieStr.includes('Max-Age=0')) {
          this.cookies.delete(name);
        } else {
          this.cookies.set(name, val);
        }
      }
    }
  }

  getCookieHeader() {
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }

  clear() {
    this.cookies.clear();
  }
}

async function runEventLifecycleTestSuite() {
  console.log('====================================================');
  console.log('  EventFlow Event Lifecycle & Quota Test Suite       ');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  const originalDbName = process.env.MONGODB_DB_NAME;
  process.env.MONGODB_DB_NAME = 'eventflow_automated_test';
  process.env.NODE_ENV = 'test';
  process.env.TEST_SKIP_RATE_LIMIT = 'true';

  let server = null;
  let sessionMiddleware = null;
  const TEST_PORT = 5097;
  const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

  const orgAEmail = `org.alpha.${Date.now()}@eventflow.test`;
  const orgBEmail = `org.beta.${Date.now()}@eventflow.test`;
  const testPassword = 'SecurePassword2026!';

  try {
    console.log('[Setup] Connecting to database...');
    await connectDB();

    if (mongoose.connection.name !== 'eventflow_automated_test') {
      throw new Error(`FAIL-CLOSED: Connected to unexpected database ${mongoose.connection.name}`);
    }
    await Event.init();

    const app = express();
    app.use(helmetMiddleware);
    app.use(corsMiddleware);
    app.use(express.json());
    app.use(cookieParser(process.env.SESSION_SECRET || 'test_secret_32_characters_minimum_len'));
    sessionMiddleware = createSessionMiddleware();
    app.use(sessionMiddleware);

    app.use('/api/health', healthRouter);
    app.use('/api/auth', authRouter);
    app.use('/api/events', eventsRouter);

    app.use(handleCsrfError);
    app.use(errorHandler);

    await new Promise((resolve) => {
      server = app.listen(TEST_PORT, '127.0.0.1', resolve);
    });
    console.log(`[Setup] Test server running on ${BASE_URL}\n`);

    // Helper client for a given CookieJar
    const createClient = (jar) => {
      const apiRequest = async (path, options = {}) => {
        const headers = { ...options.headers };
        const cookieHeader = jar.getCookieHeader();
        if (cookieHeader) headers['Cookie'] = cookieHeader;

        const res = await fetch(`${BASE_URL}${path}`, {
          ...options,
          headers,
        });
        jar.saveCookies(res);
        return res;
      };

      const fetchCsrfToken = async () => {
        const res = await apiRequest('/api/auth/csrf');
        const data = await res.json();
        return data.csrfToken;
      };

      return { apiRequest, fetchCsrfToken };
    };

    const jarA = new CookieJar();
    const clientA = createClient(jarA);

    const jarB = new CookieJar();
    const clientB = createClient(jarB);

    // Setup Organizer A
    const csrfA = await clientA.fetchCsrfToken();
    await clientA.apiRequest('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfA },
      body: JSON.stringify({
        name: 'Organizer Alpha',
        email: orgAEmail,
        password: testPassword,
        confirmPassword: testPassword,
        role: 'organizer',
      }),
    });
    // Log in Organizer A
    const loginCsrfA = await clientA.fetchCsrfToken();
    await clientA.apiRequest('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': loginCsrfA },
      body: JSON.stringify({
        email: orgAEmail,
        password: testPassword,
        role: 'organizer',
      }),
    });

    // Setup Organizer B
    const csrfB = await clientB.fetchCsrfToken();
    await clientB.apiRequest('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfB },
      body: JSON.stringify({
        name: 'Organizer Beta',
        email: orgBEmail,
        password: testPassword,
        confirmPassword: testPassword,
        role: 'organizer',
      }),
    });
    // Log in Organizer B
    const loginCsrfB = await clientB.fetchCsrfToken();
    await clientB.apiRequest('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': loginCsrfB },
      body: JSON.stringify({
        email: orgBEmail,
        password: testPassword,
        role: 'organizer',
      }),
    });

    let event1Id = null;
    const now = new Date();
    const startDate = new Date(now.getTime() + 7 * 24 * 3600 * 1000).toISOString();
    const endDate = new Date(now.getTime() + 9 * 24 * 3600 * 1000).toISOString();
    const deadline = new Date(now.getTime() + 6 * 24 * 3600 * 1000).toISOString();

    // ------------------------------------------------------------------------
    // Test 1: Organizer A creates Event 1 successfully (MongoDB persistence)
    // ------------------------------------------------------------------------
    try {
      const csrf = await clientA.fetchCsrfToken();
      const res = await clientA.apiRequest('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
        body: JSON.stringify({
          title: 'Alpha Hackathon 2026',
          type: 'Hackathon',
          description: 'A collegiate hackathon celebrating engineering and open source software.',
          locationType: 'in-person',
          venueOrLink: 'Campus Tech Hall, Block C',
          capacity: 150,
          startDate,
          endDate,
          registrationDeadline: deadline,
        }),
      });

      const data = await res.json();
      if (res.status === 201 && data.success && data.event && data.quota.used === 1) {
        event1Id = data.event._id;
        const dbDoc = await Event.findById(event1Id);
        if (dbDoc && dbDoc.title === 'Alpha Hackathon 2026') {
          console.log('✓ Test 1 Passed: Event created, quota incremented to 1, persisted in MongoDB');
          passed++;
        } else {
          console.error('✗ Test 1 Failed: Event document not found in MongoDB');
          failed++;
        }
      } else {
        console.error('✗ Test 1 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 1 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 2: Validation failure rejects invalid dates and does not leak quota
    // ------------------------------------------------------------------------
    try {
      const csrf = await clientA.fetchCsrfToken();
      // endDate <= startDate
      const res = await clientA.apiRequest('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
        body: JSON.stringify({
          title: 'Invalid Date Hackathon',
          type: 'Hackathon',
          description: 'Testing date range validation failure.',
          locationType: 'virtual',
          venueOrLink: 'https://meet.google.com/xyz',
          capacity: 50,
          startDate: endDate, // Start after end
          endDate: startDate,
          registrationDeadline: deadline,
        }),
      });

      const data = await res.json();
      const orgA = await Organizer.findOne({ email: orgAEmail });
      if (res.status === 400 && data.code === 'VALIDATION_ERROR' && orgA.eventCount === 1) {
        console.log('✓ Test 2 Passed: Validation failure rejected and quota not consumed (eventCount: 1)');
        passed++;
      } else {
        console.error('✗ Test 2 Failed:', res.status, data, 'eventCount:', orgA.eventCount);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 2 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 3: Organizer A creates Events 2, 3, 4, 5 (Quota reaches 5/5)
    // ------------------------------------------------------------------------
    try {
      let allCreated = true;
      for (let i = 2; i <= 5; i++) {
        const csrf = await clientA.fetchCsrfToken();
        const res = await clientA.apiRequest('/api/events', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
          body: JSON.stringify({
            title: `Alpha Event Number ${i}`,
            type: 'Coding Contest',
            description: `Automated testing event number ${i} for quota saturation.`,
            locationType: 'virtual',
            venueOrLink: 'https://eventflow.dev/meet',
            capacity: 100,
            startDate,
            endDate,
            registrationDeadline: deadline,
          }),
        });

        const data = await res.json();
        if (res.status !== 201 || !data.success || data.quota.used !== i) {
          allCreated = false;
          console.error(`✗ Test 3 Failed on event ${i}:`, res.status, data);
          break;
        }
      }

      if (allCreated) {
        console.log('✓ Test 3 Passed: Successfully created Events 2-5; quota reached exactly 5/5');
        passed++;
      } else {
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 3 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 4: Concurrency-safe quota enforcement: 6th creation returns HTTP 409
    // ------------------------------------------------------------------------
    try {
      const csrf = await clientA.fetchCsrfToken();
      const res = await clientA.apiRequest('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
        body: JSON.stringify({
          title: 'Illegal 6th Event Attempt',
          type: 'Workshop / Session',
          description: 'This event should be rejected due to strict quota limits.',
          locationType: 'in-person',
          venueOrLink: 'Auditorium 1',
          capacity: 200,
          startDate,
          endDate,
          registrationDeadline: deadline,
        }),
      });

      const data = await res.json();
      const orgA = await Organizer.findOne({ email: orgAEmail });
      if (res.status === 409 && data.code === 'EVENT_LIMIT_REACHED' && orgA.eventCount === 5) {
        console.log('✓ Test 4 Passed: 6th event attempt rejected with HTTP 409 EVENT_LIMIT_REACHED');
        passed++;
      } else {
        console.error('✗ Test 4 Failed:', res.status, data, 'eventCount:', orgA.eventCount);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 4 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 5: Ownership isolation: Organizer B cannot view or modify Event 1
    // ------------------------------------------------------------------------
    try {
      // 1. Organizer B GET /api/events returns 0 events
      const listRes = await clientB.apiRequest('/api/events');
      const listData = await listRes.json();
      const listClean = listRes.status === 200 && listData.events.length === 0;

      // 2. Organizer B attempts GET /api/events/:event1Id -> 403 Forbidden
      const getRes = await clientB.apiRequest(`/api/events/${event1Id}`);

      // 3. Organizer B attempts PATCH /api/events/:event1Id -> 403 Forbidden
      const csrfB = await clientB.fetchCsrfToken();
      const patchRes = await clientB.apiRequest(`/api/events/${event1Id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfB },
        body: JSON.stringify({ title: 'Hijacked Event Title' }),
      });

      // 4. Organizer B attempts DELETE /api/events/:event1Id -> 403 Forbidden
      const deleteRes = await clientB.apiRequest(`/api/events/${event1Id}`, {
        method: 'DELETE',
        headers: { 'x-csrf-token': csrfB },
      });

      if (
        listClean &&
        getRes.status === 403 &&
        patchRes.status === 403 &&
        deleteRes.status === 403
      ) {
        console.log('✓ Test 5 Passed: Ownership isolation verified (GET/PATCH/DELETE forbidden to non-owner)');
        passed++;
      } else {
        console.error('✗ Test 5 Failed:', {
          listStatus: listRes.status,
          getStatus: getRes.status,
          patchStatus: patchRes.status,
          deleteStatus: deleteRes.status,
        });
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 5 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 6: Organizer A updates Event 1 (form schema and event status)
    // ------------------------------------------------------------------------
    try {
      const csrf = await clientA.fetchCsrfToken();
      const res = await clientA.apiRequest(`/api/events/${event1Id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
        body: JSON.stringify({
          status: 'published',
          formSchema: [
            { id: 'fullName', label: 'Full Name', type: 'text', required: true, fixed: true },
            { id: 'email', label: 'Email Address', type: 'email', required: true, fixed: true },
            { id: 'githubProfile', label: 'GitHub Profile', type: 'text', required: false, fixed: false },
          ],
        }),
      });

      const data = await res.json();
      const updatedDoc = await Event.findById(event1Id);
      if (
        res.status === 200 &&
        data.success &&
        data.event.status === 'published' &&
        updatedDoc.formSchema.length === 3
      ) {
        console.log('✓ Test 6 Passed: Organizer A updated event status to published with custom form schema');
        passed++;
      } else {
        console.error('✗ Test 6 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 6 Error:', e.message);
      failed++;
    }

    const eventPath = `/api/events/${event1Id}`;
    const patchEvent = async (client, payload, includeCsrf = true) => {
      const headers = { 'Content-Type': 'application/json' };
      if (includeCsrf) headers['x-csrf-token'] = await client.fetchCsrfToken();
      return client.apiRequest(eventPath, {
        method: 'PATCH',
        headers,
        body: JSON.stringify(payload),
      });
    };
    const check = async (name, verify) => {
      try {
        await verify();
        console.log(`PASS: ${name}`);
        passed++;
      } catch (error) {
        console.error(`FAIL: ${name} - ${error.message}`);
        failed++;
      }
    };
    const customTypes = ['text', 'textarea', 'email', 'tel', 'number', 'date', 'select', 'radio', 'checkbox'];
    const formSchema = [
      ...mandatoryFields,
      ...customTypes.map((type, index) => ({
        id: `custom_${type}`,
        label: `Question ${index + 1}`,
        type,
        required: index % 2 === 0,
        ...(['select', 'radio'].includes(type) ? { options: ['First', 'Second'] } : {}),
      })),
    ];

    await check('Draft form retains all types, identifiers, options and order in MongoDB', async () => {
      const response = await patchEvent(clientA, { formSchema, formPublished: false });
      assert.equal(response.status, 200);
      const stored = await Event.findById(event1Id).lean();
      assert.equal(stored.formPublished, false);
      assert.equal(stored.status, 'published');
      assert.deepEqual(stored.formSchema.map(({ id, label, type, required }) => ({ id, label, type, required })),
        formSchema.map(({ id, label, type, required }) => ({ id, label, type, required })));
      assert.deepEqual(stored.formSchema.find(({ type }) => type === 'radio').options, ['First', 'Second']);
    });

    await check('Mandatory fields cannot be removed, made optional or changed', async () => {
      for (const invalid of [
        [mandatoryFields[0]],
        [mandatoryFields[0], { ...mandatoryFields[1], required: false }],
        [{ ...mandatoryFields[0], type: 'textarea' }, mandatoryFields[1]],
      ]) {
        const response = await patchEvent(clientA, { formSchema: invalid, formPublished: true });
        assert.equal(response.status, 400);
      }
    });

    await check('Invalid types, IDs and choice configurations are rejected', async () => {
      for (const field of [
        { id: 'broken', type: 'unknown' },
        { id: 'fullName', type: 'text' },
        { id: 'broken', type: 'select', options: [] },
        { id: 'broken', type: 'radio', options: ['One', ' one '] },
        { id: 'broken', type: 'text', options: ['Unexpected'] },
        { id: 'broken', type: 'select', options: [' '] },
      ]) {
        const response = await patchEvent(clientA, { formSchema: [...mandatoryFields, { label: 'Custom', ...field }] });
        assert.equal(response.status, 400);
      }
      assert.equal((await Event.findById(event1Id)).formSchema.length, formSchema.length);
    });

    await check('Publication persists, and saving edited fields without publishing returns the form to draft', async () => {
      const publish = await patchEvent(clientA, { formPublished: true });
      assert.equal(publish.status, 200);
      const reopened = await clientA.apiRequest(eventPath);
      assert.equal((await reopened.json()).event.formPublished, true);
      const revised = [...formSchema.slice(0, 2), ...formSchema.slice(2).reverse()];
      assert.equal((await patchEvent(clientA, { formSchema: revised })).status, 200);
      const saved = await Event.findById(event1Id).lean();
      assert.equal(saved.formPublished, false);
      assert.deepEqual(saved.formSchema.map(({ id }) => id), revised.map(({ id }) => id));
    });

    await check('Legacy forms remain readable and must pass validation before publication', async () => {
      const legacy = [{ id: 'old', label: 'Old dropdown', type: 'select', options: [] }];
      await Event.collection.updateOne({ _id: new mongoose.Types.ObjectId(event1Id) }, { $set: { formSchema: legacy }, $unset: { formPublished: '' } });
      try {
        assert.equal((await clientA.apiRequest(eventPath)).status, 200);
        assert.equal((await patchEvent(clientA, { formPublished: true })).status, 400);
        const legacyFile = { id: 'oldFile', label: 'Upload', type: 'file' };
        assert.equal((await patchEvent(clientA, { formSchema: [...mandatoryFields, legacyFile] })).status, 200);
        assert.equal((await patchEvent(clientA, { formPublished: true })).status, 400);
      } finally {
        assert.equal((await patchEvent(clientA, { formSchema, formPublished: true })).status, 200);
      }
    });

    await check('Unauthenticated and CSRF-less form modifications are rejected', async () => {
      const anonymous = createClient(new CookieJar());
      assert.equal((await patchEvent(anonymous, { formPublished: false }, false)).status, 401);
      assert.equal((await patchEvent(clientA, { formPublished: false }, false)).status, 403);
      assert.equal((await Event.findById(event1Id)).formPublished, true);
    });

    await check('Another organizer cannot save or unpublish a form', async () => {
      assert.equal((await patchEvent(clientB, { formSchema, formPublished: false })).status, 403);
      assert.equal((await Event.findById(event1Id)).formPublished, true);
    });

    await check('Partial date updates and invalid lifecycle transitions are rejected', async () => {
      const originalEvent = await Event.findById(event1Id);
      const settings = { title: 'Alpha event updated in workspace', capacity: 125 };
      assert.equal((await patchEvent(clientA, settings)).status, 200);
      const updatedEvent = await Event.findById(event1Id);
      assert.equal(updatedEvent.title, settings.title);
      assert.equal(updatedEvent.capacity, settings.capacity);
      assert.equal((await patchEvent(clientA, { endDate: originalEvent.startDate })).status, 400);
      assert.equal((await patchEvent(clientA, { registrationDeadline: null })).status, 400);
      assert.equal((await patchEvent(clientA, { capacity: true })).status, 400);
      assert.equal((await patchEvent(clientA, { status: 'draft' })).status, 200);
      assert.equal((await patchEvent(clientA, { status: 'completed' })).status, 409);
      assert.equal((await patchEvent(clientA, { status: 'published' })).status, 200);
      assert.equal((await patchEvent(clientA, { status: 'completed', formPublished: true })).status, 409);
      assert.equal((await patchEvent(clientA, { status: 'completed' })).status, 200);
      assert.equal((await patchEvent(clientA, { status: 'published' })).status, 409);
      assert.equal((await patchEvent(clientA, { formPublished: false })).status, 409);
      const eventList = await (await clientA.apiRequest('/api/events')).json();
      assert.equal(eventList.quota.used, 5);
      const draftPath = `/api/events/${eventList.events.find(({ status }) => status === 'draft')._id}`;
      const csrf = await clientA.fetchCsrfToken();
      const setDraftEventStatus = (status) => clientA.apiRequest(draftPath, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
        body: JSON.stringify({ status }),
      });
      assert.equal((await setDraftEventStatus('cancelled')).status, 200);
      assert.equal((await setDraftEventStatus('published')).status, 409);
    });

    // ------------------------------------------------------------------------
    // Test 7: Concurrent requests delete Event 1 and release exactly one quota slot
    // ------------------------------------------------------------------------
    try {
      const csrf = await clientA.fetchCsrfToken();
      const deletions = await Promise.all(Array.from({ length: 2 }, () =>
        clientA.apiRequest(`/api/events/${event1Id}`, {
          method: 'DELETE',
          headers: { 'x-csrf-token': csrf },
        })
      ));
      assert.deepEqual(deletions.map(({ status }) => status).sort(), [200, 404]);
      const res = deletions.find(({ status }) => status === 200);

      const data = await res.json();
      const deletedDoc = await Event.findById(event1Id);
      const orgA = await Organizer.findOne({ email: orgAEmail });

      if (
        res.status === 200 &&
        data.success &&
        !deletedDoc &&
        orgA.eventCount === 4 &&
        data.quota.used === 4
      ) {
        console.log('✓ Test 7 Passed: Event permanently deleted and 1 quota slot released (eventCount: 4)');
        passed++;
      } else {
        console.error('✗ Test 7 Failed:', res.status, data, 'eventCount:', orgA?.eventCount);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 7 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 8: Released slot re-usability (creates 5th event again)
    // ------------------------------------------------------------------------
    try {
      const csrf = await clientA.fetchCsrfToken();
      const res = await clientA.apiRequest('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
        body: JSON.stringify({
          title: 'Re-allocated Slot Event',
          type: 'Pitching Competition',
          description: 'Testing slot reuse after event deletion.',
          locationType: 'hybrid',
          venueOrLink: 'Innovation Hub Room 204',
          capacity: 80,
          startDate,
          endDate,
          registrationDeadline: deadline,
        }),
      });

      const data = await res.json();
      const orgA = await Organizer.findOne({ email: orgAEmail });

      if (res.status === 201 && data.success && orgA.eventCount === 5) {
        console.log('✓ Test 8 Passed: Released slot reused successfully; quota back to 5/5');
        passed++;
      } else {
        console.error('✗ Test 8 Failed:', res.status, data, 'eventCount:', orgA?.eventCount);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 8 Error:', e.message);
      failed++;
    }

    const organizerA = await Organizer.findOne({ email: orgAEmail }).lean();
    const organizerB = await Organizer.findOne({ email: orgBEmail }).lean();
    const expectedQuota = (used) => ({ used, max: 5, remaining: 5 - used });
    const getEvents = async (client) => {
      const response = await client.apiRequest('/api/events');
      assert.equal(response.status, 200);
      return response.json();
    };
    const postEvent = async (client, csrf, title) => client.apiRequest('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({
        title,
        type: 'Hackathon',
        description: 'Isolated quota regression event.',
        locationType: 'in-person',
        venueOrLink: 'Test Hall',
        capacity: 20,
        startDate,
        endDate,
        registrationDeadline: deadline,
      }),
    });
    const csrfBQuota = await clientB.fetchCsrfToken();

    await check('A missing counter at zero and an inflated counter at one both allow creation', async () => {
      await Organizer.collection.updateOne({ _id: organizerB._id }, { $unset: { eventCount: '' } });
      assert.deepEqual((await getEvents(clientB)).quota, expectedQuota(0));
      const first = await postEvent(clientB, csrfBQuota, 'Quota Legacy First Event');
      assert.equal(first.status, 201);
      assert.deepEqual((await first.json()).quota, expectedQuota(1));

      await Organizer.collection.updateOne({ _id: organizerB._id }, { $set: { eventCount: 5 } });
      assert.deepEqual((await getEvents(clientB)).quota, expectedQuota(1));
      const second = await postEvent(clientB, csrfBQuota, 'Quota Drift Second Event');
      assert.equal(second.status, 201);
      assert.deepEqual((await second.json()).quota, expectedQuota(2));
      assert.equal((await Organizer.findById(organizerB._id)).eventCount, 2);
    });

    await check('A stale low counter cannot hide a full quota or allow a sixth event', async () => {
      await Organizer.collection.updateOne({ _id: organizerA._id }, { $set: { eventCount: 0 } });
      const listed = await getEvents(clientA);
      assert.equal(listed.events.length, 5);
      assert.deepEqual(listed.quota, expectedQuota(5));
      const response = await postEvent(clientA, await clientA.fetchCsrfToken(), 'Quota Drift Rejected Event');
      assert.equal(response.status, 409);
      const body = await response.json();
      assert.equal(body.code, 'EVENT_LIMIT_REACHED');
      assert.deepEqual(body.quota, listed.quota);
      assert.equal(await Event.countDocuments({ organizerId: organizerA._id }), 5);
    });

    await check('A failed database insert rolls back the quota mutation', async () => {
      const before = await Organizer.findById(organizerB._id).lean();
      const existing = await Event.findOne({ organizerId: organizerB._id }).lean();
      const generateSlug = Event.generateSlug;
      Event.generateSlug = () => existing.slug;
      try {
        const response = await postEvent(clientB, csrfBQuota, 'Quota Forced Failed Event');
        assert.ok(response.status >= 400);
        assert.deepEqual((await getEvents(clientB)).quota, expectedQuota(2));
        const after = await Organizer.findById(organizerB._id).lean();
        assert.equal(after.eventQuotaVersion, before.eventQuotaVersion);
        assert.equal(after.eventCount, before.eventCount);
      } finally {
        Event.generateSlug = generateSlug;
      }
    });

    await check('Parallel creation from four events admits exactly one and reports live quota', async () => {
      for (const used of [3, 4]) {
        const response = await postEvent(clientB, csrfBQuota, `Quota Parallel Seed ${used}`);
        assert.equal(response.status, 201);
        assert.deepEqual((await response.json()).quota, expectedQuota(used));
      }
      await Organizer.collection.updateOne({ _id: organizerB._id }, { $set: { eventCount: null } });
      assert.deepEqual((await getEvents(clientB)).quota, expectedQuota(4));
      const parallel = await Promise.all(Array.from({ length: 6 }, (_, index) =>
        postEvent(clientB, csrfBQuota, `Quota Parallel Attempt ${index}`)
      ));
      assert.deepEqual(parallel.map(({ status }) => status).sort(), [201, 409, 409, 409, 409, 409]);
      for (const response of parallel) {
        assert.deepEqual((await response.json()).quota, expectedQuota(5));
      }
      const listed = await getEvents(clientB);
      assert.equal(listed.events.length, 5);
      assert.deepEqual(listed.quota, expectedQuota(5));
      assert.equal((await Organizer.findById(organizerB._id)).eventCount, 5);
    });

    await check('Deletion releases exactly one slot even when the counter is missing', async () => {
      const { events } = await getEvents(clientB);
      await Organizer.collection.updateOne({ _id: organizerB._id }, { $unset: { eventCount: '' } });
      const response = await clientB.apiRequest(`/api/events/${events[0]._id}`, {
        method: 'DELETE',
        headers: { 'x-csrf-token': csrfBQuota },
      });
      assert.equal(response.status, 200);
      assert.deepEqual((await response.json()).quota, expectedQuota(4));
      assert.deepEqual((await getEvents(clientB)).quota, expectedQuota(4));
      assert.equal((await Organizer.findById(organizerB._id)).eventCount, 4);
    });
  } catch (fatalError) {
    console.error('Fatal Test Runner Error:', fatalError);
    failed++;
  } finally {
    console.log('\n[Teardown] Cleaning test database and stopping server...');
    try {
      if (
        process.env.NODE_ENV === 'test' &&
        mongoose.connection.name === 'eventflow_automated_test'
      ) {
        const testOrganizers = await Organizer.find({
          email: { $in: [orgAEmail, orgBEmail] },
        }).select('_id').lean();
        const organizerIds = testOrganizers.map(({ _id }) => _id);
        await Event.deleteMany({
          organizerId: { $in: organizerIds },
        });
        await Organizer.deleteMany({ _id: { $in: organizerIds } });
      }
    } catch (cleanupErr) {
      console.error('[Teardown] Warning: Cleanup error:', cleanupErr.message);
    }

    if (server) {
      server.closeAllConnections?.();
      await new Promise((resolve) => server.close(resolve));
    }
    if (sessionMiddleware?.store && typeof sessionMiddleware.store.close === 'function') {
      await sessionMiddleware.store.close();
    }
    await disconnectDB();

    process.env.MONGODB_DB_NAME = originalDbName;
  }

  console.log('\n====================================================');
  console.log(`  Event Lifecycle Test Results: ${passed} Passed, ${failed} Failed`);
  console.log('====================================================\n');

  if (failed > 0) {
    process.exitCode = 1;
  }
}

runEventLifecycleTestSuite();
