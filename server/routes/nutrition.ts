import { Router, Response } from 'express';
import { MealPlan, FoodLog, WaterLog, SupplementLog } from '../models/Nutrition';
import { AuthRequest, authenticate } from '../middleware/auth';
import { calculateMacros } from '../utils/macroCalculator';

const router = Router();

// POST /api/v1/nutrition/calculate-macros
router.post('/calculate-macros', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const macros = calculateMacros(req.body);
    res.json({ macros });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Calculation failed', status: 500 } }); }
});

// ===== MEAL PLANS =====

// GET /api/v1/nutrition/meal-plans
router.get('/meal-plans', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const plans = await MealPlan.find({ userId: req.user!.id }).sort({ createdAt: -1 });
    res.json({ plans });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// GET /api/v1/nutrition/meal-plans/active
router.get('/meal-plans/active', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const plan = await MealPlan.findOne({ userId: req.user!.id, isActive: true });
    res.json({ plan });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// POST /api/v1/nutrition/meal-plans (create manually or store AI-generated)
router.post('/meal-plans', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await MealPlan.updateMany({ userId: req.user!.id }, { isActive: false });
    const plan = await MealPlan.create({ ...req.body, userId: req.user!.id, isActive: true });
    res.status(201).json({ plan });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// ===== FOOD LOG =====

// GET /api/v1/nutrition/food-log?date=YYYY-MM-DD
router.get('/food-log', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const date = req.query.date ? new Date(req.query.date as string) : new Date();
    const dayStart = new Date(date); dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date); dayEnd.setHours(23, 59, 59, 999);

    const logs = await FoodLog.find({ userId: req.user!.id, date: { $gte: dayStart, $lte: dayEnd } });

    const totals = logs.reduce((acc, l) => ({
      calories: acc.calories + l.calories,
      protein: acc.protein + l.protein,
      carbs: acc.carbs + l.carbs,
      fat: acc.fat + l.fat,
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

    res.json({ logs, totals });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// POST /api/v1/nutrition/food-log
router.post('/food-log', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const log = await FoodLog.create({ ...req.body, userId: req.user!.id, date: req.body.date || new Date() });
    res.status(201).json({ log });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// DELETE /api/v1/nutrition/food-log/:id
router.delete('/food-log/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await FoodLog.findOneAndDelete({ _id: req.params.id, userId: req.user!.id });
    res.json({ message: 'Food log deleted' });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// ===== WATER LOG =====

// GET /api/v1/nutrition/water?date=YYYY-MM-DD
router.get('/water', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const date = req.query.date ? new Date(req.query.date as string) : new Date();
    const dayStart = new Date(date); dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date); dayEnd.setHours(23, 59, 59, 999);
    let log = await WaterLog.findOne({ userId: req.user!.id, date: { $gte: dayStart, $lte: dayEnd } });
    if (!log) log = await WaterLog.create({ userId: req.user!.id, date: dayStart, glasses: 0 });
    res.json({ water: log });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// PATCH /api/v1/nutrition/water
router.patch('/water', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const dayStart = new Date(); dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(); dayEnd.setHours(23, 59, 59, 999);
    const log = await WaterLog.findOneAndUpdate(
      { userId: req.user!.id, date: { $gte: dayStart, $lte: dayEnd } },
      { $inc: { glasses: req.body.increment || 1 } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    res.json({ water: log });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// ===== SUPPLEMENTS =====

// GET /api/v1/nutrition/supplements?date=YYYY-MM-DD
router.get('/supplements', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const date = req.query.date ? new Date(req.query.date as string) : new Date();
    const dayStart = new Date(date); dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(date); dayEnd.setHours(23, 59, 59, 999);
    const logs = await SupplementLog.find({ userId: req.user!.id, date: { $gte: dayStart, $lte: dayEnd } });
    res.json({ supplements: logs });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

// POST /api/v1/nutrition/supplements
router.post('/supplements', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const log = await SupplementLog.create({ ...req.body, userId: req.user!.id, date: req.body.date || new Date() });
    res.status(201).json({ supplement: log });
  } catch (error) { res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed', status: 500 } }); }
});

export default router;
