import { Router, Response } from 'express';
import User from '../models/User';
import { isDatabaseAvailable } from '../config/db';
import {
  findUserById as findDevStoreUserById,
  scheduleUserDeletion,
  updateUser as updateDevStoreUser,
} from '../services/devStore';
import { AuthRequest, authenticate } from '../middleware/auth';
import { serializeUser } from '../utils/auth';

const router = Router();

// GET /api/v1/me
router.get('/', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = isDatabaseAvailable()
      ? await User.findById(req.user!.id)
      : await findDevStoreUserById(req.user!.id);

    if (!user) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found', status: 404 } });
      return;
    }

    res.json(serializeUser(user));
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch profile', status: 500 } });
  }
});

// PATCH /api/v1/me
router.patch('/', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const allowedUpdates = [
      'firstName', 'lastName', 'phone', 'avatar', 'dateOfBirth', 'gender',
      'height', 'weight', 'bodyFatPercentage', 'fitnessGoal', 'experienceLevel',
      'trainingDaysPerWeek', 'equipmentAccess', 'dietaryPreference', 'allergies',
      'activityLevel', 'onboardingCompleted', 'fcmToken', 'dashboardWidgets',
      'themeAccent', 'darkMode',
    ] as const;

    const updates: Record<string, unknown> = {};
    for (const key of allowedUpdates) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    const user = isDatabaseAvailable()
      ? await User.findByIdAndUpdate(req.user!.id, updates, {
          new: true,
          runValidators: true,
        })
      : await updateDevStoreUser(req.user!.id, updates);

    if (!user) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found', status: 404 } });
      return;
    }

    res.json(serializeUser(user));
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to update profile', status: 500 } });
  }
});

// DELETE /api/v1/me
router.delete('/', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const deletionDate = new Date();
    deletionDate.setDate(deletionDate.getDate() + 30);

    if (isDatabaseAvailable()) {
      await User.findByIdAndUpdate(req.user!.id, {
        isActive: false,
        deletionScheduledAt: deletionDate,
      });
    } else {
      await scheduleUserDeletion(req.user!.id, deletionDate);
    }

    res.json({ message: 'Account scheduled for deletion in 30 days', deletionDate });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to delete account', status: 500 } });
  }
});

// GET /api/v1/me/export
router.get('/export', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = isDatabaseAvailable()
      ? await User.findById(req.user!.id)
      : await findDevStoreUserById(req.user!.id);

    res.json({
      message: 'Data export initiated. You will receive a download link within 72 hours.',
      user,
    });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Export failed', status: 500 } });
  }
});

export default router;
