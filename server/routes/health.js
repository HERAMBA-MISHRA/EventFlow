import express from 'express';
import { isDBConnected } from '../config/db.js';

const router = express.Router();

/**
 * GET /api/health or /api/health/db
 * Checks MongoDB Atlas connection health.
 *
 * Success (200):
 * {
 *   "success": true,
 *   "database": "connected"
 * }
 *
 * Disconnected (503):
 * {
 *   "success": false,
 *   "database": "disconnected",
 *   "message": "Database is not connected"
 * }
 */
router.get(['/', '/db'], (req, res) => {
  if (isDBConnected()) {
    return res.status(200).json({
      success: true,
      database: 'connected',
    });
  }

  return res.status(503).json({
    success: false,
    database: 'disconnected',
    message: 'Database is not connected',
  });
});

export default router;

