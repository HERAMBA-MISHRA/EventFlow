import mongoose from 'mongoose';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import { registrationAvailability } from '../../shared/registrationForm.js';
import { registrationFormSchema } from '../validators/event.js';
import { validateAnswers } from '../validators/registration.js';
import { sendRegistrationConfirmationEmail } from './emailQueue.js';

export class RegistrationError extends Error {
  constructor(status, code, message, errors) {
    super(message);
    Object.assign(this, { status, code, errors });
  }
}

export const countActive = (eventId, session = null) =>
  Registration.countDocuments({ eventId, status: 'active' }).session(session);

export function publicQuestions(fields) {
  return fields.map(({ id, label, type, required, options, placeholder }) => ({
    id, label, type, required, options, placeholder,
  }));
}

export function validatedQuestions(event) {
  const result = registrationFormSchema.safeParse(event.formSchema);
  if (!result.success || result.data.some(({ type }) => type === 'file')) {
    throw new RegistrationError(409, 'FORM_INVALID', 'Registration is unavailable until the organizer updates the form.');
  }
  return result.data;
}

export const findPublicEvent = (slug) => Event.findOne({
  slug,
  status: 'published',
  formPublished: true,
}).select('slug title description startDate endDate registrationDeadline locationType venueOrLink formDetails formSchema capacity status formPublished registrationClosed').lean();

export function requireEvent(event) {
  if (!event) throw new RegistrationError(404, 'REGISTRATION_UNAVAILABLE', 'Registration is unavailable for this event.');
}

// An event write serializes capacity and conflicts with optimistic event edits.
export async function mutateRegistrations(filter, operation) {
  try {
    await Registration.init();
    return await mongoose.connection.transaction(async (session) => {
      const event = await Event.findOneAndUpdate(filter, { $inc: { __v: 1 } }, {
        session, returnDocument: 'after', timestamps: false,
      }).lean();
      requireEvent(event);
      const used = await countActive(event._id, session);
      const result = await operation({ event, used, session });
      const registrationCount = await countActive(event._id, session);
      await Event.updateOne({ _id: event._id }, { $set: { registrationCount } }, { session, timestamps: false });
      return { result, registrationCount };
    });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.email) {
      throw new RegistrationError(409, 'DUPLICATE_REGISTRATION', 'A registration using this email already exists for this event.');
    }
    throw error;
  }
}

export function checkCapacity(event, used) {
  if (used >= event.capacity) {
    throw new RegistrationError(409, 'CAPACITY_REACHED', 'This event has reached capacity.');
  }
}

export function checkedAnswers(fields, answers) {
  const { data, errors } = validateAnswers(fields, answers);
  if (errors) throw new RegistrationError(400, 'INVALID_ANSWERS', 'Please review the registration answers.', errors);
  return data;
}

export async function createRegistration(filter, answers, { guest = false } = {}) {
  let committedEvent = null;
  const outcome = await mutateRegistrations(filter, async ({ event, used, session }) => {
    if (guest) {
      const reason = registrationAvailability(event, used);
      if (reason) throw new RegistrationError(409, 'REGISTRATION_CLOSED', reason);
    } else if (event.registrationClosed || event.judgingStartedAt || ['completed', 'cancelled'].includes(event.status)) {
      throw new RegistrationError(409, 'EVENT_CLOSED', 'This event is closed to new registrations.');
    }
    checkCapacity(event, used);
    const fields = validatedQuestions(event);
    const data = checkedAnswers(fields, answers);
    const row = new Registration({ ...data, eventId: event._id, questions: publicQuestions(fields) });
    committedEvent = event;
    return row.save({ session });
  });

  let confirmationEmailStatus = 'skipped';
  if (guest && committedEvent && outcome?.result) {
    const emailOutcome = await sendRegistrationConfirmationEmail({
      event: committedEvent,
      registration: outcome.result,
    });
    confirmationEmailStatus = emailOutcome.status;
  }

  return { ...outcome, confirmationEmailStatus };
}

export function registrationHandler(callback) {
  return async (req, res, next) => {
    try {
      await callback(req, res);
    } catch (error) {
      if (error instanceof RegistrationError) {
        return res.status(error.status).json({ code: error.code, message: error.message, errors: error.errors });
      }
      next(error);
    }
  };
}
