import { Router, Response } from 'express';
import { MealPlan } from '../models/Nutrition';
import User from '../models/User';
import { AuthRequest, authenticate } from '../middleware/auth';
import { calculateMacros } from '../utils/macroCalculator';
import { isDatabaseAvailable } from '../config/db';
import { findUserById as findLocalUserById } from '../services/devStore';
import {
  chatWithCoach,
  generateDreamPhysiquePlanWithAI,
  generateMealPlanWithAI,
  getActiveAIProvider,
  isAIConfigured,
  type AIProvider,
} from '../services/nvidiaAI';

const router = Router();

type SupportedGoal = 'cut' | 'bulk' | 'maintain';
type SupportedGender = 'male' | 'female';
type MovementPattern = 'squat' | 'hinge' | 'push' | 'pull' | 'lunge' | 'core';

interface ExerciseDemo {
  name: string;
  focus: string;
  formCue: string;
  movementPattern: MovementPattern;
  whyItHelps: string;
}

function getAgeFromDate(dateValue: Date | string | undefined) {
  if (!dateValue) {
    return 25;
  }

  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) {
    return 25;
  }

  return Math.max(
    16,
    Math.floor((Date.now() - parsed.getTime()) / (365.25 * 24 * 60 * 60 * 1000)),
  );
}

async function loadUserRecord(userId: string) {
  if (isDatabaseAvailable()) {
    return User.findById(userId);
  }

  return findLocalUserById(userId);
}

function fallbackCoachReply(prompt: string) {
  const trimmed = prompt.trim();
  if (!trimmed) {
    return 'Tell me your goal and current training schedule, and I will build your next 7-day action plan.';
  }

  return `Here is a practical next step based on your message:\n\n1) Set one clear target for this week.\n2) Train 4 focused sessions with progressive overload.\n3) Keep protein high and track consistency daily.\n\nIf you share your current weight, body-fat estimate, and training days, I can personalize this further.`;
}

const FALLBACK_DEMOS: ExerciseDemo[] = [
  {
    name: 'Goblet Squat',
    focus: 'Leg strength and posture',
    formCue: 'Keep chest tall and knees tracking your toes.',
    movementPattern: 'squat',
    whyItHelps: 'Builds lower-body strength and overall athletic base.',
  },
  {
    name: 'Romanian Deadlift',
    focus: 'Posterior-chain development',
    formCue: 'Hinge from hips with a neutral spine and soft knees.',
    movementPattern: 'hinge',
    whyItHelps: 'Targets glutes and hamstrings for a stronger physique.',
  },
  {
    name: 'Incline Push-Up',
    focus: 'Upper-body pressing',
    formCue: 'Keep body in one line and lower under control.',
    movementPattern: 'push',
    whyItHelps: 'Improves chest, shoulder, and triceps strength safely.',
  },
  {
    name: 'One-Arm Dumbbell Row',
    focus: 'Upper-back strength',
    formCue: 'Pull elbow to hip while keeping torso stable.',
    movementPattern: 'pull',
    whyItHelps: 'Improves posture and upper-back thickness.',
  },
  {
    name: 'Reverse Lunge',
    focus: 'Single-leg control',
    formCue: 'Step back softly and drive through front heel.',
    movementPattern: 'lunge',
    whyItHelps: 'Builds balance, glute strength, and athletic coordination.',
  },
  {
    name: 'Dead Bug',
    focus: 'Core stability',
    formCue: 'Keep lower back gently pressed down while moving limbs.',
    movementPattern: 'core',
    whyItHelps: 'Strengthens core control for safer lifting mechanics.',
  },
];

function normalizeMovementPattern(pattern: unknown): MovementPattern {
  const normalized = String(pattern || '').toLowerCase();
  if (normalized === 'hinge') return 'hinge';
  if (normalized === 'push') return 'push';
  if (normalized === 'pull') return 'pull';
  if (normalized === 'lunge') return 'lunge';
  if (normalized === 'core') return 'core';
  return 'squat';
}

