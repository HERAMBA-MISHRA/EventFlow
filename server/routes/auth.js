import express from 'express';
import { z } from 'zod';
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
 * Registers a new account (organizer or participant).
 * Rejects public registration for 'admin'.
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
      const { name, email, password, role: requestedRole } = req.validatedBody;

      // Reject self-provisioning of developer/admin role
      if (requestedRole === 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Administrator accounts cannot be self-registered. Please contact authorized operations.',
          code: 'ADMIN_REGISTRATION_FORBIDDEN',
        });
      }

      // Allow only organizer or participant via public signup
      const assignedRole = requestedRole === 'participant' ? 'participant' : 'organizer';

      // Check for duplicate account safely across all roles
      const existingUser = await Organizer.findOne({ email });
      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: 'An account with this email address already exists.',
          code: 'DUPLICATE_ACCOUNT',
        });
      }

      // Hash password using Argon2id
      const passwordHash = await hashPassword(password);

      // Create account with explicitly allowlisted fields and server-assigned role
      const user = await Organizer.create({
        name,
        email,
        passwordHash,
        role: assignedRole,
      });

      const roleDisplay = assignedRole.charAt(0).toUpperCase() + assignedRole.slice(1);
      const safeData = user.toSafeObject();

      return res.status(201).json({
        success: true,
        message: `${roleDisplay} account created successfully. Please log in to continue.`,
        user: safeData,
        organizer: safeData, // backward compatibility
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
 * Authenticates an account (admin, organizer, participant) with email, password, and optional role portal.
 * - Rate-limited
 * - CSRF-protected
 * - Role-enforced when role is specified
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
      const { email, password, role: requestedRole } = req.validatedBody;

      const user = await Organizer.findOne({ email });

      if (!user) {
        // Equalize response timing to resist account enumeration
        await verifyPassword(DUMMY_HASH, password);
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password.',
          code: 'INVALID_CREDENTIALS',
        });
      }

      const isValidPassword = await verifyPassword(user.passwordHash, password);

      if (!isValidPassword) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password.',
          code: 'INVALID_CREDENTIALS',
        });
      }

      if (requestedRole && user.role !== requestedRole) {
        return res.status(401).json({
          success: false,
          message: `This account is registered as an ${user.role} and cannot sign in through the ${requestedRole} portal.`,
          code: 'ROLE_MISMATCH',
          actualRole: user.role,
        });
      }

      if (user.status === 'suspended') {
        return res.status(403).json({
          success: false,
          message: 'Your account has been suspended. Please contact platform administration.',
          code: 'ACCOUNT_SUSPENDED',
        });
      }

      // Successful credentials: regenerate session ID to thwart session fixation attacks
      req.session.regenerate((err) => {
        if (err) {
          return next(err);
        }

        // Store identifiers in the server session record
        req.session.userId = user._id.toString();
        req.session.userRole = user.role;
        req.session.sessionVersion = user.sessionVersion ?? 0;
        // Keep legacy properties for existing organizer session compatibility
        req.session.organizerId = user._id.toString();
        req.session.organizerRole = user.role;

        req.session.save((saveErr) => {
          if (saveErr) {
            return next(saveErr);
          }

          // Generate a fresh session-bound CSRF token for the new session
          const csrfToken = generateCsrfToken(req, res);
          const safeData = user.toSafeObject();

          return res.status(200).json({
            success: true,
            message: 'Logged in successfully.',
            user: safeData,
            organizer: safeData,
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
 * Retrieves current authenticated account profile.
 * - Protected: 401 when unauthenticated
 * - Never leaks password hash or internal version fields
 */
router.get('/me', requireAuth, (req, res) => {
  const safeData = (req.user || req.organizer).toSafeObject();
  return res.status(200).json({
    success: true,
    user: safeData,
    organizer: safeData,
  });
});

const profileSchema = z.object({ name: z.string().trim().min(1).max(100) }).strict();
router.patch('/me', requireAuth, doubleCsrfProtection, validateBody(profileSchema), async (req, res) => {
  res.set('Cache-Control', 'private, no-store');
  const user = await Organizer.findOneAndUpdate({
    _id: req.user._id, status: { $ne: 'suspended' }, sessionVersion: req.user.sessionVersion ? req.user.sessionVersion : { $in: [null, 0] },
  }, { $set: { name: req.validatedBody.name } }, { returnDocument: 'after', runValidators: true });
  if (!user) return res.status(401).json({ success: false, message: 'Your session is no longer active.' });
  res.json({ success: true, user: user.toSafeObject() });
});

export default router;
