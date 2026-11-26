import { z } from 'zod';
import mongoose from 'mongoose';
import {
  EMAIL_TEMPLATE_TYPES,
  findUnknownPlaceholders,
  hasUnsafeTemplateContent,
} from '../../shared/emailTemplates.js';

const objectIdString = z.string().refine((v) => mongoose.isObjectIdOrHexString(v), 'Invalid identifier');

function validateTemplateSafety(data, ctx) {
  for (const field of ['subject', 'body']) {
    const value = data[field];
    if (value === undefined) continue;
    if (hasUnsafeTemplateContent(value)) {
      ctx.addIssue({
        code: 'custom',
        path: [field],
        message: `Unsafe HTML or script content is not allowed in ${field}.`,
      });
    }
    const unknown = findUnknownPlaceholders(value);
    if (unknown.length) {
      ctx.addIssue({
        code: 'custom',
        path: [field],
        message: `Unknown placeholder(s) in ${field}: ${unknown.map((k) => `{{${k}}}`).join(', ')}`,
      });
    }
  }
  if (data.subject && /[\r\n]/.test(data.subject)) {
    ctx.addIssue({
      code: 'custom',
      path: ['subject'],
      message: 'Subject cannot contain line breaks.',
    });
  }
}

export const templateCreateSchema = z.strictObject({
  name: z.string().trim().min(1, 'Template name is required').max(120),
  type: z.enum(Object.keys(EMAIL_TEMPLATE_TYPES)),
  subject: z.string().trim().min(1, 'Subject is required').max(200),
  body: z.string().trim().min(1, 'Email body is required').max(10000),
}).superRefine(validateTemplateSafety);

export const templateUpdateSchema = z.strictObject({
  name: z.string().trim().min(1).max(120).optional(),
  type: z.enum(Object.keys(EMAIL_TEMPLATE_TYPES)).optional(),
  subject: z.string().trim().min(1).max(200).optional(),
  body: z.string().trim().min(1).max(10000).optional(),
}).refine((d) => Object.keys(d).length > 0, 'Provide at least one field to update.')
  .superRefine(validateTemplateSafety);

export const emailSettingsSchema = z.strictObject({
  autoConfirmEmail: z.boolean(),
});

export const previewEmailSchema = z.strictObject({
  subject: z.string().trim().min(1, 'Subject is required').max(200),
  body: z.string().trim().min(1, 'Email body is required').max(10000),
  registrationId: objectIdString.optional().nullable(),
}).superRefine(validateTemplateSafety);

export const testEmailSchema = z.strictObject({
  subject: z.string().trim().min(1, 'Subject is required').max(200),
  body: z.string().trim().min(1, 'Email body is required').max(10000),
  registrationId: objectIdString.optional().nullable(),
}).superRefine(validateTemplateSafety);

export const createCampaignSchema = z.strictObject({
  name: z.string().trim().min(1, 'Campaign name is required').max(160),
  templateId: objectIdString.optional().nullable(),
  subject: z.string().trim().min(1, 'Subject is required').max(200),
  body: z.string().trim().min(1, 'Email body is required').max(10000),
  expectedRecipientCount: z.number().int().nonnegative().optional(),
  recipientFilter: z.strictObject({
    scope: z.enum(['all_active', 'selected', 'filtered']),
    q: z.string().trim().max(120).optional().default(''),
    registrationIds: z.array(objectIdString).max(5000).optional().default([]),
  }),
}).superRefine(validateTemplateSafety);
