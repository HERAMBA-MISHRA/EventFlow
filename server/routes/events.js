import express from 'express';
import mongoose from 'mongoose';
import Event, { EVENT_QUOTA_LIMIT } from '../models/Event.js';
import Organizer from '../models/Organizer.js';
import Registration from '../models/Registration.js';
import Evaluation from '../models/Evaluation.js';
import Certificate from '../models/Certificate.js';
import { countActive, RegistrationError } from '../services/registrations.js';
import { compatibleQuestions } from '../validators/registration.js';
import registrationsRouter from './registrations.js';
import emailsRouter from './emails.js';
import { endpoint, organizerJudging, ownedEvent } from './judging.js';
import { organizerResults } from './results.js';
import { organizerCertificates } from './certificates.js';
import { prepareRubric } from '../services/judging.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { doubleCsrfProtection } from '../middleware/csrf.js';
import {
  createEventSchema,
  registrationFormSchema,
  updateEventSchema,
  validateEvent,
} from '../validators/event.js';

const router = express.Router();
const statusTransitions = {
  draft: ['published', 'cancelled'],
  published: ['draft', 'completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

// All routes in this router require authentication and organizer role
router.use(requireAuth);
router.use(requireRole('organizer'));
router.use('/:id/registrations', registrationsRouter);
router.use('/:id/emails', emailsRouter);
router.use('/:id/judging', organizerJudging);
router.use('/:id/results', organizerResults);
router.use('/:id/certificates', organizerCertificates);

router.get('/:id/workflow', endpoint(async (req, res) => {
  const event = await ownedEvent(req);
  const revokedJudges = event.judgeInvitations.filter(({ revokedAt }) => revokedAt).map((judge) => judge.accountId ?? judge._id);
  const [submitted, certificates, revokedSubmissions] = await Promise.all([
    Evaluation.countDocuments({ eventId: event.id, status: 'submitted' }),
    Certificate.countDocuments({ eventId: event.id }),
    Evaluation.countDocuments({ eventId: event.id, status: 'submitted', judgeId: { $in: revokedJudges } }),
  ]);
  res.json({
    submitted, certificates, startedAt: event.judgingStartedAt,
    assigned: revokedSubmissions + event.judgingRoster.length * event.judgeInvitations.filter(({ acceptedAt, linkNonce, revokedAt }) => !revokedAt && (acceptedAt || linkNonce)).length,
    publishedAt: event.publishedResults?.publishedAt,
  });
}));

/**
 * Helper to validate MongoDB ObjectId
 */
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const describeQuota = (used) => ({
  used,
  max: EVENT_QUOTA_LIMIT,
  remaining: Math.max(0, EVENT_QUOTA_LIMIT - used),
});

// Write the organizer first so simultaneous changes to their events serialize.
// MongoDB retries a transaction that conflicts with another quota mutation.
const lockQuota = async (organizerId, session) => {
  const result = await Organizer.updateOne(
    { _id: organizerId, role: 'organizer', status: { $ne: 'suspended' } },
    { $inc: { eventQuotaVersion: 1 } },
    { session, timestamps: false }
  );
  return result.matchedCount === 1;
};

const saveLegacyCount = (organizerId, eventCount, session) => Organizer.updateOne(
  { _id: organizerId },
  { $set: { eventCount } },
  { session }
);

/**
 * GET /api/events
 * Returns all events created by the logged-in organizer and current quota usage.
 */
router.get('/', async (req, res, next) => {
  try {
    const events = await Event.find({ organizerId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      events,
      quota: describeQuota(events.length),
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/events
 * Creates a new event with concurrency-safe quota enforcement (max 5 events).
 */
router.post(
  '/',
  doubleCsrfProtection,
  validateEvent(createEventSchema),
  async (req, res, next) => {
    try {
      const organizerId = req.user._id;
      const result = await mongoose.connection.transaction(async (session) => {
        if (!(await lockQuota(organizerId, session))) return null;
        const used = await Event.countDocuments({ organizerId }).session(session);
        if (used >= EVENT_QUOTA_LIMIT) return { quota: describeQuota(used) };

        const event = new Event({
          ...req.validatedData,
          slug: Event.generateSlug(req.validatedData.title),
          organizerId,
        });
        await event.save({ session });
        await saveLegacyCount(organizerId, used + 1, session);
        return { event, quota: describeQuota(used + 1) };
      });

      if (!result) {
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN',
          message: 'This organizer account cannot create events.',
        });
      }
      if (!result.event) {
        return res.status(409).json({
          success: false,
          code: 'EVENT_LIMIT_REACHED',
          message: 'Event quota limit reached. Delete an existing event to free a slot.',
          quota: result.quota,
        });
      }

      res.status(201).json({
        success: true,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/events/:id
 * Fetches an individual event workspace by ID (strictly isolated to owner).
 */
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_ID',
        message: 'Invalid event identifier format.',
      });
    }

    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        code: 'EVENT_NOT_FOUND',
        message: 'Event not found.',
      });
    }

    // Ownership check
    if (event.organizerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        code: 'FORBIDDEN',
        message: 'Access denied: you do not have permission to manage this event.',
      });
    }

    res.status(200).json({
      success: true,
      event: { ...event.toJSON(), hasRegistrations: Boolean(await Registration.exists({ eventId: id })) },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/events/:id
 * Updates event details, status, form fields, or rubrics.
 */
router.patch(
  '/:id',
  doubleCsrfProtection,
  validateEvent(updateEventSchema),
  async (req, res, next) => {
    try {
      const { id } = req.params;

      if (!isValidObjectId(id)) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_ID',
          message: 'Invalid event identifier format.',
        });
      }

      const event = await Event.findById(id);

      if (!event) {
        return res.status(404).json({
          success: false,
          code: 'EVENT_NOT_FOUND',
          message: 'Event not found.',
        });
      }

      // Ownership check
      if (event.organizerId.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN',
          message: 'Access denied: you do not have permission to modify this event.',
        });
      }

      const updates = req.validatedData;
      if (event.judgingStartedAt && (updates.rubric !== undefined ||
        (updates.status !== undefined && !['published', 'completed'].includes(updates.status)))) {
        return res.status(409).json({ code: 'JUDGING_LOCKED', message: 'The rubric and judging workflow are locked.' });
      }
      if (updates.rubric) updates.rubric = prepareRubric(updates.rubric);
      const hasRegistrations = Boolean(await Registration.exists({ eventId: event._id }));
      if (hasRegistrations && updates.formSchema && !compatibleQuestions(event.formSchema, updates.formSchema)) {
        return res.status(409).json({
          code: 'FORM_HISTORY_LOCKED',
          message: 'Existing questions keep their types and choices once responses exist. New questions must be optional.',
        });
      }
      if (updates.capacity !== undefined && updates.capacity < await countActive(event._id)) {
        return res.status(409).json({
          code: 'CAPACITY_BELOW_REGISTRATIONS',
          message: 'Capacity cannot be lower than the number of active registrations.',
        });
      }
      const nextStatus = updates.status ?? event.status;
      if (nextStatus !== event.status && !statusTransitions[event.status]?.includes(nextStatus)) {
        return res.status(409).json({
          success: false,
          code: 'INVALID_EVENT_TRANSITION',
          message: `Event status cannot change from ${event.status} to ${nextStatus}.`,
        });
      }

      const editsForm = updates.formSchema !== undefined || updates.formDetails !== undefined;
      const changesForm = editsForm || updates.formPublished !== undefined;
      if (changesForm && statusTransitions[nextStatus].length === 0) {
        return res.status(409).json({
          success: false,
          code: 'FORM_CLOSED',
          message: 'Registration forms are read-only for completed or cancelled events.',
        });
      }

      if (updates.formPublished === true) {
        const form = updates.formSchema ?? event.toObject().formSchema;
        const result = registrationFormSchema.safeParse(form);
        if (!result.success) {
          return res.status(400).json({
            success: false,
            code: 'VALIDATION_ERROR',
            message: result.error.issues[0].message,
          });
        }
        if (result.data.some(({ type }) => type === 'file')) {
          return res.status(400).json({
            success: false,
            code: 'VALIDATION_ERROR',
            message: 'Change or remove legacy file fields before publishing.',
          });
        }
      } else if (editsForm) {
        // A schema edit needs an explicit publish action to retain publication.
        updates.formPublished = false;
      }

      if (updates.startDate || updates.endDate || updates.registrationDeadline) {
        const start = updates.startDate ?? event.startDate;
        const end = updates.endDate ?? event.endDate;
        const deadline = updates.registrationDeadline ?? event.registrationDeadline;
        if (end <= start || deadline > start) {
          return res.status(400).json({
            success: false,
            code: 'VALIDATION_ERROR',
            message: 'End time must follow the start, and the registration deadline must be on or before the start.',
          });
        }
      }

      Object.assign(event, updates);
      await event.save();

      res.status(200).json({
        success: true,
        event: { ...event.toJSON(), hasRegistrations },
      });
    } catch (error) {
      if (error instanceof RegistrationError) {
        return res.status(error.status).json({ code: error.code, message: error.message });
      }
      if (error instanceof mongoose.Error.VersionError) {
        return res.status(409).json({
          success: false,
          code: 'EVENT_CHANGED',
          message: 'This event changed while saving. Reload the workspace and try again.',
        });
      }
      next(error);
    }
  }
);

