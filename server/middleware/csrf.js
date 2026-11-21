import { doubleCsrf } from 'csrf-csrf';

const CSRF_SECRET = process.env.SESSION_SECRET || 'eventflow_fallback_csrf_secret_key_at_least_32_characters';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

/**
 * Configure Double-Submit Cookie CSRF protection.
 * - Protects all state-changing HTTP methods (POST, PUT, PATCH, DELETE).
 * - Issues non-HttpOnly readable cookie for SPA clients alongside an explicit /csrf endpoint.
 * - Binds token generation to session identifier for enhanced session fixation resistance.
 */
export const {
  invalidCsrfTokenError,
  generateCsrfToken,
  validateRequest,
  doubleCsrfProtection,
} = doubleCsrf({
  getSecret: () => CSRF_SECRET,
  cookieName: 'eventflow.csrf-token',
  cookieOptions: {
    httpOnly: false, // Client JavaScript can access to populate x-csrf-token header
    sameSite: 'lax',
    path: '/',
    secure: IS_PRODUCTION,
  },
  size: 64,
  ignoredMethods: ['GET', 'HEAD', 'OPTIONS'],
  getSessionIdentifier: (req) => req.session?.id || req.sessionID || 'anonymous_client',
  getTokenFromRequest: (req) => req.headers['x-csrf-token'] || req.body?._csrf,
});

/**
 * CSRF error handling middleware. Returns a consistent 403 Forbidden on token failures.
 */
export const handleCsrfError = (err, req, res, next) => {
  if (err === invalidCsrfTokenError || err?.code === 'EBADCSRFTOKEN' || err?.message?.includes('CSRF')) {
    return res.status(403).json({
      success: false,
      message: 'CSRF validation failed. Invalid or missing CSRF token.',
      code: 'CSRF_FORBIDDEN',
    });
  }
  next(err);
};

export default {
  doubleCsrfProtection,
  generateCsrfToken,
  handleCsrfError,
  invalidCsrfTokenError,
};

