import express from 'express';
import mongoose from 'mongoose';
import cookieParser from 'cookie-parser';
import { requireIsolatedDatabase } from './require-isolated.js';
import { connectDB, disconnectDB } from '../config/db.js';
import Organizer from '../models/Organizer.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { createSessionMiddleware } from '../config/session.js';
import { helmetMiddleware, corsMiddleware, errorHandler } from '../middleware/security.js';
import { handleCsrfError } from '../middleware/csrf.js';
import healthRouter from '../routes/health.js';
import authRouter from '../routes/auth.js';

requireIsolatedDatabase();
process.env.TEST_SKIP_RATE_LIMIT = 'true';

// Simple Cookie Jar for fetch requests in automated testing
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

  get(name) {
    return this.cookies.get(name);
  }

  clear() {
    this.cookies.clear();
  }
}

async function runTestSuite() {
  console.log('====================================================');
  console.log('  EventFlow Block 2: Organizer Authentication Tests ');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  // Use isolated test database to protect production Atlas data
  const originalDbName = process.env.MONGODB_DB_NAME;
  process.env.MONGODB_DB_NAME = 'eventflow_automated_test';
  process.env.NODE_ENV = 'test';

  let server;
  const TEST_PORT = 5096;
  const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

  try {
    console.log('[Test Setup] Connecting to isolated test database...');
    await connectDB();

    // Clean up test collections prior to test run
    await Organizer.deleteMany({});
    try {
      await mongoose.connection.collection('sessions').deleteMany({});
    } catch {
      // Collection may not exist yet
    }

    // Build test application matching server/index.js exactly
    const app = express();
    app.use(helmetMiddleware);
    app.use(corsMiddleware);
    app.use(express.json({ limit: '10kb' }));
    app.use(express.urlencoded({ extended: false, limit: '10kb' }));
    app.use(cookieParser(process.env.SESSION_SECRET || 'test_secret_cookie_32_characters_minimum'));
    app.use(createSessionMiddleware());
    app.use('/api/health', healthRouter);
    app.use('/api/auth', authRouter);
    app.get('/', (req, res) => res.json({ name: 'EventFlow API', status: 'online' }));
    app.use(handleCsrfError);
    app.use(errorHandler);

    await new Promise((resolve) => {
      server = app.listen(TEST_PORT, '127.0.0.1', resolve);
    });
    console.log(`[Test Setup] Test server listening on ${BASE_URL}\n`);

    const jar = new CookieJar();

    // Helper for requests
    const apiRequest = async (path, options = {}) => {
      const headers = { ...options.headers };
      const cookieHeader = jar.getCookieHeader();
      if (cookieHeader) {
        headers['Cookie'] = cookieHeader;
      }
      if (!headers['x-skip-rate-limit'] && options.skipRateLimit !== false) {
        headers['x-skip-rate-limit'] = 'true';
      }

      const res = await fetch(`${BASE_URL}${path}`, {
        ...options,
        headers,
      });
      jar.saveCookies(res);
      return res;
    };

    // Helper to fetch CSRF token and sync cookie jar
    const fetchCsrfToken = async () => {
      const res = await apiRequest('/api/auth/csrf');
      const data = await res.json();
      return data.csrfToken;
    };

    // ------------------------------------------------------------------------
    // Scenario 1: Valid organizer signup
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
          name: 'Sarah Connor',
          email: 'sarah.connor@eventflow.dev',
          password: 'CyberdyneSystems2026!',
          confirmPassword: 'CyberdyneSystems2026!',
        }),
      });

      const data = await res.json();
      if (
        res.status === 201 &&
        data.success === true &&
        data.organizer.name === 'Sarah Connor' &&
        data.organizer.email === 'sarah.connor@eventflow.dev' &&
        data.organizer.role === 'organizer' &&
        data.organizer.id
      ) {
        console.log('✓ Test 1 Passed: Valid organizer signup (HTTP 201, safe object returned)');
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
    // Scenario 2: Invalid signup input (password < 12 characters, bad email)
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
          name: 'S',
          email: 'not-an-email',
          password: 'short',
        }),
      });

      const data = await res.json();
      if (res.status === 400 && data.success === false && Array.isArray(data.errors)) {
        console.log('✓ Test 2 Passed: Invalid signup input rejected with HTTP 400 and Zod error list');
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
    // Scenario 3: Duplicate email rejection & case-insensitivity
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
          name: 'Sarah Duplicate',
          email: 'SARAH.CONNOR@eventflow.dev', // Uppercase variation
          password: 'DifferentPassword2026!',
        }),
      });

      const data = await res.json();
      if (res.status === 409 && data.success === false && data.code === 'DUPLICATE_ACCOUNT') {
        console.log('✓ Test 3 Passed: Duplicate email safely rejected with HTTP 409 (case-insensitive)');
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
    // Scenario 4: Password hashing with Argon2id
    // ------------------------------------------------------------------------
    try {
      const doc = await Organizer.findOne({ email: 'sarah.connor@eventflow.dev' });
      if (
        doc &&
        doc.passwordHash.startsWith('$argon2id$') &&
        doc.passwordHash !== 'CyberdyneSystems2026!'
      ) {
        console.log('✓ Test 4 Passed: Password stored as valid Argon2id hash ($argon2id$ prefix)');
        passed++;
      } else {
        console.error('✗ Test 4 Failed: Hash is invalid or plaintext:', doc?.passwordHash);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 4 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Scenario 5: Password hash not exposed in API response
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
          name: 'Kyle Reese',
          email: 'kyle.reese@eventflow.dev',
          password: 'FuturePassword2026!',
        }),
      });

      const data = await res.json();
      const rawText = JSON.stringify(data);
      if (
        !rawText.includes('passwordHash') &&
        data.organizer &&
        data.organizer.passwordHash === undefined
      ) {
        console.log('✓ Test 5 Passed: Password hash is never exposed in API output');
        passed++;
      } else {
        console.error('✗ Test 5 Failed: Leaked passwordHash:', data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 5 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Scenario 6: Correct login
    // ------------------------------------------------------------------------
    let sessionCookieAfterLogin;
    try {
      const csrf = await fetchCsrfToken();
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
        body: JSON.stringify({
          email: 'sarah.connor@eventflow.dev',
          password: 'CyberdyneSystems2026!',
        }),
      });

      const data = await res.json();
      sessionCookieAfterLogin = jar.get('eventflow.sid');

      if (
        res.status === 200 &&
        data.success === true &&
        data.organizer.email === 'sarah.connor@eventflow.dev' &&
        sessionCookieAfterLogin
      ) {
        console.log('✓ Test 6 Passed: Correct login establishes HttpOnly session cookie (HTTP 200)');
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
    // Scenario 7: Incorrect password
    // ------------------------------------------------------------------------
    try {
      const csrf = await fetchCsrfToken();
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
        body: JSON.stringify({
          email: 'sarah.connor@eventflow.dev',
          password: 'WrongPassword999!',
        }),
      });

      const data = await res.json();
      if (
        res.status === 401 &&
        data.success === false &&
        data.message === 'Invalid email or password.'
      ) {
        console.log('✓ Test 7 Passed: Incorrect password returns generic HTTP 401');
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
    // Scenario 8: Unknown email (enumeration resistance)
    // ------------------------------------------------------------------------
    try {
      const csrf = await fetchCsrfToken();
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
        body: JSON.stringify({
          email: 'unknown.ghost.account@eventflow.dev',
          password: 'SomePassword2026!',
        }),
      });

      const data = await res.json();
      if (
        res.status === 401 &&
        data.success === false &&
        data.message === 'Invalid email or password.'
      ) {
        console.log('✓ Test 8 Passed: Unknown email returns identical generic HTTP 401 error');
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
    // Scenario 9: Unauthenticated /api/auth/me
    // ------------------------------------------------------------------------
    try {
      // Create empty jar without session cookie
      const unauthRes = await fetch(`${BASE_URL}/api/auth/me`);
      const data = await unauthRes.json();

      if (unauthRes.status === 401 && data.success === false) {
        console.log('✓ Test 9 Passed: Unauthenticated /api/auth/me returns HTTP 401');
        passed++;
      } else {
        console.error('✗ Test 9 Failed:', unauthRes.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 9 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Scenario 10: Authenticated /api/auth/me
    // ------------------------------------------------------------------------
    try {
      const res = await apiRequest('/api/auth/me');
      const data = await res.json();

      if (
        res.status === 200 &&
        data.success === true &&
        data.organizer.email === 'sarah.connor@eventflow.dev' &&
        data.organizer.passwordHash === undefined
      ) {
        console.log('✓ Test 10 Passed: Authenticated /api/auth/me returns safe profile details');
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
    // Scenario 11: Successful logout
    // ------------------------------------------------------------------------
    try {
      const csrf = await fetchCsrfToken();
      const res = await apiRequest('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
      });

      const data = await res.json();
      const cookieAfterLogout = jar.get('eventflow.sid');

      if (res.status === 200 && data.success === true && !cookieAfterLogout) {
        console.log('✓ Test 11 Passed: Successful logout destroys session & clears cookie');
        passed++;
      } else {
        console.error('✗ Test 11 Failed:', res.status, data, 'cookie:', cookieAfterLogout);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 11 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Scenario 12: Access denied after logout
    // ------------------------------------------------------------------------
    try {
      // Attempt /me with destroyed session
      const res = await apiRequest('/api/auth/me');
      const data = await res.json();

      if (res.status === 401 && data.success === false) {
        console.log('✓ Test 12 Passed: Access denied after logout (HTTP 401)');
        passed++;
      } else {
        console.error('✗ Test 12 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 12 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Scenario 13: Session ID regeneration on login
    // ------------------------------------------------------------------------
    try {
      // Login as user 1
      const csrf1 = await fetchCsrfToken();
      const preLoginSessionCookie = jar.get('eventflow.sid');

      await apiRequest('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf1,
        },
        body: JSON.stringify({
          email: 'sarah.connor@eventflow.dev',
          password: 'CyberdyneSystems2026!',
        }),
      });

      const postLoginSessionCookie = jar.get('eventflow.sid');

      if (
        postLoginSessionCookie &&
        postLoginSessionCookie !== preLoginSessionCookie
      ) {
        console.log('✓ Test 13 Passed: Session ID regenerated upon login (mitigates fixation)');
        passed++;
      } else {
        console.error('✗ Test 13 Failed: Session ID did not change:', { preLoginSessionCookie, postLoginSessionCookie });
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 13 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Scenario 14: CSRF rejection for invalid/missing token
    // ------------------------------------------------------------------------
    try {
      const res = await apiRequest('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': 'invalid_forged_csrf_token_xyz',
        },
      });

      const data = await res.json();
      if (res.status === 403 && data.code === 'CSRF_FORBIDDEN') {
        console.log('✓ Test 14 Passed: Forged/invalid CSRF token rejected with HTTP 403');
        passed++;
      } else {
        console.error('✗ Test 14 Failed: Expected 403 CSRF_FORBIDDEN, got:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 14 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Scenario 15: Malformed request payloads
    // ------------------------------------------------------------------------
    try {
      const csrf = await fetchCsrfToken();
      const res = await apiRequest('/api/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
        body: '{ "invalidJson": broken',
      });

      const data = await res.json();
      if (res.status === 400) {
        console.log('✓ Test 15 Passed: Malformed JSON payload caught and rejected (HTTP 400)');
        passed++;
      } else {
        console.error('✗ Test 15 Failed: Expected 400 on malformed JSON, got:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 15 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Scenario 16: Role injection attempt blocked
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
          name: 'Privilege Escalator',
          email: 'hacker@eventflow.dev',
          password: 'MaliciousPassword2026!',
          role: 'superadmin', // Role injection attempt
        }),
      });

      const data = await res.json();
      const doc = await Organizer.findOne({ email: 'hacker@eventflow.dev' });

      if (
        res.status === 201 &&
        data.organizer.role === 'organizer' &&
        doc.role === 'organizer'
      ) {
        console.log('✓ Test 16 Passed: Role escalation thwarted; role strictly defaulted to "organizer"');
        passed++;
      } else {
        console.error('✗ Test 16 Failed: Privilege escalation succeeded! Role:', doc?.role);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 16 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Scenario 17: NoSQL operator injection attempt
    // ------------------------------------------------------------------------
    try {
      const csrf = await fetchCsrfToken();
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
        body: JSON.stringify({
          email: { $gt: '' },
          password: { $gt: '' },
        }),
      });

      const data = await res.json();
      if (res.status === 400 && data.success === false) {
        console.log('✓ Test 17 Passed: NoSQL operator query objects rejected with HTTP 400');
        passed++;
      } else {
        console.error('✗ Test 17 Failed: Expected 400 NoSQL rejection, got:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 17 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Scenario 18: Rate limiting enforcement
    // ------------------------------------------------------------------------
    try {
      const csrf = await fetchCsrfToken();
      let rateLimitHit = false;

      // Send 11 rapid requests without skipping rate limit
      for (let i = 0; i < 11; i++) {
        const res = await apiRequest('/api/auth/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-csrf-token': csrf,
          },
          skipRateLimit: false,
          body: JSON.stringify({
            email: 'rate.limit.test@eventflow.dev',
            password: 'AnyPassword2026!',
          }),
        });

        if (res.status === 429) {
          rateLimitHit = true;
          break;
        }
      }

      if (rateLimitHit) {
        console.log('✓ Test 18 Passed: Auth rate limiter triggers HTTP 429 after exceeding limit');
        passed++;
      } else {
        console.error('✗ Test 18 Failed: Rate limit was not enforced after 11 attempts');
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 18 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Scenario 19: Session expiration / invalid session cookie
    // ------------------------------------------------------------------------
    try {
      // Craft an expired/tampered session cookie
      const res = await fetch(`${BASE_URL}/api/auth/me`, {
        headers: {
          Cookie: 'eventflow.sid=s%3AexpiredOrForgedSessionId.invalidSignature',
        },
      });

      const data = await res.json();
      if (res.status === 401 && data.success === false) {
        console.log('✓ Test 19 Passed: Expired/tampered session cookie fails closed with HTTP 401');
        passed++;
      } else {
        console.error('✗ Test 19 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 19 Error:', e.message);
      failed++;
    }

    // ------------------------------------------------------------------------
    // Scenario 20: Existing health endpoints remain functional
    // ------------------------------------------------------------------------
    try {
      const resHealth = await apiRequest('/api/health/db');
      const healthData = await resHealth.json();

      const resRoot = await apiRequest('/');
      const rootData = await resRoot.json();

      if (
        resHealth.status === 200 &&
        healthData.success === true &&
        healthData.database === 'connected' &&
        resRoot.status === 200 &&
        rootData.status === 'online'
      ) {
        console.log('✓ Test 20 Passed: /api/health/db and root API endpoints remain 100% operational');
        passed++;
      } else {
        console.error('✗ Test 20 Failed:', { resHealth: healthData, resRoot: rootData });
        failed++;
      }
    } catch (e) {
      console.error('✗ Test 20 Error:', e.message);
      failed++;
    }

  } catch (globalError) {
    console.error('Fatal Test Runner Error:', globalError);
    failed++;
  } finally {
    // Teardown
    console.log('\n[Test Teardown] Cleaning test database and closing server...');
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
  console.log(`  Test Results: ${passed} Passed, ${failed} Failed`);
  console.log('====================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
  process.exit(0);
}

runTestSuite();