/**
 * DELETE /api/events/:id
 * Permanently deletes an event without registration history and releases one quota slot.
 */
router.delete('/:id', doubleCsrfProtection, async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_ID',
        message: 'Invalid event identifier format.',
      });
    }

    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        code: 'EVENT_NOT_FOUND',
        message: 'Event not found.',
      });
    }

    // Ownership check
    if (event.organizerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        code: 'FORBIDDEN',
        message: 'Access denied: you do not have permission to delete this event.',
      });
    }

    const organizerId = req.user._id;
    const result = await mongoose.connection.transaction(async (session) => {
      if (!(await lockQuota(organizerId, session))) return { forbidden: true };
      const deleted = await Event.findOneAndDelete({ _id: id, organizerId }).session(session);
      if (!deleted) return {};
      const hasCredentials = await Certificate.exists({ eventId: id }).session(session);
      if (!hasCredentials && await Registration.exists({ eventId: id }).session(session)) {
        throw new RegistrationError(409, 'EVENT_HAS_REGISTRATIONS', 'Events with registration history and no issued credentials cannot be permanently deleted.');
      }
      if (hasCredentials) {
        const required = ['publicId', 'recipientName', 'eventName', 'issuer', 'wording', 'verificationUrl'];
        const incomplete = await Certificate.exists({
          eventId: id,
          $or: [...required.map((field) => ({ [field]: { $in: [null, ''] } })),
            { eventDate: null }, { issuedAt: null }],
        }).session(session);
        if (incomplete) throw new RegistrationError(409, 'CREDENTIAL_RETENTION_REQUIRED', 'Repair incomplete credential snapshots before deleting this event.');
      }

      const used = await Event.countDocuments({ organizerId }).session(session);
      await saveLegacyCount(organizerId, used, session);
      return { quota: describeQuota(used) };
    });

    if (result.forbidden) {
      return res.status(403).json({
        success: false,
        code: 'FORBIDDEN',
        message: 'This organizer account cannot delete events.',
      });
    }
    if (!result.quota) {
      return res.status(404).json({
        success: false,
        code: 'EVENT_NOT_FOUND',
        message: 'Event not found.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Event permanently deleted and 1 quota slot released.',
      quota: result.quota,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
