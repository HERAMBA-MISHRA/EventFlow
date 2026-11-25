import { z } from 'zod';

/**
 * Zod validation schema for Administrator updating an organizer's account status.
 */
export const updateOrganizerStatusSchema = z.object({
  status: z.enum(['active', 'suspended'], {
    required_error: 'Account status must be either "active" or "suspended"',
  }),
  reason: z
    .string()
    .trim()
    .max(500, 'Suspension reason cannot exceed 500 characters')
    .optional()
    .nullable(),
});

/**
 * Middleware factory for validating admin request bodies.
 */
export const validateAdminBody = (schema) => (req, res, next) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({
      success: false,
      code: 'VALIDATION_ERROR',
      message: 'Malformed request payload. JSON object expected.',
    });
  }

  const result = schema.safeParse(req.body);
  if (!result.success) {
    const issues = result.error.issues || result.error.errors || [];
    const formattedErrors = issues.map((err) => ({
      field: Array.isArray(err.path) ? err.path.join('.') : String(err.path || ''),
      message: err.message,
    }));

    return res.status(400).json({
      success: false,
      code: 'VALIDATION_ERROR',
      message: formattedErrors[0]?.message || 'Invalid input data',
      errors: formattedErrors,
    });
  }

  req.validatedBody = result.data;
  next();
};
