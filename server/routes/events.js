import express from 'express';
import mongoose from 'mongoose';
import Event from '../models/Event.js';
import Organizer from '../models/Organizer.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { doubleCsrfProtection } from '../middleware/csrf.js';
import {
  createEventSchema,
  updateEventSchema,
  validateEvent,
} from '../validators/event.js';

const router = express.Router();

// All routes in this router require authentication and organizer role
router.use(requireAuth);
router.use(requireRole('organizer'));

/**
 * Helper to validate MongoDB ObjectId
 */
const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

/**
 * GET /api/events
 * Returns all events created by the logged-in organizer and current quota usage.
 */
router.get('/', async (req, res, next) => {
  try {
    const organizer = await Organizer.findById(req.user._id).select('eventCount');
    const eventCount = organizer ? organizer.eventCount : 0;

    const events = await Event.find({ organizerId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      events,
      quota: {
        used: eventCount,
        max: 5,
        remaining: Math.max(0, 5 - eventCount),
      },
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
    let reserved = false;
    try {
      // 1. Concurrency-safe atomic quota reservation
      const organizer = await Organizer.findOneAndUpdate(
        { _id: req.user._id, role: 'organizer', eventCount: { $lt: 5 } },
        { $inc: { eventCount: 1 } },
        { returnDocument: 'after' }
      );

      if (!organizer) {
        return res.status(409).json({
          success: false,
          code: 'EVENT_LIMIT_REACHED',
          message:
            'Organizers are strictly limited to a maximum of 5 events. Please delete an existing event to free up a slot.',
        });
      }

      reserved = true;

      // 2. Generate slug
      const slug = Event.generateSlug(req.validatedData.title);

      // 3. Persist Event
      const event = await Event.create({
        ...req.validatedData,
        slug,
        organizerId: req.user._id,
      });

      res.status(201).json({
        success: true,
        event,
        quota: {
          used: organizer.eventCount,
          max: 5,
          remaining: Math.max(0, 5 - organizer.eventCount),
        },
      });
    } catch (error) {
      // Rollback reservation if database save failed
      if (reserved) {
        try {
          await Organizer.findByIdAndUpdate(req.user._id, { $inc: { eventCount: -1 } });
        } catch (rollbackErr) {
          console.error('[Event Creation] Rollback failed:', rollbackErr.message);
        }
      }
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
      event,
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

      // Apply validated updates
      Object.assign(event, req.validatedData);
      await event.save();

      res.status(200).json({
        success: true,
        event,
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * DELETE /api/events/:id
 * Permanently deletes an event, cascades cleanup, and releases 1 quota slot.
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

    // Cascade deletion of event
    await Event.findByIdAndDelete(id);

    // Atomically release 1 quota slot
    const updatedOrganizer = await Organizer.findByIdAndUpdate(
      req.user._id,
      { $inc: { eventCount: -1 } },
      { returnDocument: 'after' }
    );

    const newCount = updatedOrganizer ? Math.max(0, updatedOrganizer.eventCount) : 0;

    res.status(200).json({
      success: true,
      message: 'Event permanently deleted and 1 quota slot released.',
      quota: {
        used: newCount,
        max: 5,
        remaining: Math.max(0, 5 - newCount),
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
