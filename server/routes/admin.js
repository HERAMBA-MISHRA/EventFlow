import express from 'express';
import { mountCredentialAdmin } from './adminCredentials.js';
import mongoose from 'mongoose';
import Organizer from '../models/Organizer.js';
import Event, { EVENT_QUOTA_LIMIT } from '../models/Event.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { doubleCsrfProtection } from '../middleware/csrf.js';
import { updateOrganizerStatusSchema, validateAdminBody } from '../validators/admin.js';

const router = express.Router();

// Every endpoint in this router requires an authenticated administrator session
router.use(requireAuth);
router.use(requireRole('admin'));
mountCredentialAdmin(router);

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

/**
 * Helper to serialize an organizer record safely (never exposes passwordHash).
 */
const formatSafeOrganizer = (doc, eventCount) => ({
  id: doc._id.toString(),
  name: doc.name,
  email: doc.email,
  role: doc.role,
  status: doc.status || 'active',
  suspendedAt: doc.suspendedAt || null,
  suspensionReason: doc.suspensionReason || null,
  eventCount,
  eventLimit: EVENT_QUOTA_LIMIT,
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
});

const countOwnedEvents = async (accounts) => {
  const counts = await Event.aggregate([
    { $match: { organizerId: { $in: accounts.map(({ _id }) => _id) } } },
    { $group: { _id: '$organizerId', count: { $sum: 1 } } },
  ]);
  return new Map(counts.map(({ _id, count }) => [_id.toString(), count]));
};

/**
 * Helper to serialize an event record with populated organizer metadata for read-only monitoring.
 */
const formatAdminEvent = (doc) => {
  const org = doc.organizerId && typeof doc.organizerId === 'object' ? doc.organizerId : null;
  return {
    id: doc._id.toString(),
    title: doc.title,
    slug: doc.slug,
    type: doc.type,
    description: doc.description,
    startDate: doc.startDate,
    endDate: doc.endDate,
    registrationDeadline: doc.registrationDeadline,
    locationType: doc.locationType,
    venueOrLink: doc.venueOrLink,
    capacity: doc.capacity,
    status: doc.status,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    organizer: org
      ? {
          id: org._id.toString(),
          name: org.name,
          email: org.email,
          status: org.status || 'active',
        }
      : null,
  };
};

/**
 * GET /api/admin/overview
 * Returns real, non-fabricated platform metrics directly from MongoDB Atlas.
 */
