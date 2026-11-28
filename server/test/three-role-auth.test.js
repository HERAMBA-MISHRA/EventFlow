import express from 'express';
import mongoose from 'mongoose';
import cookieParser from 'cookie-parser';
import { requireIsolatedDatabase } from './require-isolated.js';
import { connectDB, disconnectDB } from '../config/db.js';
import Organizer from '../models/Organizer.js';
import { hashPassword } from '../utils/password.js';
import { createSessionMiddleware } from '../config/session.js';
import { helmetMiddleware, corsMiddleware, errorHandler } from '../middleware/security.js';
import { handleCsrfError } from '../middleware/csrf.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import healthRouter from '../routes/health.js';
import authRouter from '../routes/auth.js';

requireIsolatedDatabase();

class CookieJar {
  constructor() {
    this.cookies = new Map();
  }

  saveCookies(res) {
    const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [res.headers.get('set-cookie')].filter(Boolean);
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

async function runThreeRoleTestSuite() {
  console.log('====================================================');
  console.log('  EventFlow Three-Role Authentication Test Suite     ');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  const originalDbName = process.env.MONGODB_DB_NAME;
  process.env.MONGODB_DB_NAME = 'eventflow_automated_test';
  process.env.NODE_ENV = 'test';

  let server;
  const TEST_PORT = 5098;
  const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

  try {
    console.log('[Setup] Connecting to database...');
    await connectDB();

    // Clean test collection
    await Organizer.deleteMany({});
    try {
      await mongoose.connection.collection('sessions').deleteMany({});
    } catch {}

    // Seed an admin account (simulating CLI provisioning)
    const adminHash = await hashPassword('MasterAdmin2026!');
    await Organizer.create({
      name: 'System Root Admin',
      email: 'root.admin@eventflow.dev',
      passwordHash: adminHash,
      role: 'admin',
    });

    // Build test application with role-protected route endpoints
    const app = express();
    app.use(helmetMiddleware);
    app.use(corsMiddleware);
    app.use(express.json({ limit: '10kb' }));
    app.use(express.urlencoded({ extended: false, limit: '10kb' }));
    app.use(cookieParser(process.env.SESSION_SECRET || 'test_secret_cookie_32_characters_minimum'));
    app.use(createSessionMiddleware());
    app.use('/api/health', healthRouter);
    app.use('/api/auth', authRouter);

    // Test endpoints for role verification
    app.get('/api/test/admin-only', requireAuth, requireRole('admin'), (req, res) => {
      res.json({ success: true, message: 'Welcome Admin', role: req.user.role });
    });
    app.get('/api/test/organizer-only', requireAuth, requireRole('organizer'), (req, res) => {
      res.json({ success: true, message: 'Welcome Organizer', role: req.user.role });
    });
    app.get('/api/test/participant-only', requireAuth, requireRole('participant'), (req, res) => {
      res.json({ success: true, message: 'Welcome Participant', role: req.user.role });
    });

    app.use(handleCsrfError);
    app.use(errorHandler);

    await new Promise((resolve) => {
      server = app.listen(TEST_PORT, '127.0.0.1', resolve);
    });
    console.log(`[Setup] Test server running on ${BASE_URL}\n`);

    const jar = new CookieJar();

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

    // ------------------------------------------------------------------------
    // Test 1: Public participant registration succeeds
    // ------------------------------------------------------------------------
    try {
      const csrf = await fetchCsrfToken();
      const res = await apiRequest('/api/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
        body: JSON.stringify({
          name: 'Jane Participant',
          email: 'jane.participant@university.edu',
          password: 'ParticipantPass2026!',
          confirmPassword: 'ParticipantPass2026!',
          role: 'participant',
        }),
      });

      const data = await res.json();
      if (res.status === 201 && data.success && data.user.role === 'participant') {
        console.log('✓ Test 1 Passed: Participant registration assigns role: "participant"');
        passed++;
      } else {
        console.error('✗ Test 1 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 1 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 2: Public registration attempting role: 'admin' is rejected (HTTP 403)
    // ------------------------------------------------------------------------
    try {
      const csrf = await fetchCsrfToken();
      const res = await apiRequest('/api/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
        body: JSON.stringify({
          name: 'Hacker Attempt',
          email: 'hacker@malicious.org',
          password: 'MaliciousPass2026!',
          confirmPassword: 'MaliciousPass2026!',
          role: 'admin',
        }),
      });

      const data = await res.json();
      if (res.status === 403 && data.code === 'ADMIN_REGISTRATION_FORBIDDEN') {
        console.log('✓ Test 2 Passed: Public signup attempting role: "admin" rejected with HTTP 403');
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
    // Test 3: Public organizer registration succeeds
    // ------------------------------------------------------------------------
    try {
      const csrf = await fetchCsrfToken();
      const res = await apiRequest('/api/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
        body: JSON.stringify({
          name: 'Mark Convener',
          email: 'mark.convener@university.edu',
          password: 'OrganizerPass2026!',
          confirmPassword: 'OrganizerPass2026!',
          role: 'organizer',
        }),
      });

      const data = await res.json();
      if (res.status === 201 && data.success && data.user.role === 'organizer') {
        console.log('✓ Test 3 Passed: Organizer registration assigns role: "organizer"');
        passed++;
      } else {
        console.error('✗ Test 3 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 3 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 4: Cross-role email uniqueness (duplicate email across different roles)
    // ------------------------------------------------------------------------
    try {
      const csrf = await fetchCsrfToken();
      const res = await apiRequest('/api/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
        body: JSON.stringify({
          name: 'Duplicate Mark',
          email: 'MARK.CONVENER@university.edu', // Uppercase variation of existing organizer
          password: 'DifferentPass2026!',
          confirmPassword: 'DifferentPass2026!',
          role: 'participant',
        }),
      });

      const data = await res.json();
      if (res.status === 409 && data.code === 'DUPLICATE_ACCOUNT') {
        console.log('✓ Test 4 Passed: Duplicate email across different roles rejected with HTTP 409');
        passed++;
      } else {
        console.error('✗ Test 4 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 4 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 5: Organizer cannot sign in via participant portal (Role Mismatch HTTP 401)
    // ------------------------------------------------------------------------
    try {
      jar.clear();
      const csrf = await fetchCsrfToken();
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
        body: JSON.stringify({
          email: 'mark.convener@university.edu',
          password: 'OrganizerPass2026!',
          role: 'participant', // Incorrect portal
        }),
      });

      const data = await res.json();
      if (res.status === 401 && data.code === 'ROLE_MISMATCH' && data.actualRole === 'organizer') {
        console.log('✓ Test 5 Passed: Organizer cannot sign in through participant portal (ROLE_MISMATCH)');
        passed++;
      } else {
        console.error('✗ Test 5 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 5 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 6: Participant cannot sign in via organizer portal (Role Mismatch HTTP 401)
    // ------------------------------------------------------------------------
    try {
      jar.clear();
      const csrf = await fetchCsrfToken();
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
        body: JSON.stringify({
          email: 'jane.participant@university.edu',
          password: 'ParticipantPass2026!',
          role: 'organizer', // Incorrect portal
        }),
      });

      const data = await res.json();
      if (res.status === 401 && data.code === 'ROLE_MISMATCH' && data.actualRole === 'participant') {
        console.log('✓ Test 6 Passed: Participant cannot sign in through organizer portal (ROLE_MISMATCH)');
        passed++;
      } else {
        console.error('✗ Test 6 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 6 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 7: Non-admin cannot sign in via admin portal
    // ------------------------------------------------------------------------
    try {
      jar.clear();
      const csrf = await fetchCsrfToken();
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
        body: JSON.stringify({
          email: 'mark.convener@university.edu',
          password: 'OrganizerPass2026!',
          role: 'admin', // Attempt admin portal
        }),
      });

      const data = await res.json();
      if (res.status === 401 && data.code === 'ROLE_MISMATCH') {
        console.log('✓ Test 7 Passed: Organizer blocked from admin portal with HTTP 401');
        passed++;
      } else {
        console.error('✗ Test 7 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 7 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 8: Admin account signs in successfully through admin portal
    // ------------------------------------------------------------------------
    try {
      jar.clear();
      const csrf = await fetchCsrfToken();
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
        body: JSON.stringify({
          email: 'root.admin@eventflow.dev',
          password: 'MasterAdmin2026!',
          role: 'admin',
        }),
      });

      const data = await res.json();
      if (res.status === 200 && data.success && data.user.role === 'admin') {
        console.log('✓ Test 8 Passed: Admin logs in through admin portal with HTTP 200');
        passed++;
      } else {
        console.error('✗ Test 8 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 8 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 9: Admin session can access /api/test/admin-only
    // ------------------------------------------------------------------------
    try {
      const res = await apiRequest('/api/test/admin-only');
      const data = await res.json();
      if (res.status === 200 && data.success && data.role === 'admin') {
        console.log('✓ Test 9 Passed: Admin session authorized on requireRole("admin") endpoint');
        passed++;
      } else {
        console.error('✗ Test 9 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 9 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 10: Participant session rejected on /api/test/admin-only (HTTP 403)
    // ------------------------------------------------------------------------
    try {
      jar.clear();
      const csrf = await fetchCsrfToken();
      await apiRequest('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
        body: JSON.stringify({
          email: 'jane.participant@university.edu',
          password: 'ParticipantPass2026!',
          role: 'participant',
        }),
      });

      const res = await apiRequest('/api/test/admin-only');
      const data = await res.json();
      if (res.status === 403 && data.code === 'FORBIDDEN') {
        console.log('✓ Test 10 Passed: Participant session receives HTTP 403 on requireRole("admin")');
        passed++;
      } else {
        console.error('✗ Test 10 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 10 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 11: GET /api/auth/me returns safe object without passwordHash
    // ------------------------------------------------------------------------
    try {
      const res = await apiRequest('/api/auth/me');
      const data = await res.json();
      const rawText = JSON.stringify(data);
      if (
        res.status === 200 &&
        data.user &&
        data.user.role === 'participant' &&
        !rawText.includes('passwordHash')
      ) {
        console.log('✓ Test 11 Passed: /api/auth/me returns clean user profile with active role');
        passed++;
      } else {
        console.error('✗ Test 11 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 11 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Test 12: Logout terminates session
    // ------------------------------------------------------------------------
    try {
      const csrf = await fetchCsrfToken();
      const res = await apiRequest('/api/auth/logout', {
        method: 'POST',
        headers: {
          'x-csrf-token': csrf,
        },
      });

      const meRes = await apiRequest('/api/auth/me');
      if (res.status === 200 && meRes.status === 401) {
        console.log('✓ Test 12 Passed: Logout terminates session; subsequent /api/auth/me is 401');
        passed++;
      } else {
        console.error('✗ Test 12 Failed:', res.status, meRes.status);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 12 Error:', e.message);
      failed++;
    }

  } catch (err) {
    console.error('Fatal Test Runner Error:', err);
    failed++;
  } finally {
    console.log('\n[Teardown] Cleaning test database and stopping server...');
    try {
      await Organizer.deleteMany({});
      await mongoose.connection.collection('sessions').deleteMany({});
    } catch {}

    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();

    if (originalDbName) {
      process.env.MONGODB_DB_NAME = originalDbName;
    }
  }

  console.log('\n====================================================');
  console.log(`  Three-Role Test Results: ${passed} Passed, ${failed} Failed`);
  console.log('====================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
  process.exit(0);
}

runThreeRoleTestSuite();