function normalizeExerciseDemos(value: unknown) {
  if (!Array.isArray(value) || value.length === 0) {
    return FALLBACK_DEMOS;
  }

  const demos = value
    .slice(0, 6)
    .map((entry) => {
      if (!entry || typeof entry !== 'object') {
        return null;
      }

      const candidate = entry as Partial<ExerciseDemo>;
      const name = String(candidate.name || '').trim();
      if (!name) {
        return null;
      }

      return {
        name,
        focus: String(candidate.focus || 'Technique and progression').slice(0, 140),
        formCue: String(candidate.formCue || 'Move with control and maintain stable posture.').slice(0, 180),
        movementPattern: normalizeMovementPattern(candidate.movementPattern),
        whyItHelps: String(candidate.whyItHelps || 'Supports the physique goal through consistent training.').slice(
          0,
          200,
        ),
      } satisfies ExerciseDemo;
    })
    .filter((entry): entry is ExerciseDemo => Boolean(entry));

  if (demos.length === 0) {
    return FALLBACK_DEMOS;
  }

  return demos;
}

function generateSampleMealPlan(
  macros: { dailyCalories: number; proteinG: number; carbsG: number; fatG: number },
  dietPref: string,
  mealsPerDay: number,
) {
  const isVeg = dietPref === 'vegetarian' || dietPref === 'vegan' || dietPref === 'jain';
  const calPerMeal = Math.round(macros.dailyCalories / mealsPerDay);

  const vegMeals = {
    breakfast: [
      { name: 'Masala oats with toasted seeds', macros: { calories: calPerMeal, protein: 18, carbs: 45, fat: 12 }, prepTimeMin: 10 },
      { name: 'Poha with peanuts and lemon', macros: { calories: calPerMeal, protein: 14, carbs: 52, fat: 10 }, prepTimeMin: 15 },
    ],
    lunch: [
      { name: 'Rajma rice bowl with cucumber raita', macros: { calories: calPerMeal, protein: 22, carbs: 65, fat: 8 }, prepTimeMin: 25 },
      { name: 'Paneer bhurji with multigrain roti', macros: { calories: calPerMeal, protein: 28, carbs: 48, fat: 18 }, prepTimeMin: 20 },
    ],
    dinner: [
      { name: 'Dal tadka with brown rice', macros: { calories: calPerMeal, protein: 20, carbs: 55, fat: 10 }, prepTimeMin: 20 },
      { name: 'Palak paneer with roti', macros: { calories: calPerMeal, protein: 24, carbs: 42, fat: 16 }, prepTimeMin: 25 },
    ],
    snack: [
      { name: 'Greek yogurt with almonds', macros: { calories: Math.round(calPerMeal * 0.5), protein: 15, carbs: 12, fat: 8 }, prepTimeMin: 2 },
      { name: 'Banana protein smoothie', macros: { calories: Math.round(calPerMeal * 0.5), protein: 24, carbs: 30, fat: 5 }, prepTimeMin: 5 },
    ],
  };

  const nonVegMeals = {
    breakfast: [
      { name: 'Egg bhurji with sourdough toast', macros: { calories: calPerMeal, protein: 24, carbs: 35, fat: 14 }, prepTimeMin: 10 },
      { name: 'Chicken sandwich with fruit', macros: { calories: calPerMeal, protein: 30, carbs: 40, fat: 12 }, prepTimeMin: 12 },
    ],
    lunch: [
      { name: 'Chicken curry with rice', macros: { calories: calPerMeal, protein: 35, carbs: 55, fat: 12 }, prepTimeMin: 25 },
      { name: 'Fish tikka with dal and roti', macros: { calories: calPerMeal, protein: 38, carbs: 45, fat: 14 }, prepTimeMin: 30 },
    ],
    dinner: [
      { name: 'Grilled chicken with veggies', macros: { calories: calPerMeal, protein: 40, carbs: 25, fat: 10 }, prepTimeMin: 20 },
      { name: 'Egg curry with jeera rice', macros: { calories: calPerMeal, protein: 28, carbs: 50, fat: 14 }, prepTimeMin: 25 },
    ],
    snack: [
      { name: 'Boiled eggs with peanut butter toast', macros: { calories: Math.round(calPerMeal * 0.5), protein: 20, carbs: 18, fat: 12 }, prepTimeMin: 5 },
      { name: 'Whey shake with banana', macros: { calories: Math.round(calPerMeal * 0.5), protein: 25, carbs: 5, fat: 2 }, prepTimeMin: 2 },
    ],
  };

  const meals = isVeg ? vegMeals : nonVegMeals;
  const plan: Array<{
    day: number;
    meals: Array<{
      mealType: string;
      name: string;
      ingredients: Array<{ name: string; qty: number; unit: string }>;
      macros: { calories: number; protein: number; carbs: number; fat: number };
      prepTimeMin: number;
      recipeSteps: string[];
    }>;
  }> = [];

  for (let day = 1; day <= 7; day += 1) {
    const dayMeals = [];
    const mealTypes =
      mealsPerDay >= 5
        ? ['breakfast', 'snack', 'lunch', 'snack', 'dinner']
        : mealsPerDay >= 4
          ? ['breakfast', 'lunch', 'snack', 'dinner']
          : ['breakfast', 'lunch', 'dinner'];

    for (const type of mealTypes) {
      const mealKey = type as keyof typeof meals;
      const options = meals[mealKey];
      const selected = options[(day - 1) % options.length];
      dayMeals.push({
        mealType: type,
        name: selected.name,
        ingredients: [],
        macros: selected.macros,
        prepTimeMin: selected.prepTimeMin,
        recipeSteps: [],
      });
    }

    plan.push({ day, meals: dayMeals });
  }

  return {
    coachNote: 'This plan uses reliable staples and balances prep ease with your macro targets.',
    shoppingList: ['Oats', 'Eggs', 'Greek yogurt', 'Rice', 'Leafy greens', 'Fresh fruit'],
    days: plan,
  };
}

