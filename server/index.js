import 'dotenv/config';
import participantRegistrations from './routes/participantRegistrations.js';
import express from 'express';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import cookieParser from 'cookie-parser';
import { connectDB } from './config/db.js';
import { createSessionMiddleware } from './config/session.js';
import { helmetMiddleware, corsMiddleware, errorHandler } from './middleware/security.js';
import { handleCsrfError } from './middleware/csrf.js';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import adminRouter from './routes/admin.js';
import eventsRouter from './routes/events.js';
import publicRegistrationRouter from './routes/publicRegistration.js';
import { judgeRouter } from './routes/judging.js';
import { publicResults } from './routes/results.js';
import { participantCertificates, publicCertificates } from './routes/certificates.js';
import { recoverInterruptedEmailJobs } from './services/emailQueue.js';

const app = express();
const PORT = Number(process.env.PORT || 5000);
const staticDirectory = resolve(process.env.FRONTEND_DIST_DIR || 'dist');
const serveFrontend = process.env.SERVE_FRONTEND === 'true';
const SESSION_SECRET = process.env.SESSION_SECRET || 'eventflow_fallback_secret_32_chars_minimum';

// 1. Trust first proxy if running behind reverse proxy (Heroku, Render, AWS, Nginx)
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// 2. Helmet HTTP Security Headers
app.use(helmetMiddleware);

// 3. CORS Configuration with allowlisted origins and credentials
app.use(corsMiddleware);
app.use('/api/register', publicRegistrationRouter);
app.use(/\/api\/events\/[a-f0-9]{24}\/(judging\/marksheets(?:\/[a-f0-9]{24}\/link)?|results\/tie|certificates\/(issue|email))$/i, express.json({ limit: '3mb' }));
app.use('/api/events', express.json({ limit: '192kb' }));

// 4. Request Body Size Limits (Mitigate Denial of Service / Payload Injection)
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));

app.use('/api/judge', judgeRouter);

// 5. Cookie Parser (Signed cookies using session secret)
app.use(cookieParser(SESSION_SECRET));

// 6. Server-side Session Management with MongoStore
const sessions = createSessionMiddleware();
app.locals.sessionStore = sessions.store;
app.use(sessions);

// 7. API Routes
app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);
app.use('/api/events', eventsRouter);
app.use('/api/results', publicResults);
app.use('/api/certificates', publicCertificates);
app.use('/api/participant/certificates', participantCertificates);
app.use('/api/participant/registrations', participantRegistrations);

if (serveFrontend) {
  app.use('/api', (_req, res) => res.status(404).json({ message: 'API endpoint not found.' }));
  app.use(express.static(staticDirectory, { index: false }));
  app.get('/{*path}', (req, res, next) => {
    if (req.path.startsWith('/assets/') || req.path.startsWith('/brand/') || !req.accepts('html')) return next();
    res.set('Cache-Control', 'no-cache').sendFile(resolve(staticDirectory, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => res.json({
    name: 'EventFlow API', status: 'online', version: '1.0.0', documentation: '/api/health/db',
  }));
}

// 8. CSRF Error Handler
app.use(handleCsrfError);

// 9. Centralized Error Handler
app.use(errorHandler);

/**
 * Initializes database connection first, then starts Express server.
 * Ensures the server does not accept requests if the database fails to connect.
 */
export const startServer = async () => {
  try {
    if (process.env.NODE_ENV === 'production' && (process.env.SESSION_SECRET?.trim().length ?? 0) < 32) {
      throw new Error('Production requires a strong SESSION_SECRET of at least 32 characters.');
    }
    if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) throw new Error('Set PORT to a valid HTTP port.');
    if (serveFrontend && !existsSync(resolve(staticDirectory, 'index.html'))) throw new Error('Build the frontend before starting this service.');
    console.log('[Server] Connecting to MongoDB Atlas...');
    await connectDB();
    await recoverInterruptedEmailJobs();
    const emailRecovery = setInterval(recoverInterruptedEmailJobs, 60_000);
    emailRecovery.unref();

    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`[Server] EventFlow backend server listening on port ${PORT}`);
    });

    server.once('close', () => clearInterval(emailRecovery));
    return server;
  } catch (error) {
    console.error(`[Server] Server startup aborted: ${error.message}`);
    process.exit(1);
  }
};

// Start server when executed directly
if (process.env.NODE_ENV !== 'test' && !process.env.TEST_MODE) {
  startServer();
}

export default app;
