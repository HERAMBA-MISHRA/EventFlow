import Organizer from '../models/Organizer.js';

/**
 * Middleware that guards routes requiring an authenticated session.
 * Rejects unauthenticated requests with HTTP 401.
 */
export const requireAuth = async (req, res, next) => {
  const activeId = req.session?.userId || req.session?.organizerId;
  if (!req.session || !activeId) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please log in to continue.',
      code: 'UNAUTHORIZED',
    });
  }

  try {
    const user = await Organizer.findById(activeId);

    if (!user) {
      // Session exists for an account that has been deleted or purged
      req.session.destroy(() => {});
      return res.status(401).json({
        success: false,
        message: 'Account no longer exists. Please register or log in again.',
        code: 'ACCOUNT_NOT_FOUND',
      });
    }

    if (user.status === 'suspended') {
      // Immediately invalidate active session for suspended accounts
      req.session.destroy(() => {});
      res.clearCookie('eventflow.sid', {
        path: '/',
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      });
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended. Please contact platform administration.',
        code: 'ACCOUNT_SUSPENDED',
      });
    }

    // Reject sessions issued prior to an account suspension/invalidation
    const currentSessionVersion = user.sessionVersion ?? 0;
    if (
      currentSessionVersion > 0 &&
      req.session.sessionVersion !== currentSessionVersion
    ) {
      req.session.destroy(() => {});
      res.clearCookie('eventflow.sid', {
        path: '/',
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      });
      return res.status(401).json({
        success: false,
        message: 'Your session has been invalidated. Please log in again.',
        code: 'SESSION_INVALIDATED',
      });
    }

    // Attach user to request (both req.user and legacy req.organizer)
    req.user = user;
    req.organizer = user;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Middleware factory that enforces strict role-based authorization.
 * Usage: requireRole('admin') or requireRole('admin', 'organizer')
 */
export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: insufficient permissions for this resource.',
        code: 'FORBIDDEN',
      });
    }
    next();
  };
};

export default requireAuth;
