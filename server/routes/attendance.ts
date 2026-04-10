import { Router, Response } from 'express';
import Attendance from '../models/Attendance';
import { Membership } from '../models/Membership';
import User from '../models/User';
import { isDatabaseAvailable } from '../config/db';
import {
  createAttendanceRecord as createLocalAttendanceRecord,
  getAdminAttendanceData as getLocalAdminAttendanceData,
  getAttendanceHistory as getLocalAttendanceHistory,
  getMembershipForUser as getLocalMembershipForUser,
} from '../services/localData';
import { findUserById as findLocalUserById, listMembers as listLocalMembers } from '../services/devStore';
import { AuthRequest, authenticate, authorize } from '../middleware/auth';
import { generateQRPayload, validateQRToken } from '../services/totpService';
import { haversineDistance } from '../utils/haversine';

const router = Router();

async function ensureActiveMembership(userId: string) {
  if (!isDatabaseAvailable()) {
    const { membership } = await getLocalMembershipForUser(userId);
    return membership && ['active', 'trial'].includes(membership.status);
  }

  const membership = await Membership.findOne({
    userId,
    status: { $in: ['active', 'trial'] },
    endDate: { $gte: new Date() },
  }).sort({ createdAt: -1 });

  return Boolean(membership);
}

function formatAttendance(record: any) {
  return {
    _id: String(record._id),
    userId: typeof record.userId === 'object' ? String(record.userId._id || record.userId.id) : String(record.userId),
    checkedInAt: record.checkedInAt instanceof Date ? record.checkedInAt.toISOString() : record.checkedInAt,
    method: record.method,
    deviceLat: record.deviceLat,
    deviceLng: record.deviceLng,
    isFlagged: Boolean(record.isFlagged),
    flagReason: record.flagReason,
    qrToken: record.qrToken,
    user:
      typeof record.user === 'object' && record.user
        ? record.user
        : typeof record.userId === 'object'
          ? {
              id: String(record.userId._id || record.userId.id),
              firstName: record.userId.firstName,
              lastName: record.userId.lastName,
              email: record.userId.email,
            }
          : null,
  };
}

// GET /api/v1/attendance/qr/current (Gym display screen)
router.get('/qr/current', authenticate, authorize('admin', 'trainer'), async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const gymId = 'fitusion_main';
    const qrPayload = generateQRPayload(gymId);
    res.json({ qr_token: qrPayload, expires_in: 30 });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'QR generation failed', status: 500 } });
  }
});

// POST /api/v1/attendance/manual
router.post('/manual', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const hasMembership = await ensureActiveMembership(req.user!.id);
    if (!hasMembership) {
      res.status(403).json({
        error: {
          code: 'MEMBERSHIP_REQUIRED',
          message: 'Activate a membership before recording attendance.',
          status: 403,
        },
      });
      return;
    }

    if (!isDatabaseAvailable()) {
      const attendance = await createLocalAttendanceRecord({ userId: req.user!.id, method: 'manual' });
      res.json({ success: true, attendance: formatAttendance(attendance), checked_in_at: attendance.checkedInAt, flagged: false });
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const existingCheckin = await Attendance.findOne({ userId: req.user!.id, checkedInAt: { $gte: today, $lt: tomorrow } });
    if (existingCheckin) {
      res.status(409).json({ error: { code: 'ALREADY_CHECKED_IN', message: 'Already checked in today', status: 409 } });
      return;
    }

    const attendance = await Attendance.create({ userId: req.user!.id, method: 'manual' });
    res.json({ success: true, attendance: formatAttendance(attendance), checked_in_at: attendance.checkedInAt, flagged: false });
  } catch (error) {
    if (error instanceof Error && error.message === 'ALREADY_CHECKED_IN') {
      res.status(409).json({ error: { code: 'ALREADY_CHECKED_IN', message: 'Already checked in today', status: 409 } });
      return;
    }

    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Check-in failed', status: 500 } });
  }
});

