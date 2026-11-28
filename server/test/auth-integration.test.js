import express from 'express';
import mongoose from 'mongoose';
import cookieParser from 'cookie-parser';
import { requireIsolatedDatabase } from './require-isolated.js';
import { connectDB, disconnectDB } from '../config/db.js';
import Organizer from '../models/Organizer.js';
import { createSessionMiddleware } from '../config/session.js';
import { helmetMiddleware, corsMiddleware, errorHandler } from '../middleware/security.js';
import { handleCsrfError } from '../middleware/csrf.js';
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

  get(name) {
    return this.cookies.get(name);
  }

  clear() {
    this.cookies.clear();
  }
}

async function runIntegrationSuite() {
  console.log('====================================================');
  console.log('  EventFlow Block 3: Frontend-Backend Auth Tests    ');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  // Strict test isolation: use eventflow_automated_test database
  const originalDbName = process.env.MONGODB_DB_NAME;
  process.env.MONGODB_DB_NAME = 'eventflow_automated_test';
  process.env.NODE_ENV = 'test';

  let server;
  const TEST_PORT = 5099;
  const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

  try {
    console.log('[Setup] Connecting to isolated test database...');
    await connectDB();

    // Clean up test database collections
    await Organizer.deleteMany({});
    try {
      await mongoose.connection.collection('sessions').deleteMany({});
    } catch {}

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
    console.log(`[Setup] Integration test server listening on ${BASE_URL}\n`);

    const jar = new CookieJar();

    const clientRequest = async (path, options = {}) => {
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

    const fetchCsrfToken = async () => {
      const res = await clientRequest('/api/auth/csrf');
      const data = await res.json();
      return data.csrfToken;
    };

    // 1. Signup with valid details
    try {
      const csrf = await fetchCsrfToken();
      const res = await clientRequest('/api/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
        body: JSON.stringify({
          name: 'Prof. Marcus Vance',
          email: 'marcus.vance@university.edu',
          password: 'AcademicSecurePassphrase2026!',
          confirmPassword: 'AcademicSecurePassphrase2026!',
        }),
      });

      const data = await res.json();
      if (res.status === 201 && data.success && data.organizer.name === 'Prof. Marcus Vance') {
        console.log('✓ Scenario 1 Passed: Valid signup creates organizer record (HTTP 201)');
        passed++;
      } else {
        console.error('✗ Scenario 1 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Scenario 1 Error:', e.message);
      failed++;
    }

    // 2. Duplicate email is rejected
    try {
      const csrf = await fetchCsrfToken();
      const res = await clientRequest('/api/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
        body: JSON.stringify({
          name: 'Marcus Duplicate',
          email: 'MARCUS.VANCE@university.edu',
          password: 'AnotherPassword2026!',
        }),
      });

      const data = await res.json();
      if (res.status === 409 && data.code === 'DUPLICATE_ACCOUNT') {
        console.log('✓ Scenario 2 Passed: Duplicate email safely rejected with HTTP 409');
        passed++;
      } else {
        console.error('✗ Scenario 2 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Scenario 2 Error:', e.message);
      failed++;
    }

    // 3. Invalid signup fields rejected
    try {
      const csrf = await fetchCsrfToken();
      const res = await clientRequest('/api/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
        body: JSON.stringify({
          name: '',
          email: 'bad-email',
          password: 'short',
        }),
      });

      const data = await res.json();
      if (res.status === 400 && Array.isArray(data.errors)) {
        console.log('✓ Scenario 3 Passed: Invalid signup fields rejected with HTTP 400 and structured errors');
        passed++;
      } else {
        console.error('✗ Scenario 3 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Scenario 3 Error:', e.message);
      failed++;
    }

    // 4. Password stored only as Argon2id hash
    try {
      const doc = await Organizer.findOne({ email: 'marcus.vance@university.edu' });
      if (doc && doc.passwordHash.startsWith('$argon2id$') && !doc.passwordHash.includes('AcademicSecurePassphrase2026!')) {
        console.log('✓ Scenario 4 Passed: Password safely stored strictly as Argon2id hash in MongoDB');
        passed++;
      } else {
        console.error('✗ Scenario 4 Failed: Plaintext leak in hash:', doc?.passwordHash);
        failed++;
      }
    } catch (e) {
      console.error('✗ Scenario 4 Error:', e.message);
      failed++;
    }

    // 5. Correct login creates authenticated session
    let loginCookie;
    try {
      const csrf = await fetchCsrfToken();
      const res = await clientRequest('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
        body: JSON.stringify({
          email: 'marcus.vance@university.edu',
          password: 'AcademicSecurePassphrase2026!',
        }),
      });

      const data = await res.json();
      loginCookie = jar.get('eventflow.sid');

      if (res.status === 200 && data.success && loginCookie && data.organizer.email === 'marcus.vance@university.edu') {
        console.log('✓ Scenario 5 Passed: Correct login establishes HttpOnly session cookie (HTTP 200)');
        passed++;
      } else {
        console.error('✗ Scenario 5 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Scenario 5 Error:', e.message);
      failed++;
    }

    // 6. Incorrect password is rejected
    try {
      const csrf = await fetchCsrfToken();
      const res = await clientRequest('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
        body: JSON.stringify({
          email: 'marcus.vance@university.edu',
          password: 'IncorrectPassword123!',
        }),
      });

      const data = await res.json();
      if (res.status === 401 && data.code === 'INVALID_CREDENTIALS') {
        console.log('✓ Scenario 6 Passed: Incorrect password rejected with generic HTTP 401');
        passed++;
      } else {
        console.error('✗ Scenario 6 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Scenario 6 Error:', e.message);
      failed++;
    }

    // 7. Refreshing page preserves session
    try {
      // Simulates page refresh: client issues GET /api/auth/me with existing session cookie
      const res = await clientRequest('/api/auth/me');
      const data = await res.json();

      if (res.status === 200 && data.success && data.organizer.email === 'marcus.vance@university.edu') {
        console.log('✓ Scenario 7 Passed: Session persists across page reload via HttpOnly cookie');
        passed++;
      } else {
        console.error('✗ Scenario 7 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Scenario 7 Error:', e.message);
      failed++;
    }

    // 8. /api/auth/me returns the correct organizer profile
    try {
      const res = await clientRequest('/api/auth/me');
      const data = await res.json();

      if (
        data.organizer.id &&
        data.organizer.name === 'Prof. Marcus Vance' &&
        data.organizer.email === 'marcus.vance@university.edu' &&
        data.organizer.role === 'organizer' &&
        data.organizer.passwordHash === undefined
      ) {
        console.log('✓ Scenario 8 Passed: /api/auth/me returns safe, non-sensitive organizer profile');
        passed++;
      } else {
        console.error('✗ Scenario 8 Failed:', data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Scenario 8 Error:', e.message);
      failed++;
    }

    // 9. Unauthenticated access to protected endpoint is denied
    try {
      // Unauthenticated request without cookies
      const res = await fetch(`${BASE_URL}/api/auth/me`);
      const data = await res.json();

      if (res.status === 401 && data.code === 'UNAUTHORIZED') {
        console.log('✓ Scenario 9 Passed: Unauthenticated request rejected with HTTP 401 (triggers redirect)');
        passed++;
      } else {
        console.error('✗ Scenario 9 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Scenario 9 Error:', e.message);
      failed++;
    }

    // 10. Logout destroys server-side session
    try {
      const csrf = await fetchCsrfToken();
      const res = await clientRequest('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrf,
        },
      });

      const data = await res.json();
      if (res.status === 200 && data.success && !jar.get('eventflow.sid')) {
        console.log('✓ Scenario 10 Passed: Logout endpoint destroys session and clears cookie');
        passed++;
      } else {
        console.error('✗ Scenario 10 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Scenario 10 Error:', e.message);
      failed++;
    }

    // 11. Access after logout is denied
    try {
      const res = await clientRequest('/api/auth/me');
      const data = await res.json();

      if (res.status === 401 && data.code === 'UNAUTHORIZED') {
        console.log('✓ Scenario 11 Passed: Access to /me after logout is strictly denied (HTTP 401)');
        passed++;
      } else {
        console.error('✗ Scenario 11 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Scenario 11 Error:', e.message);
      failed++;
    }

    // 12. Invalid CSRF tokens are rejected
    try {
      const res = await clientRequest('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': 'attacker_forged_csrf_token',
        },
        body: JSON.stringify({
          email: 'marcus.vance@university.edu',
          password: 'AcademicSecurePassphrase2026!',
        }),
      });

      const data = await res.json();
      if (res.status === 403 && data.code === 'CSRF_FORBIDDEN') {
        console.log('✓ Scenario 12 Passed: Forged/invalid CSRF token rejected with HTTP 403');
        passed++;
      } else {
        console.error('✗ Scenario 12 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Scenario 12 Error:', e.message);
      failed++;
    }

    // 13. HTTP 429 response enforcement
    try {
      const csrf = await fetchCsrfToken();
      let hit429 = false;

      for (let i = 0; i < 11; i++) {
        const res = await clientRequest('/api/auth/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-csrf-token': csrf,
          },
          skipRateLimit: false,
          body: JSON.stringify({
            email: 'rate.limit.frontend@university.edu',
            password: 'AnyPassword2026!',
          }),
        });

        if (res.status === 429) {
          hit429 = true;
          break;
        }
      }

      if (hit429) {
        console.log('✓ Scenario 13 Passed: Rate limiter returns HTTP 429 after exceeding attempt threshold');
        passed++;
      } else {
        console.error('✗ Scenario 13 Failed: 429 not returned after 11 attempts');
        failed++;
      }
    } catch (e) {
      console.error('✗ Scenario 13 Error:', e.message);
      failed++;
    }

    // 14. Existing health checks operational
    try {
      const res = await clientRequest('/api/health/db');
      const data = await res.json();

      if (res.status === 200 && data.success && data.database === 'connected') {
        console.log('✓ Scenario 14 Passed: /api/health/db remains healthy and operational');
        passed++;
      } else {
        console.error('✗ Scenario 14 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Scenario 14 Error:', e.message);
      failed++;
    }

    // 15. Root informational endpoint operational
    try {
      const res = await clientRequest('/');
      const data = await res.json();

      if (res.status === 200 && data.status === 'online') {
        console.log('✓ Scenario 15 Passed: Root API endpoint online and responsive');
        passed++;
      } else {
        console.error('✗ Scenario 15 Failed:', res.status, data);
        failed++;
      }
    } catch (e) {
      console.error('✗ Scenario 15 Error:', e.message);
      failed++;
    }

  } catch (err) {
    console.error('Fatal Integration Runner Error:', err);
    failed++;
  } finally {
    console.log('\n[Teardown] Cleaning test database and closing server...');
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
  console.log(`  Integration Results: ${passed} Passed, ${failed} Failed`);
  console.log('====================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
  process.exit(0);
}

runIntegrationSuite();

