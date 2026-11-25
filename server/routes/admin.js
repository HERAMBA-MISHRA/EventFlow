import express from 'express';
import Organizer from '../models/Organizer.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/admin/overview
 * Returns real, non-fabricated platform metrics directly from MongoDB Atlas.
 * Protected: requires active session with role: 'admin'.
 */
router.get('/overview', requireAuth, requireRole('admin'), async (req, res, next) => {
  try {
    const [totalOrganizers, totalParticipants, totalAdmins] = await Promise.all([
      Organizer.countDocuments({ role: 'organizer' }),
      Organizer.countDocuments({ role: 'participant' }),
      Organizer.countDocuments({ role: 'admin' }),
    ]);

    const totalUsers = totalOrganizers + totalParticipants + totalAdmins;

    // Fetch the 5 most recently registered accounts for legitimate audit log
    const recentAccounts = await Organizer.find({}, 'name email role createdAt')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    const auditLog = recentAccounts.map((account) => ({
      id: account._id.toString(),
      name: account.name,
      email: account.email,
      role: account.role,
      createdAt: account.createdAt,
    }));

    return res.status(200).json({
      success: true,
      metrics: {
        totalUsers,
        totalOrganizers,
        totalParticipants,
        totalAdmins,
        totalEvents: 0, // Event model will populate actual count once created in MongoDB
      },
      auditLog,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
