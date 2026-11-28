import express from 'express';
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
import adminRouter from '../routes/admin.js';
import eventsRouter from '../routes/events.js';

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
}

async function runAdminVerificationSuite() {
  console.log('====================================================');
  console.log('  EventFlow Block 1: Admin & Backend Verification   ');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  const originalDbName = process.env.MONGODB_DB_NAME;
  process.env.MONGODB_DB_NAME = 'eventflow_automated_test';
  process.env.NODE_ENV = 'test';
  process.env.TEST_SKIP_RATE_LIMIT = 'true';

  let server = null;
  let sessionMiddleware = null;
  const TEST_PORT = 5095;
  const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

  const ts = Date.now();
  const adminEmail = `admin.verify.${ts}@eventflow.test`;
  const orgAEmail = `org.a.verify.${ts}@eventflow.test`;
  const orgBEmail = `org.b.verify.${ts}@eventflow.test`;
  const legacyOrgEmail = `org.legacy.verify.${ts}@eventflow.test`;
  const password = 'MasterSecurePassword2026!';

  try {
    console.log('[Setup] Connecting to isolated test database...');
    await connectDB();

    if (mongoose.connection.name !== 'eventflow_automated_test') {
      throw new Error(`FAIL-CLOSED: Connected to unexpected database ${mongoose.connection.name}`);
    }

    const app = express();
    app.use(helmetMiddleware);
    app.use(corsMiddleware);
    app.use(express.json());
    app.use(cookieParser(process.env.SESSION_SECRET || 'test_secret_32_characters_minimum_len'));
    sessionMiddleware = createSessionMiddleware();
    app.use(sessionMiddleware);

    app.use('/api/health', healthRouter);
    app.use('/api/auth', authRouter);
    app.use('/api/admin', adminRouter);
    app.use('/api/events', eventsRouter);

    app.use(handleCsrfError);
    app.use(errorHandler);

    await new Promise((resolve) => {
      server = app.listen(TEST_PORT, '127.0.0.1', resolve);
    });
    console.log(`[Setup] Test server running on ${BASE_URL}\n`);

    const createClient = () => {
      const jar = new CookieJar();
      const apiRequest = async (path, options = {}) => {
        const headers = { ...options.headers };
        const cookieHeader = jar.getCookieHeader();
        if (cookieHeader) headers['Cookie'] = cookieHeader;
        const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
        jar.saveCookies(res);
        return res;
      };
      const fetchCsrf = async () => {
        const res = await apiRequest('/api/auth/csrf');
        const data = await res.json();
        return data.csrfToken;
      };
      return { apiRequest, fetchCsrf };
    };

    const adminClient = createClient();
    const orgAClient = createClient();
    const orgBClient = createClient();
    const anonClient = createClient();

    // Provision Admin directly in test DB
    const adminHash = await hashPassword(password);
    await Organizer.create({
      name: 'Verification Admin',
      email: adminEmail,
      passwordHash: adminHash,
      role: 'admin',
      status: 'active',
    });

    // ------------------------------------------------------------------------
    // Test 1: Valid administrator authentication (login, /me, logout, re-login)
    // ------------------------------------------------------------------------
    try {
      let csrf = await adminClient.fetchCsrf();
      const loginRes = await adminClient.apiRequest('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
        body: JSON.stringify({ email: adminEmail, password, role: 'admin' }),
      });
      const loginData = await loginRes.json();

      const meRes = await adminClient.apiRequest('/api/auth/me');
      const meData = await meRes.json();

      csrf = await adminClient.fetchCsrf();
      const logoutRes = await adminClient.apiRequest('/api/auth/logout', {
        method: 'POST',
        headers: { 'x-csrf-token': csrf },
      });
      const postLogoutMe = await adminClient.apiRequest('/api/auth/me');

      // Re-login admin for subsequent tests
      csrf = await adminClient.fetchCsrf();
      const reLoginRes = await adminClient.apiRequest('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
        body: JSON.stringify({ email: adminEmail, password, role: 'admin' }),
      });

      if (
        loginRes.status === 200 &&
        loginData.user?.role === 'admin' &&
        meRes.status === 200 &&
        meData.user?.role === 'admin' &&
        logoutRes.status === 200 &&
        postLogoutMe.status === 401 &&
        reLoginRes.status === 200
      ) {
        console.log('✓ Test 1 Passed: Valid administrator authentication, /me, and logout verified');
        passed++;
      } else {
        console.error('✗ Test 1 Failed:', {
          login: loginRes.status,
          me: meRes.status,
          logout: logoutRes.status,
          postLogout: postLogoutMe.status,
        });
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 1 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 2: Public administrator signup rejection
    // ------------------------------------------------------------------------
    try {
      const csrf = await anonClient.fetchCsrf();
      const res = await anonClient.apiRequest('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
        body: JSON.stringify({
          name: 'Rogue Admin',
          email: `rogue.admin.${ts}@eventflow.test`,
          password,
          confirmPassword: password,
          role: 'admin',
        }),
      });
      const data = await res.json();
      if (res.status === 403 && data.code === 'ADMIN_REGISTRATION_FORBIDDEN') {
        console.log('✓ Test 2 Passed: Public administrator signup rejected with HTTP 403');
        passed++;
      } else {
        console.error('✗ Test 2 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 2 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 3: Unauthenticated administrator API rejection
    // ------------------------------------------------------------------------
    try {
      const [ovRes, orgRes, evRes] = await Promise.all([
        anonClient.apiRequest('/api/admin/overview'),
        anonClient.apiRequest('/api/admin/organizers'),
        anonClient.apiRequest('/api/admin/events'),
      ]);
      if (ovRes.status === 401 && orgRes.status === 401 && evRes.status === 401) {
        console.log('✓ Test 3 Passed: Unauthenticated administrator API requests rejected with HTTP 401');
        passed++;
      } else {
        console.error('✗ Test 3 Failed:', ovRes.status, orgRes.status, evRes.status);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 3 Error:', e.message);
      failed++;
    }

    // Setup Organizer A & Organizer B
    let orgAId = null;
    for (const [client, email, name] of [
      [orgAClient, orgAEmail, 'Organizer Alpha'],
      [orgBClient, orgBEmail, 'Organizer Beta'],
    ]) {
      let csrf = await client.fetchCsrf();
      const signupRes = await client.apiRequest('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
        body: JSON.stringify({
          name,
          email,
          password,
          confirmPassword: password,
          role: 'organizer',
        }),
      });
      const signupData = await signupRes.json();
      if (email === orgAEmail) orgAId = signupData.user.id;

      csrf = await client.fetchCsrf();
      await client.apiRequest('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
        body: JSON.stringify({ email, password, role: 'organizer' }),
      });
    }

    // ------------------------------------------------------------------------
    // Test 4: Organizer access to administrator API rejection
    // ------------------------------------------------------------------------
    try {
      const [ovRes, orgRes, evRes] = await Promise.all([
        orgAClient.apiRequest('/api/admin/overview'),
        orgAClient.apiRequest('/api/admin/organizers'),
        orgAClient.apiRequest('/api/admin/events'),
      ]);
      if (ovRes.status === 403 && orgRes.status === 403 && evRes.status === 403) {
        console.log('✓ Test 4 Passed: Organizer access to administrator APIs rejected with HTTP 403');
        passed++;
      } else {
        console.error('✗ Test 4 Failed:', ovRes.status, orgRes.status, evRes.status);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 4 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 9 & Test 10 (part 1): Event creation, lifecycle transitions, limits
    // ------------------------------------------------------------------------
    const now = new Date();
    const startDate = new Date(now.getTime() + 7 * 24 * 3600 * 1000).toISOString();
    const endDate = new Date(now.getTime() + 9 * 24 * 3600 * 1000).toISOString();
    const deadline = new Date(now.getTime() + 6 * 24 * 3600 * 1000).toISOString();

    let orgAEventIds = [];
    try {
      for (let i = 1; i <= 5; i++) {
        const csrf = await orgAClient.fetchCsrf();
        const res = await orgAClient.apiRequest('/api/events', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
          body: JSON.stringify({
            title: `Verify Event ${i}`,
            type: i % 2 === 0 ? 'Coding Contest' : 'Hackathon',
            description: `Verification event number ${i} for lifecycle and quota testing.`,
            locationType: 'in-person',
            venueOrLink: 'Main Auditorium',
            capacity: 100,
            startDate,
            endDate,
            registrationDeadline: deadline,
          }),
        });
        const data = await res.json();
        if (res.status === 201 && data.event?._id) {
          orgAEventIds.push(data.event._id);
        }
      }

      // 6th creation must be rejected with HTTP 409 EVENT_LIMIT_REACHED
      let csrf = await orgAClient.fetchCsrf();
      const sixthRes = await orgAClient.apiRequest('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
        body: JSON.stringify({
          title: 'Over Quota Event 6',
          type: 'Hackathon',
          description: 'Must be blocked by strict 5-event organizer quota.',
          locationType: 'virtual',
          venueOrLink: 'https://eventflow.dev/meet',
          capacity: 50,
          startDate,
          endDate,
          registrationDeadline: deadline,
        }),
      });
      const sixthData = await sixthRes.json();

      const setStatus = async (eventId, status) => {
        const token = await orgAClient.fetchCsrf();
        return orgAClient.apiRequest(`/api/events/${eventId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', 'x-csrf-token': token },
          body: JSON.stringify({ status }),
        });
      };
      const pubRes = await setStatus(orgAEventIds[0], 'published');
      const secondPubRes = await setStatus(orgAEventIds[1], 'published');
      const compRes = await setStatus(orgAEventIds[1], 'completed');

      if (
        orgAEventIds.length === 5 &&
        sixthRes.status === 409 &&
        sixthData.code === 'EVENT_LIMIT_REACHED' &&
        pubRes.status === 200 &&
        secondPubRes.status === 200 &&
        compRes.status === 200
      ) {
        console.log('✓ Test 9 & 10 Passed: Event lifecycle transitions and 5-event quota limit verified');
        passed += 2;
      } else {
        console.error('✗ Test 9 & 10 Failed:', {
          created: orgAEventIds.length,
          sixthStatus: sixthRes.status,
          pubStatus: pubRes.status,
          secondPubStatus: secondPubRes.status,
          compStatus: compRes.status,
        });
        failed += 2;
      }
    } catch (e) {
      console.error('✗ Test 9 & 10 Error:', e.message);
      failed += 2;
    }

    // ------------------------------------------------------------------------
    // Test 8: Cross-organizer event access rejection
    // ------------------------------------------------------------------------
    try {
      const targetId = orgAEventIds[0];
      const getRes = await orgBClient.apiRequest(`/api/events/${targetId}`);
      const csrfB = await orgBClient.fetchCsrf();
      const patchRes = await orgBClient.apiRequest(`/api/events/${targetId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfB },
        body: JSON.stringify({ title: 'Unauthorized Modification' }),
      });
      const delRes = await orgBClient.apiRequest(`/api/events/${targetId}`, {
        method: 'DELETE',
        headers: { 'x-csrf-token': csrfB },
      });

      if (getRes.status === 403 && patchRes.status === 403 && delRes.status === 403) {
        console.log('✓ Test 8 Passed: Cross-organizer GET/PATCH/DELETE rejected with HTTP 403');
        passed++;
      } else {
        console.error('✗ Test 8 Failed:', getRes.status, patchRes.status, delRes.status);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 8 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 5: Administrator dashboard statistics reflect real MongoDB data
    // ------------------------------------------------------------------------
    try {
      const ovRes = await adminClient.apiRequest('/api/admin/overview');
      const ovData = await ovRes.json();
      const evMonitorRes = await adminClient.apiRequest('/api/admin/events?status=published');
      const evMonitorData = await evMonitorRes.json();

      const m = ovData.metrics;
      if (
        ovRes.status === 200 &&
        m.totalOrganizers >= 2 &&
        m.totalEvents >= 5 &&
        m.activeEvents >= 1 &&
        m.completedEvents >= 1 &&
        m.eventQuotaLimit === 5 &&
        Array.isArray(ovData.recentEvents) &&
        evMonitorRes.status === 200 &&
        evMonitorData.events.every((ev) => ev.status === 'published')
      ) {
        console.log('✓ Test 5 Passed: Admin dashboard overview & event monitoring match real MongoDB counts');
        passed++;
      } else {
        console.error('✗ Test 5 Failed:', ovRes.status, m);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 5 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 6 & Test 7: Organizer management + Suspended organizer access rejection
    // ------------------------------------------------------------------------
    try {
      await Organizer.collection.updateOne(
        { email: orgAEmail },
        { $unset: { eventCount: '' } }
      );

      // Search & list organizers
      const listRes = await adminClient.apiRequest(`/api/admin/organizers?search=${encodeURIComponent(orgAEmail)}`);
      const listData = await listRes.json();
      const foundOrg = listData.organizers?.[0];
      const noPasswordLeaked = foundOrg && !('passwordHash' in foundOrg);

      // Detail endpoint
      const detailRes = await adminClient.apiRequest(`/api/admin/organizers/${orgAId}`);
      const detailData = await detailRes.json();

      // Create a second authenticated session for Organizer A BEFORE suspension
      // and do NOT use it while suspended, then verify it stays invalidated after reactivation
      const staleOrgAClient = createClient();
      const staleLoginCsrf = await staleOrgAClient.fetchCsrf();
      await staleOrgAClient.apiRequest('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': staleLoginCsrf },
        body: JSON.stringify({ email: orgAEmail, password, role: 'organizer' }),
      });

      // Suspend Organizer A
      let adminCsrf = await adminClient.fetchCsrf();
      const suspendRes = await adminClient.apiRequest(`/api/admin/organizers/${orgAId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': adminCsrf },
        body: JSON.stringify({ status: 'suspended', reason: 'Policy verification test' }),
      });

      // Existing session of Organizer A must be immediately rejected!
      const suspendedMeRes = await orgAClient.apiRequest('/api/auth/me');
      const suspendedEventsRes = await orgAClient.apiRequest('/api/events');

      // Suspended Organizer A login must also be rejected with HTTP 403
      const freshOrgClient = createClient();
      const orgCsrf = await freshOrgClient.fetchCsrf();
      const suspendedLoginRes = await freshOrgClient.apiRequest('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': orgCsrf },
        body: JSON.stringify({ email: orgAEmail, password, role: 'organizer' }),
      });

      // Reactivate Organizer A
      adminCsrf = await adminClient.fetchCsrf();
      const activateRes = await adminClient.apiRequest(`/api/admin/organizers/${orgAId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': adminCsrf },
        body: JSON.stringify({ status: 'active' }),
      });

      // Stale session issued BEFORE suspension must NOT regain access after reactivation!
      const stalePostReactivateRes = await staleOrgAClient.apiRequest('/api/auth/me');

      // Reactivated Organizer A can log in again with a fresh session
      const reactivatedCsrf = await freshOrgClient.fetchCsrf();
      const reactivatedLoginRes = await freshOrgClient.apiRequest('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': reactivatedCsrf },
        body: JSON.stringify({ email: orgAEmail, password, role: 'organizer' }),
      });

      if (
        listRes.status === 200 &&
        noPasswordLeaked &&
        foundOrg.eventCount === 5 &&
        detailRes.status === 200 &&
        detailData.organizer.eventCount === 5 &&
        detailData.events.length === 5 &&
        suspendRes.status === 200 &&
        [401, 403].includes(suspendedMeRes.status) &&
        [401, 403].includes(suspendedEventsRes.status) &&
        suspendedLoginRes.status === 403 &&
        activateRes.status === 200 &&
        stalePostReactivateRes.status === 401 &&
        reactivatedLoginRes.status === 200
      ) {
        console.log('✓ Test 6 Passed: Organizer listing, search, detail view, and suspend/activate verified');
        console.log('✓ Test 7 Passed: Suspended organizer blocked on existing sessions, login, and stale pre-suspension sessions after reactivation');
        passed += 2;
      } else {
        console.error('✗ Test 6/7 Failed:', {
          listStatus: listRes.status,
          noPasswordLeaked,
          detailStatus: detailRes.status,
          suspendStatus: suspendRes.status,
          suspendedMe: suspendedMeRes.status,
          suspendedEvents: suspendedEventsRes.status,
          suspendedLogin: suspendedLoginRes.status,
          activateStatus: activateRes.status,
          stalePostReactivate: stalePostReactivateRes.status,
          reactivatedLogin: reactivatedLoginRes.status,
        });
        failed += 2;
      }
    } catch (e) {
      console.error('✗ Test 6/7 Error:', e.message);
      failed += 2;
    }

    // ------------------------------------------------------------------------
    // Test 11: Legacy organizer without explicit `status` field treated as active
    // ------------------------------------------------------------------------
    try {
      const legacyHash = await hashPassword(password);
      await Organizer.collection.insertOne({
        name: 'Legacy Organizer NoStatus',
        email: legacyOrgEmail,
        passwordHash: legacyHash,
        role: 'organizer',
        eventCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const [ovRes, activeListRes] = await Promise.all([
        adminClient.apiRequest('/api/admin/overview'),
        adminClient.apiRequest(`/api/admin/organizers?status=active&search=${encodeURIComponent(legacyOrgEmail)}`),
      ]);
      const ovData = await ovRes.json();
      const activeListData = await activeListRes.json();

      const legacyEntry = activeListData.organizers?.find((o) => o.email === legacyOrgEmail);
      if (
        ovRes.status === 200 &&
        ovData.metrics.activeOrganizers >= 3 &&
        activeListRes.status === 200 &&
        legacyEntry &&
        legacyEntry.status === 'active'
      ) {
        console.log('✓ Test 11 Passed: Organizer without explicit status field treated as active in stats & filters');
        passed++;
      } else {
        console.error('✗ Test 11 Failed:', { ovMetrics: ovData.metrics, legacyEntry });
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 11 Error:', e.message);
      failed++;
    }
  } catch (fatalError) {
    console.error('Fatal Test Runner Error:', fatalError);
    failed++;
  } finally {
    console.log('\n[Teardown] Cleaning isolated test database and stopping server...');
    try {
      if (
        process.env.NODE_ENV === 'test' &&
        mongoose.connection.name === 'eventflow_automated_test'
      ) {
        await Organizer.deleteMany({
          email: { $in: [adminEmail, orgAEmail, orgBEmail, legacyOrgEmail] },
        });
        await Event.deleteMany({
          title: { $regex: /^Verify Event /, $options: 'i' },
        });
      }
    } catch (cleanupErr) {
      console.error('[Teardown] Cleanup warning:', cleanupErr.message);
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
  console.log(`  Admin Verification Results: ${passed} Passed, ${failed} Failed`);
  console.log('====================================================\n');

  if (failed > 0) {
    process.exitCode = 1;
  }
}

runAdminVerificationSuite();
