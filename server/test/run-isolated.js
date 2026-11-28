import { spawn } from 'node:child_process';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

const suites = [
  'db', 'auth', 'auth-integration', 'three-role-auth', 'event-lifecycle',
  'admin-verification', 'registration', 'email', 'workflow', 'auth-frontend',
];
const selected = process.argv.slice(2);
if (selected.some((suite) => !suites.includes(suite))) throw new Error('Unknown test suite.');

const db = await MongoMemoryReplSet.create({
  replSet: { count: 1, ip: '127.0.0.1' },
  binary: { systemBinary: process.env.MONGOMS_SYSTEM_BINARY },
});
try {
  const uri = db.getUri();
  const env = {
    ...process.env,
    NODE_ENV: 'test',
    TEST_MODE: 'true',
    MONGODB_URI: uri,
    EVENTFLOW_TEST_MONGODB_URI: uri,
    MONGODB_DB_NAME: 'eventflow_automated_test',
    SESSION_SECRET: 'disposable-test-session-secret-only',
    CERTIFICATE_CLAIM_SECRET: 'disposable-test-certificate-secret-only',
    EMAIL_PROVIDER: '',
    GMAIL_USER: '',
    GMAIL_APP_PASSWORD: '',
    RESEND_API_KEY: '',
    MAILJET_API_KEY: '',
    MAILJET_API_SECRET: '',
    EMAIL_FROM: '',
    EMAIL_REPLY_TO: '',
    CORS_ORIGIN: 'http://localhost:5173',
    PUBLIC_APP_URL: 'https://example.test',
  };
  for (const suite of selected.length ? selected : suites) {
    const child = spawn(process.execPath, ['--test', 'server/test/' + suite + '.test.js'], {
      env, stdio: 'inherit',
    });
    const exitCode = await new Promise((resolve, reject) => {
      child.once('error', reject);
      child.once('exit', resolve);
    });
    if (exitCode !== 0) process.exitCode = 1;
  }
} finally {
  await db.stop();
}
