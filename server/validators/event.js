import { z } from 'zod';

/**
 * Zod Schemas for Event Validation
 */
export const createEventSchema = z
  .object({
    title: z
      .string({ required_error: 'Event title is required' })
      .trim()
      .min(3, 'Event title must be at least 3 characters long')
      .max(120, 'Event title cannot exceed 120 characters'),
    type: z.enum(
      ['Hackathon', 'Coding Contest', 'Pitching Competition', 'Workshop / Session', 'Other'],
      { required_error: 'Valid event type is required' }
    ),
    description: z
      .string({ required_error: 'Event description is required' })
      .trim()
      .min(10, 'Event description must be at least 10 characters long')
      .max(5000, 'Event description cannot exceed 5000 characters'),
    startDate: z.coerce.date({ required_error: 'Start date is required' }),
    endDate: z.coerce.date({ required_error: 'End date is required' }),
    registrationDeadline: z.coerce.date({ required_error: 'Registration deadline is required' }),
    locationType: z.enum(['in-person', 'virtual', 'hybrid'], {
      required_error: 'Location type is required',
    }),
    venueOrLink: z
      .string({ required_error: 'Venue or virtual link is required' })
      .trim()
      .min(1, 'Venue or link is required')
      .max(500, 'Venue or link cannot exceed 500 characters'),
    capacity: z.coerce
      .number()
      .int('Capacity must be an integer')
      .min(1, 'Capacity must be at least 1')
      .max(50000, 'Capacity cannot exceed 50,000')
      .default(100),
    bannerUrl: z.string().url('Invalid banner URL').optional().nullable().or(z.literal('')),
  })
  .refine((data) => data.endDate > data.startDate, {
    message: 'Event end date must be after the start date',
    path: ['endDate'],
  })
  .refine((data) => data.registrationDeadline <= data.startDate, {
    message: 'Registration deadline must be on or before the event start date',
    path: ['registrationDeadline'],
  });

export const updateEventSchema = z
  .object({
    title: z.string().trim().min(3).max(120).optional(),
    type: z
      .enum(['Hackathon', 'Coding Contest', 'Pitching Competition', 'Workshop / Session', 'Other'])
      .optional(),
    description: z.string().trim().min(10).max(5000).optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    registrationDeadline: z.coerce.date().optional(),
    locationType: z.enum(['in-person', 'virtual', 'hybrid']).optional(),
    venueOrLink: z.string().trim().min(1).max(500).optional(),
    capacity: z.coerce.number().int().min(1).max(50000).optional(),
    status: z.enum(['draft', 'published', 'completed', 'cancelled']).optional(),
    bannerUrl: z.string().url('Invalid banner URL').optional().nullable().or(z.literal('')),
    formSchema: z
      .array(
        z.object({
          id: z.string(),
          label: z.string().trim().min(1),
          type: z.enum(['text', 'email', 'tel', 'number', 'select', 'textarea', 'checkbox', 'file']),
          required: z.boolean().default(false),
          options: z.array(z.string().trim()).optional(),
          placeholder: z.string().trim().optional(),
          fixed: z.boolean().default(false),
        })
      )
      .optional(),
    rubric: z
      .array(
        z.object({
          name: z.string().trim().min(1),
          description: z.string().trim().optional(),
          maxScore: z.number().min(1).max(100),
        })
      )
      .optional(),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return data.endDate > data.startDate;
      }
      return true;
    },
    {
      message: 'Event end date must be after the start date',
      path: ['endDate'],
    }
  )
  .refine(
    (data) => {
      if (data.startDate && data.registrationDeadline) {
        return data.registrationDeadline <= data.startDate;
      }
      return true;
    },
    {
      message: 'Registration deadline must be on or before the event start date',
      path: ['registrationDeadline'],
    }
  );

/**
 * Middleware generator for event validation schemas
 */
export const validateEvent = (schema) => (req, res, next) => {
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

  req.validatedData = result.data;
  next();
};