router.get('/overview', async (req, res, next) => {
  try {
    const [
      totalOrganizers,
      activeOrganizers,
      suspendedOrganizers,
      totalParticipants,
      totalAdmins,
      totalEvents,
      activeEvents,
      draftEvents,
      completedEvents,
      cancelledEvents,
      recentAccounts,
      recentEventDocs,
    ] = await Promise.all([
      Organizer.countDocuments({ role: 'organizer' }),
      Organizer.countDocuments({ role: 'organizer', status: { $ne: 'suspended' } }),
      Organizer.countDocuments({ role: 'organizer', status: 'suspended' }),
      Organizer.countDocuments({ role: 'participant' }),
      Organizer.countDocuments({ role: 'admin' }),
      Event.countDocuments(),
      Event.countDocuments({ status: 'published' }),
      Event.countDocuments({ status: 'draft' }),
      Event.countDocuments({ status: 'completed' }),
      Event.countDocuments({ status: 'cancelled' }),
      Organizer.find({}, 'name email role status createdAt')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Event.find({})
        .populate('organizerId', 'name email status')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const totalUsers = totalOrganizers + totalParticipants + totalAdmins;

    const recentCounts = await countOwnedEvents(recentAccounts);
    const auditLog = recentAccounts.map((account) => ({
      id: account._id.toString(),
      name: account.name,
      email: account.email,
      role: account.role,
      status: account.status || 'active',
      eventCount: recentCounts.get(account._id.toString()) ?? 0,
      createdAt: account.createdAt,
    }));

    const recentEvents = recentEventDocs.map(formatAdminEvent);

    return res.status(200).json({
      success: true,
      metrics: {
        totalUsers,
        totalOrganizers,
        activeOrganizers,
        suspendedOrganizers,
        totalParticipants,
        totalAdmins,
        totalEvents,
        activeEvents,
        draftEvents,
        completedEvents,
        cancelledEvents,
        eventQuotaLimit: EVENT_QUOTA_LIMIT,
      },
      auditLog,
      recentEvents,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/admin/organizers
 * Lists organizer accounts with optional search (name/email) and status filter.
 */
router.get('/organizers', async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : 'all';

    const query = { role: 'organizer' };

    if (status === 'active') {
      query.status = { $ne: 'suspended' };
    } else if (status === 'suspended') {
      query.status = 'suspended';
    }

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [{ name: regex }, { email: regex }];
    }

    const organizers = await Organizer.find(
      query,
      'name email role status suspendedAt suspensionReason createdAt updatedAt'
    )
      .sort({ createdAt: -1 })
      .lean();
    const counts = await countOwnedEvents(organizers);

    return res.status(200).json({
      success: true,
      organizers: organizers.map((organizer) => formatSafeOrganizer(
        organizer,
        counts.get(organizer._id.toString()) ?? 0
      )),
      quotaLimit: EVENT_QUOTA_LIMIT,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/admin/organizers/:id
 * Returns detailed organizer account information along with their created events.
 */
router.get('/organizers/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_ID',
        message: 'Invalid organizer identifier format.',
      });
    }

    const organizer = await Organizer.findOne(
      { _id: id, role: 'organizer' },
      'name email role status suspendedAt suspensionReason createdAt updatedAt'
    ).lean();

    if (!organizer) {
      return res.status(404).json({
        success: false,
        code: 'ORGANIZER_NOT_FOUND',
        message: 'Organizer account not found.',
      });
    }

    const events = await Event.find({ organizerId: id })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      organizer: formatSafeOrganizer(organizer, events.length),
      events: events.map((ev) => ({
        id: ev._id.toString(),
        title: ev.title,
        slug: ev.slug,
        type: ev.type,
        status: ev.status,
        startDate: ev.startDate,
        endDate: ev.endDate,
        capacity: ev.capacity,
        locationType: ev.locationType,
        createdAt: ev.createdAt,
      })),
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/admin/organizers/:id/status
 * Activates or suspends an organizer account.
 * Suspended organizers are immediately blocked from all protected endpoints.
 */
router.patch(
  '/organizers/:id/status',
  doubleCsrfProtection,
  validateAdminBody(updateOrganizerStatusSchema),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      if (!isValidObjectId(id)) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_ID',
          message: 'Invalid organizer identifier format.',
        });
      }

      if (id === req.user._id.toString()) {
        return res.status(400).json({
          success: false,
          code: 'SELF_MODIFICATION_FORBIDDEN',
          message: 'Administrators cannot modify their own account status.',
        });
      }

      const organizer = await Organizer.findOne({ _id: id, role: 'organizer' });
      if (!organizer) {
        return res.status(404).json({
          success: false,
          code: 'ORGANIZER_NOT_FOUND',
          message: 'Organizer account not found.',
        });
      }

      const { status, reason } = req.validatedBody;
      organizer.status = status;

      if (status === 'suspended') {
        organizer.suspendedAt = new Date();
        organizer.suspensionReason = reason || 'Suspended by platform administrator';
        organizer.sessionVersion = (organizer.sessionVersion ?? 0) + 1;
      } else {
        organizer.suspendedAt = null;
        organizer.suspensionReason = null;
      }

      await organizer.save();

      // Best-effort cleanup of active sessions in MongoStore when suspending
      if (status === 'suspended') {
        try {
          await mongoose.connection
            .collection('sessions')
            .deleteMany({ session: { $regex: `"userId":"${organizer._id.toString()}"` } });
        } catch {
          // requireAuth also enforces status === 'suspended' fail-closed on every request
        }
      }

      return res.status(200).json({
        success: true,
        message:
          status === 'suspended'
            ? `Organizer "${organizer.name}" has been suspended.`
            : `Organizer "${organizer.name}" has been reactivated.`,
        organizer: formatSafeOrganizer(organizer, await Event.countDocuments({ organizerId: organizer._id })),
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * GET /api/admin/events
 * Read-only platform-wide event monitoring endpoint with search, status, and type filters.
 */
router.get('/events', async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : 'all';
    const type = typeof req.query.type === 'string' ? req.query.type.trim() : 'all';

    const query = {};

    if (status !== 'all' && ['draft', 'published', 'completed', 'cancelled'].includes(status)) {
      query.status = status;
    }

    if (
      type !== 'all' &&
      ['Hackathon', 'Coding Contest', 'Pitching Competition', 'Workshop / Session', 'Other'].includes(type)
    ) {
      query.type = type;
    }

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [{ title: regex }, { venueOrLink: regex }];
    }

    const events = await Event.find(query)
      .populate('organizerId', 'name email status')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      events: events.map(formatAdminEvent),
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/admin/events/:id
 * Read-only event detail inspection for platform monitoring.
 */
router.get('/events/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_ID',
        message: 'Invalid event identifier format.',
      });
    }

    const event = await Event.findById(id)
      .populate('organizerId', 'name email status')
      .lean();

    if (!event) {
      return res.status(404).json({
        success: false,
        code: 'EVENT_NOT_FOUND',
        message: 'Event not found.',
      });
    }

    return res.status(200).json({
      success: true,
      event: formatAdminEvent(event),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