function generateFallbackDreamPlan(input: {
  description: string;
  currentBodyFat: number;
  targetBodyFat: number;
  weightKg: number;
}) {
  const difference = Math.abs(input.currentBodyFat - input.targetBodyFat);
  const estimatedWeeks = Math.max(6, Math.round(difference * 2.5));
  const estimatedMonths = Math.max(2, Math.ceil(estimatedWeeks / 4));
  const phases =
    input.currentBodyFat > input.targetBodyFat
      ? [
          {
            name: 'Phase 1 - Cut with muscle retention',
            durationWeeks: Math.max(4, Math.round(estimatedWeeks * 0.55)),
            calorieTarget: 'TDEE - 350 to 450 kcal',
            focus: 'Keep protein high and maintain your main lifts.',
            checkpoint: 'Lose 0.4 to 0.7 kg per week while keeping performance stable.',
          },
          {
            name: 'Phase 2 - Lean build',
            durationWeeks: Math.max(3, Math.round(estimatedWeeks * 0.3)),
            calorieTarget: 'TDEE + 150 to 250 kcal',
            focus: 'Bring training volume up slowly and build shape back in.',
            checkpoint: 'Add load or reps without a sharp waist increase.',
          },
          {
            name: 'Phase 3 - Polish and maintain',
            durationWeeks: Math.max(2, Math.round(estimatedWeeks * 0.15)),
            calorieTarget: 'Around maintenance',
            focus: 'Stabilize habits and hold the look for multiple weeks.',
            checkpoint: 'Maintain weight and waist trends for 14 straight days.',
          },
        ]
      : [
          {
            name: 'Phase 1 - Lean build',
            durationWeeks: Math.max(4, Math.round(estimatedWeeks * 0.65)),
            calorieTarget: 'TDEE + 200 to 300 kcal',
            focus: 'Use progressive overload and keep recovery high.',
            checkpoint: 'Gain 0.2 to 0.4 kg per week with steady energy.',
          },
          {
            name: 'Phase 2 - Recomp and sharpen',
            durationWeeks: Math.max(3, Math.round(estimatedWeeks * 0.35)),
            calorieTarget: 'Near maintenance',
            focus: 'Preserve muscle while bringing body composition tighter.',
            checkpoint: 'Lift numbers improve while waist size stays controlled.',
          },
        ];

  return {
    summary: `A realistic route toward ${input.description || 'a lean athletic physique'} built around steady progress.`,
    estimatedWeeks,
    estimatedMonths,
    phases,
    trainingPriorities: [
      'Train 4 to 5 times per week around your primary compound lifts.',
      'Use cardio to support recovery and energy expenditure, not to punish yourself.',
      'Track body weight, waist, and gym performance together before adjusting calories.',
    ],
    nutritionPriorities: [
      `Protein target: ${Math.round(input.weightKg * 2)} g per day.`,
      'Base meals around repeatable whole foods you can sustain across busy weeks.',
      'Adjust calories only after 2 weeks of clear trend data.',
    ],
    exerciseDemos: FALLBACK_DEMOS,
  };
}

