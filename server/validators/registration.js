import { z } from 'zod';
import { isCustomField } from '../../shared/registrationForm.js';

const answerTypes = {
  text: z.string().trim().min(1).max(300),
  textarea: z.string().trim().min(1).max(2000),
  email: z.email().max(254),
  tel: z.string().trim().regex(/^[+\d][\d ().-]{5,30}$/).refine((value) => value.replace(/\D/g, '').length >= 6),
  number: z.number().finite(),
  date: z.iso.date(),
  checkbox: z.boolean(),
};

export const answerPayload = z.strictObject({ answers: z.record(z.string(), z.unknown()) });

export function validateAnswers(fields, answers) {
  const allowed = new Map(fields.map((field) => [field.id, field]));
  const errors = Object.keys(answers).filter((id) => !allowed.has(id))
    .map((field) => ({ field, message: 'Unknown question. Reload the form and try again.' }));
  const accepted = new Map();

  for (const field of fields) {
    const raw = Object.hasOwn(answers, field.id) ? answers[field.id] : undefined;
    const value = typeof raw === 'string' ? raw.trim() : raw;
    if (value === '' || value === undefined || (field.type === 'checkbox' && field.required && value === false)) {
      if (field.required) errors.push({ field: field.id, message: `${field.label} is required.` });
      continue;
    }
    const schema = field.id === 'fullName' ? answerTypes.text.max(120) : answerTypes[field.type];
    const result = schema?.safeParse(value);
    if (result?.success) {
      accepted.set(field.id, result.data);
    } else if (['select', 'radio'].includes(field.type) && field.options?.includes(value)) {
      accepted.set(field.id, value);
    } else {
      errors.push({ field: field.id, message: `Enter a valid answer for ${field.label}.` });
    }
  }
  if (errors.length) return { errors };
  return {
    data: {
      fullName: accepted.get('fullName'),
      email: accepted.get('email').toLowerCase(),
      answers: Object.fromEntries(fields.filter(isCustomField)
        .filter(({ id }) => accepted.has(id)).map(({ id }) => [id, accepted.get(id)])),
    },
  };
}

export function compatibleQuestions(current, revised) {
  const next = new Map(revised.map((field) => [field.id, field]));
  const existing = new Set(current.map(({ id }) => id));
  return current.every((field) => {
    const replacement = next.get(field.id);
    return replacement && replacement.type === field.type &&
      (field.required || !replacement.required) &&
      (field.options ?? []).every((option) => replacement.options?.includes(option));
  }) && revised.every((field) => existing.has(field.id) || !field.required);
}