// POST /api/v1/attendance/checkin
router.post('/checkin', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const hasMembership = await ensureActiveMembership(req.user!.id);
    if (!hasMembership) {
      res.status(403).json({
        error: { code: 'MEMBERSHIP_REQUIRED', message: 'Activate a membership before checking in.', status: 403 },
      });
      return;
    }

    const { qr_token, device_lat, device_lng } = req.body;
    let isFlagged = false;
    let flagReason = '';

    const validation = validateQRToken(qr_token);
    if (!validation.valid) {
      res.status(400).json({ error: { code: 'INVALID_QR', message: `QR validation failed: ${validation.reason}`, status: 400 } });
      return;
    }

    if (device_lat && device_lng) {
      const distance = haversineDistance(
        device_lat,
        device_lng,
        parseFloat(process.env.GYM_GPS_LAT || '0'),
        parseFloat(process.env.GYM_GPS_LNG || '0'),
      );
      const radius = parseInt(process.env.GYM_GEOFENCE_RADIUS_METERS || '100', 10);
      if (distance > radius) {
        isFlagged = true;
        flagReason = 'outside_geofence';
      }
    }

    if (!isDatabaseAvailable()) {
      const attendance = await createLocalAttendanceRecord({
        userId: req.user!.id,
        method: 'qr_scan',
        deviceLat: device_lat,
        deviceLng: device_lng,
        isFlagged,
        flagReason,
        qrToken: validation.code,
      });
      res.json({ success: true, attendance: formatAttendance(attendance), checked_in_at: attendance.checkedInAt, flagged: isFlagged });
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const existingCheckin = await Attendance.findOne({ userId: req.user!.id, checkedInAt: { $gte: today, $lt: tomorrow } });
    if (existingCheckin) {
      res.status(409).json({ error: { code: 'ALREADY_CHECKED_IN', message: 'Already checked in today', status: 409 } });
      return;
    }

    const attendance = await Attendance.create({
      userId: req.user!.id,
      method: 'qr_scan',
      deviceLat: device_lat,
      deviceLng: device_lng,
      isFlagged,
      flagReason,
      qrToken: validation.code,
    });

    res.json({ success: true, attendance: formatAttendance(attendance), checked_in_at: attendance.checkedInAt, flagged: isFlagged });
  } catch (error) {
    if (error instanceof Error && error.message === 'ALREADY_CHECKED_IN') {
      res.status(409).json({ error: { code: 'ALREADY_CHECKED_IN', message: 'Already checked in today', status: 409 } });
      return;
    }

    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Check-in failed', status: 500 } });
  }
});

// GET /api/v1/attendance/history
router.get('/history', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const month = req.query.month ? parseInt(req.query.month as string, 10) : undefined;
    const year = req.query.year ? parseInt(req.query.year as string, 10) : undefined;

    if (!isDatabaseAvailable()) {
      const history = await getLocalAttendanceHistory(req.user!.id, { month, year });
      res.json({
        history: history.history.map((entry) => formatAttendance(entry)),
        streak: history.streak,
        totalThisMonth: history.totalThisMonth,
      });
      return;
    }

    const query: any = { userId: req.user!.id };
    if (month && year) {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0);
      query.checkedInAt = { $gte: start, $lte: end };
    }

    const history = await Attendance.find(query).sort({ checkedInAt: -1 }).limit(100);
    const allAttendance = await Attendance.find({ userId: req.user!.id }).sort({ checkedInAt: -1 });
    let streak = 0;
    const cursor = new Date();
    cursor.setHours(0, 0, 0, 0);

    for (const entry of allAttendance) {
      const date = new Date(entry.checkedInAt);
      date.setHours(0, 0, 0, 0);

      if (date.getTime() === cursor.getTime()) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
        continue;
      }

      if (date.getTime() < cursor.getTime()) {
        break;
      }
    }

    res.json({ history: history.map((entry) => formatAttendance(entry)), streak, totalThisMonth: history.length });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch history', status: 500 } });
  }
});

// GET /api/v1/attendance/admin (Admin view)
router.get('/admin', authenticate, authorize('admin'), async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!isDatabaseAvailable()) {
      const localMembers = await listLocalMembers({ page: 1, limit: 500 });
      const adminUser = await findLocalUserById(_req.user!.id);
      const users = [
        ...(adminUser ? [{ _id: adminUser._id, firstName: adminUser.firstName, lastName: adminUser.lastName, email: adminUser.email }] : []),
        ...localMembers.members.map((member) => ({
          _id: member._id,
          firstName: member.firstName,
          lastName: member.lastName,
          email: member.email,
        })),
      ];

      res.json(await getLocalAdminAttendanceData(users, 100));
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayAttendance = await Attendance.find({ checkedInAt: { $gte: today, $lt: tomorrow } })
      .populate('userId', 'firstName lastName email')
      .sort({ checkedInAt: -1 });
    const recentAttendance = await Attendance.find({})
      .populate('userId', 'firstName lastName email')
      .sort({ checkedInAt: -1 })
      .limit(100);
    const flagged = recentAttendance.filter((entry) => entry.isFlagged);
    const totalRecords = await Attendance.countDocuments({});
    void User;

    res.json({
      todayCount: todayAttendance.length,
      totalRecords,
      todayAttendance: todayAttendance.map((entry) => formatAttendance(entry)),
      recentAttendance: recentAttendance.map((entry) => formatAttendance(entry)),
      flaggedCheckins: flagged.map((entry) => formatAttendance(entry)),
    });
  } catch (_error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch attendance data', status: 500 } });
  }
});

export default router;
