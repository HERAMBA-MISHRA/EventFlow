import express from 'express';
import rateLimit from 'express-rate-limit';
import { registrationAvailability } from '../../shared/registrationForm.js';
import { answerPayload } from '../validators/registration.js';
import {
  countActive, createRegistration, findPublicEvent, publicQuestions, RegistrationError,
  registrationHandler, requireEvent, validatedQuestions,
} from '../services/registrations.js';

const router = express.Router();
const limit = (max) => rateLimit({
  windowMs: 60_000, limit: max, standardHeaders: 'draft-8', legacyHeaders: false,
  message: { code: 'RATE_LIMITED', message: 'Too many requests. Please wait a minute and try again.' },
  skip: () => process.env.NODE_ENV === 'test' && process.env.TEST_SKIP_RATE_LIMIT === 'true',
});

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

router.get('/:slug', limit(120), registrationHandler(async (req, res) => {
  const event = await findPublicEvent(req.params.slug);
  requireEvent(event);
  const reason = registrationAvailability(event, await countActive(event._id));
  const { slug, title, description, startDate, endDate, registrationDeadline, locationType, venueOrLink, formDetails } = event;
  res.json({
    event: {
      slug, title, description, startDate, endDate, registrationDeadline, locationType,
      venue: locationType === 'in-person' ? venueOrLink : null,
      formDetails: {
        title: formDetails?.title ?? '',
        description: formDetails?.description ?? '',
        instructions: formDetails?.instructions ?? '',
      },
      fields: publicQuestions(validatedQuestions(event)),
      accepting: !reason, reason,
    },
  });
}));

router.post('/:slug', limit(25), express.json({ limit: '128kb' }), registrationHandler(async (req, res) => {
  if (!req.is('application/json')) throw new RegistrationError(415, 'JSON_REQUIRED', 'Send registration answers as JSON.');
  const parsed = answerPayload.safeParse(req.body);
  if (!parsed.success) throw new RegistrationError(400, 'INVALID_REGISTRATION', 'Provide only the configured registration answers.');
  const { result, confirmationEmailStatus } = await createRegistration(
    { slug: req.params.slug, status: 'published', formPublished: true },
    parsed.data.answers,
    { guest: true }
  );
  res.set('X-Confirmation-Email-Status', confirmationEmailStatus);
  res.status(201).json({ registrationId: result.registrationId });
}));

router.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = [400, 413, 415].includes(error.status) ? error.status : 500;
  if (status === 500) console.error('[Public registration] Unexpected request failure:', error.name);
  res.status(status).json({
    code: status === 500 ? 'REGISTRATION_FAILED' : 'INVALID_REQUEST',
    message: status === 500 ? 'Registration is temporarily unavailable.' : 'The registration request could not be read.',
  });
});

export default router;
