import { Router, Response } from 'express';
import { ProgressPhoto, BodyMeasurement, ClassSchedule, PTSession, Challenge, Badge, Announcement } from '../models/Others';
import { AuthRequest, authenticate, authorize } from '../middleware/auth';

const router = Router();

// ===== PROGRESS PHOTOS =====

router.get('/photos', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const photos = await ProgressPhoto.find({ userId: req.user!.id }).sort({ date: -1 });
    res.json({ photos });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

router.post('/photos', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const photo = await ProgressPhoto.create({ ...req.body, userId: req.user!.id });
    res.status(201).json({ photo });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

router.delete('/photos/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ProgressPhoto.findOneAndDelete({ _id: req.params.id, userId: req.user!.id });
    res.json({ message: 'Photo deleted' });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// ===== BODY MEASUREMENTS =====

router.get('/measurements', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const measurements = await BodyMeasurement.find({ userId: req.user!.id }).sort({ date: -1 }).limit(50);
    res.json({ measurements });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

router.post('/measurements', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const measurement = await BodyMeasurement.create({ ...req.body, userId: req.user!.id });
    res.status(201).json({ measurement });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// ===== CLASSES =====

router.get('/classes', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const classes = await ClassSchedule.find({ startTime: { $gte: new Date() } }).populate('instructorId', 'firstName lastName').sort({ startTime: 1 });
    res.json({ classes });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

router.post('/classes', authenticate, authorize('admin', 'trainer'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const cls = await ClassSchedule.create(req.body);
    res.status(201).json({ class: cls });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

router.post('/classes/:id/book', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const cls = await ClassSchedule.findById(req.params.id);
    if (!cls) { res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Class not found', status: 404 } }); return; }
    if (cls.enrolledMembers.length >= cls.maxCapacity) {
      cls.waitlist.push(req.user!.id as any);
      await cls.save();
      res.json({ message: 'Added to waitlist', position: cls.waitlist.length });
      return;
    }
    cls.enrolledMembers.push(req.user!.id as any);
    await cls.save();
    res.json({ message: 'Booked successfully', spotsRemaining: cls.maxCapacity - cls.enrolledMembers.length });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

router.post('/classes/:id/cancel', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ClassSchedule.findByIdAndUpdate(req.params.id, {
      $pull: { enrolledMembers: req.user!.id, waitlist: req.user!.id }
    });
    res.json({ message: 'Booking cancelled' });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// ===== PT SESSIONS =====

router.get('/pt-sessions', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const query = req.user!.role === 'trainer' ? { trainerId: req.user!.id } : { memberId: req.user!.id };
    const sessions = await PTSession.find(query).populate('trainerId memberId', 'firstName lastName').sort({ date: -1 });
    res.json({ sessions });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

router.post('/pt-sessions', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const session = await PTSession.create({ ...req.body, memberId: req.user!.id });
    res.status(201).json({ session });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// ===== CHALLENGES =====

router.get('/challenges', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const challenges = await Challenge.find({ isActive: true }).sort({ endDate: 1 });
    res.json({ challenges });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

router.post('/challenges', authenticate, authorize('admin'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const challenge = await Challenge.create({ ...req.body, createdBy: req.user!.id });
    res.status(201).json({ challenge });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

router.post('/challenges/:id/join', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await Challenge.findByIdAndUpdate(req.params.id, {
      $addToSet: { participants: { userId: req.user!.id, progress: 0 } }
    });
    res.json({ message: 'Joined challenge' });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

router.patch('/challenges/:id/progress', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await Challenge.findOneAndUpdate(
      { _id: req.params.id, 'participants.userId': req.user!.id },
      { $set: { 'participants.$.progress': req.body.progress } }
    );
    res.json({ message: 'Progress updated' });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// ===== BADGES =====

router.get('/badges', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const badges = await Badge.find({ userId: req.user!.id }).sort({ earnedAt: -1 });
    res.json({ badges });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// ===== ANNOUNCEMENTS =====

router.get('/announcements', authenticate, async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const announcements = await Announcement.find({ isActive: true }).sort({ createdAt: -1 }).limit(10);
    res.json({ announcements });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

router.post('/announcements', authenticate, authorize('admin'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const announcement = await Announcement.create({ ...req.body, createdBy: req.user!.id });
    res.status(201).json({ announcement });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

export default router;
