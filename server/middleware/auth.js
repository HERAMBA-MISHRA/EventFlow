import Organizer from '../models/Organizer.js';

/**
 * Middleware that guards routes requiring an authenticated organizer session.
 * Rejects unauthenticated requests with HTTP 401.
 */
export const requireAuth = async (req, res, next) => {
  if (!req.session || !req.session.organizerId) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please log in to continue.',
      code: 'UNAUTHORIZED',
    });
  }

  try {
    const organizer = await Organizer.findById(req.session.organizerId);

    if (!organizer) {
      // Session exists for an organizer that has been deleted or purged
      req.session.destroy(() => {});
      return res.status(401).json({
        success: false,
        message: 'Account no longer exists. Please register or log in again.',
        code: 'ACCOUNT_NOT_FOUND',
      });
    }

    // Attach safe organizer to request
    req.organizer = organizer;
    next();
  } catch (error) {
    next(error);
  }
};

export default requireAuth;

