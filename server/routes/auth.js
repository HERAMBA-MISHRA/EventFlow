import express from 'express';
import Organizer from '../models/Organizer.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { signupSchema, loginSchema, validateBody } from '../validators/auth.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { doubleCsrfProtection, generateCsrfToken } from '../middleware/csrf.js';

const router = express.Router();

// A pre-computed valid Argon2id hash used to equalize verification timing on non-existent accounts
const DUMMY_HASH = '$argon2id$v=19$m=19456,t=2,p=1$c29tZXNhbHRzdHJpbmc$5jE57NqHn0fI7p0H1vP0gA';

/**
 * GET /api/auth/csrf
 * Generates and returns a fresh CSRF token, alongside setting the double-submit cookie.
 */
router.get('/csrf', (req, res) => {
  if (req.session) {
    req.session.csrfInitialized = true;
  }
  const csrfToken = generateCsrfToken(req, res);
  res.status(200).json({
    success: true,
    csrfToken,
  });
});

/**
 * POST /api/auth/signup
 * Registers a new organizer account.
 * - Rate-limited
 * - CSRF-protected
 * - Validated using Zod
 * - Passwords hashed via Argon2id
 * - Strict fixed role assignment
 * - Safe response (no passwordHash)
 */
router.post(
  '/signup',
  authLimiter,
  doubleCsrfProtection,
  validateBody(signupSchema),
  async (req, res, next) => {
    try {
      const { name, email, password } = req.validatedBody;

      // Check for duplicate account safely
      const existingOrganizer = await Organizer.findOne({ email });
      if (existingOrganizer) {
        return res.status(409).json({
          success: false,
          message: 'An account with this email address already exists.',
          code: 'DUPLICATE_ACCOUNT',
        });
      }

      // Hash password using Argon2id
      const passwordHash = await hashPassword(password);

      // Create organizer with explicitly allowlisted fields and fixed role
      const organizer = await Organizer.create({
        name,
        email,
        passwordHash,
        role: 'organizer', // Fixed server-controlled role
      });

      return res.status(201).json({
        success: true,
        message: 'Organizer account created successfully. Please log in to continue.',
        organizer: organizer.toSafeObject(),
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          success: false,
          message: 'An account with this email address already exists.',
          code: 'DUPLICATE_ACCOUNT',
        });
      }
      next(error);
    }
  }
);

/**
 * POST /api/auth/login
 * Authenticates an organizer with email and password.
 * - Rate-limited
 * - CSRF-protected
 * - Verified with Argon2id
 * - Regenerates session to prevent session fixation
 * - Issues a fresh session-bound CSRF token
 */
router.post(
  '/login',
  authLimiter,
  doubleCsrfProtection,
  validateBody(loginSchema),
  async (req, res, next) => {
    try {
      const { email, password } = req.validatedBody;

      const organizer = await Organizer.findOne({ email });

      if (!organizer) {
        // Equalize response timing to resist account enumeration
        await verifyPassword(DUMMY_HASH, password);
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password.',
          code: 'INVALID_CREDENTIALS',
        });
      }

      const isValidPassword = await verifyPassword(organizer.passwordHash, password);

      if (!isValidPassword) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password.',
          code: 'INVALID_CREDENTIALS',
        });
      }

      // Successful credentials: regenerate session ID to thwart session fixation attacks
      req.session.regenerate((err) => {
        if (err) {
          return next(err);
        }

        // Store only necessary identifiers in the server session record
        req.session.organizerId = organizer._id.toString();
        req.session.organizerRole = organizer.role;

        req.session.save((saveErr) => {
          if (saveErr) {
            return next(saveErr);
          }

          // Generate a fresh session-bound CSRF token for the new session
          const csrfToken = generateCsrfToken(req, res);

          return res.status(200).json({
            success: true,
            message: 'Logged in successfully.',
            organizer: organizer.toSafeObject(),
            csrfToken,
          });
        });
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /api/auth/logout
 * Destroys the server-side session and clears the session cookie.
 * - CSRF-protected
 */
router.post('/logout', doubleCsrfProtection, (req, res, next) => {
  if (!req.session) {
    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  }

  req.session.destroy((err) => {
    if (err) {
      return next(err);
    }

    res.clearCookie('eventflow.sid', {
      path: '/',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    });

    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  });
});

/**
 * GET /api/auth/me
 * Retrieves current authenticated organizer account profile.
 * - Protected: 401 when unauthenticated
 * - Never leaks password hash or internal version fields
 */
router.get('/me', requireAuth, (req, res) => {
  return res.status(200).json({
    success: true,
    organizer: req.organizer.toSafeObject(),
  });
});

export default router;
