import { z } from 'zod';
import { fieldTypes, isChoiceField, mandatoryFields } from '../../shared/registrationForm.js';

const eventDate = z.union([z.string().trim().min(1), z.date()]).pipe(z.coerce.date());
const eventCapacity = z.union([z.number(), z.string().trim().min(1)]).pipe(
  z.coerce.number()
    .int('Capacity must be an integer')
    .min(1, 'Capacity must be at least 1')
    .max(50000, 'Capacity cannot exceed 50,000')
);

export const registrationFormSchema = z.array(z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/, 'Invalid field identifier')
    .refine((id) => !['__proto__', 'constructor', 'prototype'].includes(id), 'Reserved field identifier'),
  label: z.string().trim().min(1).max(120),
  type: z.enum(Object.keys(fieldTypes)),
  required: z.boolean().default(false),
  options: z.array(z.string().trim().min(1).max(120)).max(30).optional(),
  placeholder: z.string().trim().max(200).optional(),
  fixed: z.boolean().default(false),
})).max(40).superRefine((fields, ctx) => {
  const addIssue = (message, path = []) => ctx.addIssue({ code: 'custom', message, path });
  const identifiers = new Set();

  fields.forEach((field, index) => {
    if (identifiers.has(field.id)) addIssue('Field identifiers must be unique', [index, 'id']);
    identifiers.add(field.id);
    if (field.fixed && !mandatoryFields.some(({ id }) => id === field.id)) {
      addIssue('Only mandatory fields can be fixed', [index, 'fixed']);
    }

    const options = field.options ?? [];
    if (isChoiceField(field.type)) {
      const minimum = field.type === 'radio' ? 2 : 1;
      if (options.length < minimum) {
        addIssue(`${field.label} needs at least ${minimum} choice option(s)`, [index, 'options']);
      }
      if (new Set(options.map((option) => option.toLowerCase())).size !== options.length) {
        addIssue(`${field.label} has duplicate options`, [index, 'options']);
      }
    } else if (options.length) {
      addIssue('Only choice fields can have options', [index, 'options']);
    }
  });

  for (const mandatory of mandatoryFields) {
    const field = fields.find(({ id }) => id === mandatory.id);
    if (!field || field.type !== mandatory.type || field.label !== mandatory.label ||
        !field.required || !field.fixed) {
      addIssue(`${mandatory.label} must remain a mandatory fixed field`);
    }
  }
});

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
    startDate: eventDate,
    endDate: eventDate,
    registrationDeadline: eventDate,
    locationType: z.enum(['in-person', 'virtual', 'hybrid'], {
      required_error: 'Location type is required',
    }),
    venueOrLink: z
      .string({ required_error: 'Venue or virtual link is required' })
      .trim()
      .min(1, 'Venue or link is required')
      .max(500, 'Venue or link cannot exceed 500 characters'),
    capacity: eventCapacity.default(100),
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
    startDate: eventDate.optional(),
    endDate: eventDate.optional(),
    registrationDeadline: eventDate.optional(),
    locationType: z.enum(['in-person', 'virtual', 'hybrid']).optional(),
    venueOrLink: z.string().trim().min(1).max(500).optional(),
    capacity: eventCapacity.optional(),
    status: z.enum(['draft', 'published', 'completed', 'cancelled']).optional(),
    bannerUrl: z.string().url('Invalid banner URL').optional().nullable().or(z.literal('')),
    formSchema: registrationFormSchema.optional(),
    formPublished: z.boolean().optional(),
    formDetails: z.strictObject({
      title: z.string().trim().max(120),
      description: z.string().trim().max(2000),
      instructions: z.string().trim().max(2000),
    }).optional(),
    rubric: z
      .array(
        z.object({
          id: z.uuid().optional(),
          weight: z.number().min(0).max(100).optional(),
          order: z.number().int().nonnegative().optional(),
          name: z.string().trim().min(1).max(120),
          description: z.string().trim().max(500).optional(),
          maxScore: z.number().min(1).max(100),
        })
      )
      .max(50)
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
