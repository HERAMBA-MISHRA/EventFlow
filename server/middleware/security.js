import helmet from 'helmet';
import cors from 'cors';

const IS_PRODUCTION = process.env.NODE_ENV === 'production';

/**
 * Trusted origins for CORS.
 * Disallows wildcard (*) with credentials: true.
 */
const allowedOrigins = [
  process.env.CORS_ORIGIN,
  process.env.PUBLIC_APP_URL,
  ...(!IS_PRODUCTION ? ['http://localhost:5173', 'http://127.0.0.1:5173'] : []),
].filter(Boolean).flatMap((value) => {
  try {
    const url = new URL(value);
    return url.username || url.password || (IS_PRODUCTION && url.protocol !== 'https:') ? [] : [url.origin];
  } catch { return []; }
});

export const corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser requests (e.g. server-to-server or test requests without Origin header)
    if (!origin) {
      return callback(null, true);
    }
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    const error = new Error('CORS policy violation: this origin is not allowed.');
    error.status = 403;
    return callback(error);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-csrf-token'],
  exposedHeaders: ['x-csrf-token', 'x-confirmation-email-status'],
  optionsSuccessStatus: 200,
};

/**
 * Helmet configuration providing secure HTTP headers.
 */
export const helmetMiddleware = helmet({
  contentSecurityPolicy: false, // Customized for REST JSON APIs
  crossOriginResourcePolicy: { policy: 'cross-origin' },
});

export const corsMiddleware = cors(corsOptions);

/**
 * Centralized, safe error-handling middleware.
 * Conceals internal stack traces in production while providing actionable errors in dev.
 */
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  // Catch bad JSON syntax in body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON payload provided.',
      code: 'INVALID_JSON',
    });
  }

  // Catch CORS rejections
  if (err.status === 403 && err.message?.includes('CORS')) {
    return res.status(403).json({
      success: false,
      message: err.message,
      code: 'CORS_REJECTED',
    });
  }

  // Catch Mongo duplicate key error (code 11000)
  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'An account with this email already exists.',
      code: 'DUPLICATE_ACCOUNT',
    });
  }

  // Log non-sensitive summary
  if (!IS_PRODUCTION) {
    console.error(`[Server Error] ${err.name || 'Error'}: ${err.message}`);
  }

  const statusCode = typeof err.status === 'number' && err.status >= 400 && err.status < 600 ? err.status : 500;
  return res.status(statusCode).json({
    success: false,
    message: IS_PRODUCTION && statusCode === 500 ? 'An unexpected server error occurred.' : err.message || 'Internal Server Error',
    code: err.code || 'INTERNAL_ERROR',
  });
};

export default {
  helmetMiddleware,
  corsMiddleware,
  corsOptions,
  errorHandler,
};

