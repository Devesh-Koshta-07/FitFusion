import { Router, Response } from 'express';
import { Exercise, WorkoutProgram, WorkoutSession } from '../models/Workout';
import { AuthRequest, authenticate, authorize } from '../middleware/auth';

const router = Router();

// ===== EXERCISES =====

// GET /api/v1/workouts/exercises
router.get('/exercises', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { muscle, category, search } = req.query;
    const query: any = {};
    if (muscle) query.targetMuscles = muscle;
    if (category) query.category = category;
    if (search) query.$text = { $search: search as string };
    const exercises = await Exercise.find(query).limit(100);
    res.json({ exercises });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// GET /api/v1/workouts/exercises/:id
router.get('/exercises/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const exercise = await Exercise.findById(req.params.id);
    if (!exercise) { res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Exercise not found', status: 404 } }); return; }
    res.json({ exercise });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// POST /api/v1/workouts/exercises (Admin/Trainer)
router.post('/exercises', authenticate, authorize('admin', 'trainer'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const exercise = await Exercise.create({ ...req.body, createdBy: req.user!.id });
    res.status(201).json({ exercise });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// PUT /api/v1/workouts/exercises/:id (Admin/Trainer)
router.put('/exercises/:id', authenticate, authorize('admin', 'trainer'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const exercise = await Exercise.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ exercise });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// DELETE /api/v1/workouts/exercises/:id (Admin)
router.delete('/exercises/:id', authenticate, authorize('admin'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await Exercise.findByIdAndDelete(req.params.id);
    res.json({ message: 'Exercise deleted' });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// ===== PROGRAMS =====

// GET /api/v1/workouts/programs
router.get('/programs', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const programs = await WorkoutProgram.find({
      $or: [{ isPublic: true }, { assignedTo: req.user!.id }, { createdBy: req.user!.id }]
    }).select('-weeks');
    res.json({ programs });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// GET /api/v1/workouts/programs/:id
router.get('/programs/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const program = await WorkoutProgram.findById(req.params.id).populate('weeks.days.exercises.exerciseId');
    if (!program) { res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Program not found', status: 404 } }); return; }
    res.json({ program });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// POST /api/v1/workouts/programs (Admin/Trainer)
router.post('/programs', authenticate, authorize('admin', 'trainer'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const program = await WorkoutProgram.create({ ...req.body, createdBy: req.user!.id });
    res.status(201).json({ program });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// ===== SESSIONS =====

// POST /api/v1/workouts/sessions (Start workout)
router.post('/sessions', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const session = await WorkoutSession.create({
      userId: req.user!.id, ...req.body, startedAt: new Date(),
    });
    res.status(201).json({ session });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// PATCH /api/v1/workouts/sessions/:id/log (Log a set)
router.patch('/sessions/:id/log', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const session = await WorkoutSession.findOne({ _id: req.params.id, userId: req.user!.id });
    if (!session) { res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Session not found', status: 404 } }); return; }

    session.setsLog.push({ ...req.body, completedAt: new Date() });
    session.totalVolume = session.setsLog.reduce((sum, s) => sum + (s.reps * s.weightKg), 0);
    await session.save();
    res.json({ session });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// PATCH /api/v1/workouts/sessions/:id/complete
router.patch('/sessions/:id/complete', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const session = await WorkoutSession.findOne({ _id: req.params.id, userId: req.user!.id });
    if (!session) { res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Session not found', status: 404 } }); return; }

    session.completedAt = new Date();
    session.durationMinutes = Math.round((session.completedAt.getTime() - session.startedAt.getTime()) / 60000);
    session.caloriesBurned = Math.round(session.durationMinutes * 7); // ~7 cal/min estimate
    await session.save();

    res.json({ session, summary: { duration: session.durationMinutes, volume: session.totalVolume, calories: session.caloriesBurned } });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// GET /api/v1/workouts/sessions/history
router.get('/sessions/history', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const sessions = await WorkoutSession.find({ userId: req.user!.id }).sort({ startedAt: -1 }).limit(50);
    res.json({ sessions });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

export default router;