// POST /api/v1/ai/chat
router.post('/chat', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const payloadMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const messages = payloadMessages
      .map((entry: any) => ({
        role: entry?.role === 'assistant' ? 'assistant' : 'user',
        content: String(entry?.content || '').slice(0, 3000),
      }))
      .filter((entry: { role: 'user' | 'assistant'; content: string }) => entry.content.trim().length > 0);

    if (messages.length === 0) {
      res.status(400).json({
        error: { code: 'INVALID_INPUT', message: 'Add at least one chat message.', status: 400 },
      });
      return;
    }

    const user = await loadUserRecord(req.user!.id);
    let reply = fallbackCoachReply(messages[messages.length - 1]?.content || '');
    let provider: AIProvider = 'fallback';

    if (isAIConfigured()) {
      try {
        const userContext = user as any;
        const aiResult = await chatWithCoach({
          messages,
          context: {
            membershipPlan: userContext?.membershipPlan || userContext?.goal || undefined,
            goal: userContext?.goal || undefined,
          },
        });
        reply = aiResult.reply;
        provider = aiResult.provider;
      } catch (error) {
        console.warn(`AI coach chat fallback activated from ${getActiveAIProvider()}:`, error);
      }
    }

    res.json({
      provider,
      reply: String(reply || '').trim() || fallbackCoachReply(messages[messages.length - 1]?.content || ''),
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('AI chat error:', error);
    res.status(500).json({ error: { code: 'AI_ERROR', message: 'Failed to generate chat response', status: 500 } });
  }
});

// POST /api/v1/ai/meal-plan
router.post('/meal-plan', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await loadUserRecord(req.user!.id);
    if (!user) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found', status: 404 } });
      return;
    }

    const { goal, dietaryPreference, mealsPerDay = 4, cuisinePreference = 'indian' } = req.body;
    const resolvedGoal = (goal || 'maintain') as SupportedGoal;
    const resolvedDiet = dietaryPreference || user.dietaryPreference || 'non_vegetarian';

    const macros = calculateMacros({
      age: getAgeFromDate(user.dateOfBirth),
      gender: (user.gender === 'female' ? 'female' : 'male') as SupportedGender,
      heightCm: user.height || 170,
      weightKg: user.weight || 70,
      activityLevel: user.activityLevel || 'moderately_active',
      goal: resolvedGoal,
    });

    let generatedPlan = generateSampleMealPlan(macros, resolvedDiet, mealsPerDay);
    let provider: AIProvider = 'fallback';

    if (isAIConfigured()) {
      try {
        const aiResult = await generateMealPlanWithAI({
          goal: resolvedGoal,
          dietaryPreference: resolvedDiet,
          mealsPerDay,
          cuisinePreference,
          macros,
          allergies: Array.isArray(user.allergies) ? user.allergies : [],
        });
        generatedPlan = aiResult.data;
        provider = aiResult.provider;
      } catch (error) {
        console.warn(`AI meal plan fallback activated from ${getActiveAIProvider()}:`, error);
      }
    }

    const responseMealPlan = {
      userId: req.user!.id,
      goal: resolvedGoal,
      dailyCalories: macros.dailyCalories,
      proteinG: macros.proteinG,
      carbsG: macros.carbsG,
      fatG: macros.fatG,
      dietaryPreference: resolvedDiet,
      mealsPerDay,
      planData: generatedPlan.days,
      generatedAt: new Date().toISOString(),
      isActive: true,
    };

    if (isDatabaseAvailable()) {
      await MealPlan.updateMany({ userId: req.user!.id }, { isActive: false });

      const mealPlan = await MealPlan.create({
        userId: req.user!.id,
        goal: resolvedGoal,
        dailyCalories: macros.dailyCalories,
        proteinG: macros.proteinG,
        carbsG: macros.carbsG,
        fatG: macros.fatG,
        dietaryPreference: resolvedDiet,
        mealsPerDay,
        planData: generatedPlan.days,
        isActive: true,
      });

      res.status(201).json({
        mealPlan,
        macros,
        coachNote: generatedPlan.coachNote,
        shoppingList: generatedPlan.shoppingList,
        provider,
      });
      return;
    }

    res.status(201).json({
      mealPlan: responseMealPlan,
      macros,
      coachNote: generatedPlan.coachNote,
      shoppingList: generatedPlan.shoppingList,
      provider,
    });
  } catch (error) {
    console.error('AI meal plan error:', error);
    res.status(500).json({ error: { code: 'AI_ERROR', message: 'Failed to generate meal plan', status: 500 } });
  }
});

