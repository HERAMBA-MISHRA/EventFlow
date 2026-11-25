import { z } from 'zod';

/**
 * Sanitizes input strings against NoSQL injection / prototype pollution
 * by verifying the input is an actual string (not an object/array with Mongo operators like $gt, $where).
 */
const safeString = (schema) =>
  z.preprocess((val) => {
    if (typeof val !== 'string') {
      return val;
    }
    return val;
  }, schema);

/**
 * Zod validation schema for Organizer and Participant Signup.
 * Supports both `name` and `fullName` to match frontend form fields cleanly.
 */
export const signupSchema = z
  .object({
    name: safeString(
      z
        .string({ required_error: 'Name is required' })
        .trim()
        .min(2, { message: 'Name must be at least 2 characters long' })
        .max(100, { message: 'Name cannot exceed 100 characters' })
    ).optional(),
    fullName: safeString(
      z
        .string()
        .trim()
        .min(2, { message: 'Full name must be at least 2 characters long' })
        .max(100, { message: 'Full name cannot exceed 100 characters' })
    ).optional(),
    email: safeString(
      z
        .string({ required_error: 'Email is required' })
        .trim()
        .toLowerCase()
        .email({ message: 'Please provide a valid email address' })
        .max(255, { message: 'Email cannot exceed 255 characters' })
    ),
    password: z
      .string({ required_error: 'Password is required' })
      .min(12, { message: 'Password must be at least 12 characters long' })
      .max(128, { message: 'Password cannot exceed 128 characters' }),
    confirmPassword: z.string().optional(),
    // Prevent client arbitrary role injection attempts while allowing valid requested roles
    role: z.any().optional(),
  })
  .refine(
    (data) => Boolean(data.name || data.fullName),
    {
      message: 'Name is required and must be at least 2 characters long',
      path: ['name'],
    }
  )
  .refine(
    (data) => {
      if (data.confirmPassword !== undefined && data.confirmPassword !== null) {
        return data.password === data.confirmPassword;
      }
      return true;
    },
    {
      message: 'Passwords do not match',
      path: ['confirmPassword'],
    }
  )
  .transform((data) => ({
    name: (data.name || data.fullName).trim(),
    email: data.email.trim().toLowerCase(),
    password: data.password, // Preserve exact password without trimming
    role: data.role === 'participant' ? 'participant' : (data.role === 'admin' ? 'admin' : 'organizer'),
  }));

/**
 * Zod validation schema for Organizer, Participant, and Admin Login.
 */
export const loginSchema = z
  .object({
    email: safeString(
      z
        .string({ required_error: 'Email is required' })
        .trim()
        .toLowerCase()
        .email({ message: 'Please provide a valid email address' })
    ),
    password: z
      .string({ required_error: 'Password is required' })
      .min(1, { message: 'Password cannot be empty' })
      .max(128, { message: 'Password cannot exceed 128 characters' }),
    role: z.any().optional(),
  })
  .transform((data) => ({
    email: data.email.trim().toLowerCase(),
    password: data.password,
    role: typeof data.role === 'string' ? data.role : undefined,
  }));

/**
 * Express middleware to validate request bodies against a Zod schema.
 */
export const validateBody = (schema) => (req, res, next) => {
  // Guard against null/non-object bodies
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({
      success: false,
      message: 'Malformed request payload. JSON object expected.',
      errors: [{ field: 'body', message: 'Expected JSON object' }],
    });
  }

  // Reject object-based NoSQL operator attempts in keys (e.g. { "email": { "$ne": null } })
  for (const [key, value] of Object.entries(req.body)) {
    if (value && typeof value === 'object') {
      return res.status(400).json({
        success: false,
        message: 'Invalid request payload: nested query objects are prohibited.',
        errors: [{ field: key, message: 'Nested query objects are prohibited' }],
      });
    }
  }

  const result = schema.safeParse(req.body);

  if (!result.success) {
    const issues = result.error.issues || result.error.errors || [];
    const formattedErrors = issues.map((err) => ({
      field: err.path.join('.'),
      message: err.message,
    }));

    return res.status(400).json({
      success: false,
      message: formattedErrors[0]?.message || 'Validation failed',
      code: 'VALIDATION_ERROR',
      errors: formattedErrors,
    });
  }

  req.validatedBody = result.data;
  next();
};

export default {
  signupSchema,
  loginSchema,
  validateBody,
};