// POST /api/v1/ai/dream-physique
router.post('/dream-physique', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await loadUserRecord(req.user!.id);
    const { description, targetBodyFat, currentBodyFat, trainingExperience, referenceImageNote } = req.body;

    const resolvedCurrentBodyFat = Number(currentBodyFat || user?.bodyFatPercentage || 20);
    const resolvedTargetBodyFat = Number(targetBodyFat || 12);
    const resolvedWeight = Number(user?.weight || 70);
    const resolvedReferenceImageNote =
      typeof referenceImageNote === 'string' ? referenceImageNote.slice(0, 280) : '';

    let roadmap = generateFallbackDreamPlan({
      description: description || 'a lean athletic physique',
      currentBodyFat: resolvedCurrentBodyFat,
      targetBodyFat: resolvedTargetBodyFat,
      weightKg: resolvedWeight,
    });
    let provider: AIProvider = 'fallback';

    if (isAIConfigured()) {
      try {
        const aiResult = await generateDreamPhysiquePlanWithAI({
          description: description || 'a lean athletic physique',
          currentBodyFat: resolvedCurrentBodyFat,
          targetBodyFat: resolvedTargetBodyFat,
          weightKg: resolvedWeight,
          trainingExperience,
          referenceImageNote: resolvedReferenceImageNote,
        });
        roadmap = aiResult.data;
        provider = aiResult.provider;
      } catch (error) {
        console.warn(`AI dream physique fallback activated from ${getActiveAIProvider()}:`, error);
      }
    }

    const exerciseDemos = normalizeExerciseDemos((roadmap as any).exerciseDemos);

    res.json({
      currentPhysique: {
        bodyFatPercentage: resolvedCurrentBodyFat,
        weight: resolvedWeight,
        tier:
          resolvedCurrentBodyFat > 25
            ? 'Beginner'
            : resolvedCurrentBodyFat > 18
              ? 'Intermediate'
              : 'Advanced',
      },
      goalPhysique: {
        bodyFatPercentage: resolvedTargetBodyFat,
        description: description || 'Athletic lean build with visible definition',
      },
      timeline: {
        estimatedWeeks: roadmap.estimatedWeeks,
        estimatedMonths: roadmap.estimatedMonths,
        range: `${Math.max(1, roadmap.estimatedMonths - 1)}-${roadmap.estimatedMonths + 1} months`,
      },
      summary: roadmap.summary,
      phases: roadmap.phases,
      trainingPriorities: roadmap.trainingPriorities,
      nutritionPriorities: roadmap.nutritionPriorities,
      exerciseDemos,
      provider,
    });
  } catch (error) {
    console.error('AI dream physique error:', error);
    res.status(500).json({ error: { code: 'AI_ERROR', message: 'Failed to analyze physique goal', status: 500 } });
  }
});

// POST /api/v1/ai/swap-meal
router.post('/swap-meal', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!isDatabaseAvailable()) {
      res.status(503).json({
        error: { code: 'UNAVAILABLE', message: 'Meal swapping is only available for saved plans in database mode.', status: 503 },
      });
      return;
    }

    const { planId, dayIndex, mealIndex } = req.body;
    const plan = await MealPlan.findOne({ _id: planId, userId: req.user!.id });

    if (!plan) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Plan not found', status: 404 } });
      return;
    }

    const targetDay = plan.planData[dayIndex];
    if (!targetDay || !targetDay.meals[mealIndex]) {
      res.status(400).json({ error: { code: 'INVALID_INDEX', message: 'Invalid day or meal index', status: 400 } });
      return;
    }

    const originalMeal = targetDay.meals[mealIndex];
    const swappedMeal = {
      ...originalMeal,
      name: `Alternative: ${originalMeal.name}`,
      recipeSteps:
        Array.isArray(originalMeal.recipeSteps) && originalMeal.recipeSteps.length > 0
          ? originalMeal.recipeSteps
          : ['Use similar ingredients and keep the protein source consistent with the original meal.'],
    };

    plan.planData[dayIndex].meals[mealIndex] = swappedMeal;
    plan.markModified('planData');
    await plan.save();

    res.json({ swappedMeal, message: 'Meal swapped successfully' });
  } catch (error) {
    console.error('AI swap meal error:', error);
    res.status(500).json({ error: { code: 'AI_ERROR', message: 'Failed to swap meal', status: 500 } });
  }
});

export default router;
