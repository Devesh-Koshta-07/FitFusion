export type DashboardFeatureId =
  | 'attendance'
  | 'form-coach'
  | 'nutrition'
  | 'progress'
  | 'dream-physique'
  | 'community'
  | 'programs';

export interface DashboardProgram {
  slug: string;
  title: string;
  duration: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  description: string;
  benefits: string[];
  intensity: number;
  weeklySplit: string[];
  milestone: string;
}

export interface ChallengeDefinition {
  slug: string;
  title: string;
  description: string;
  target: number;
  unit: string;
  reward: string;
}

export interface NutritionProfile {
  age: number;
  gender: 'male' | 'female';
  heightCm: number;
  weightKg: number;
  activityLevel: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
  goal: 'cut' | 'maintain' | 'bulk';
  mealsPerDay: number;
  dietaryPreference: 'vegetarian' | 'non_vegetarian' | 'vegan' | 'jain';
}

export interface MacroTargets {
  bmr: number;
  tdee: number;
  dailyCalories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface MealLogEntry {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  loggedAt: string;
}

export interface ProgressEntry {
  id: string;
  loggedAt: string;
  weightKg: number;
  bodyFatPercentage?: number;
  waistCm?: number;
  chestCm?: number;
  notes?: string;
}

export interface FormCoachCheck {
  id: string;
  exercise: string;
  reps: number;
  score: number;
  verdict: string;
  cues: string[];
  createdAt: string;
}

export interface DreamPhysiquePhase {
  slug: string;
  name: string;
  durationWeeks: number;
  calorieTarget: string;
  focus: string;
  checkpoint: string;
  detail: string;
  progressionRule: string;
  successMarker: string;
  exercises: DreamPhaseExercise[];
}

export interface DreamPhaseExercise {
  id: string;
  name: string;
  focus: string;
  formCue: string;
  movementPattern: 'squat' | 'hinge' | 'push' | 'pull' | 'lunge' | 'core';
  whyItHelps: string;
  sets: number;
  reps: string;
  restSeconds: number;
  tempo: string;
}

export interface DreamPhysiquePlan {
  id: string;
  createdAt: string;
  description: string;
  currentBodyFat: number;
  targetBodyFat: number;
  estimatedWeeks: number;
  estimatedMonths: number;
  phases: DreamPhysiquePhase[];
  trainingPriorities: string[];
  nutritionPriorities: string[];
  referenceImageNote?: string;
}

export interface ProgramProgress {
  startedAt: string;
  completedWeeks: number;
  completedSessions: number;
  notes: string;
}

export interface ChallengeProgress {
  joinedAt: string;
  progress: number;
  completedAt?: string;
}

export interface DreamPlanProgress {
  currentPhaseIndex: number;
  completedPhaseSlugs: string[];
  phaseNotes: Record<string, string>;
  lastCheckInAt?: string;
}

export interface MemberWorkspaceState {
  nutritionProfile: NutritionProfile;
  mealLogs: MealLogEntry[];
  waterGlasses: number;
  hydrationDate: string;
  progressEntries: ProgressEntry[];
  formChecks: FormCoachCheck[];
  dreamPlans: DreamPhysiquePlan[];
  dreamPlanProgress: Record<string, DreamPlanProgress>;
  activeProgramSlug: string | null;
  programProgress: Record<string, ProgramProgress>;
  challenges: Record<string, ChallengeProgress>;
}

export const DASHBOARD_FEATURES: Array<{
  id: DashboardFeatureId;
  title: string;
  summary: string;
}> = [
  {
    id: 'attendance',
    title: 'Smart QR Attendance',
    summary: 'Record visits and keep your gym check-ins visible in the admin panel.',
  },
  {
    id: 'form-coach',
    title: 'AI Form Coach',
    summary: 'Run instant movement checks and get technique cues for every set.',
  },
  {
    id: 'nutrition',
    title: 'Smart Nutrition',
    summary: 'Generate calorie and macro targets, log meals, and track hydration.',
  },
  {
    id: 'progress',
    title: 'Progress Tracking',
    summary: 'Log measurements and monitor your body changes over time.',
  },
  {
    id: 'dream-physique',
    title: 'Dream Physique AI',
    summary: 'Turn your goal look into a phased plan with realistic timelines.',
  },
  {
    id: 'community',
    title: 'Community and Challenges',
    summary: 'Join monthly challenges, track streaks, and unlock badge-style rewards.',
  },
  {
    id: 'programs',
    title: 'Programs',
    summary: 'Start a structured training block and track weekly progress.',
  },
];

export const DASHBOARD_PROGRAMS: DashboardProgram[] = [
  {
    slug: 'strength-build',
    title: 'Strength Build',
    duration: '12 weeks',
    level: 'Intermediate',
    description:
      'Progressive overload training designed to maximize muscle growth and strength gains with compound lifts.',
    benefits: ['Muscle Hypertrophy', 'Strength Gains', 'Body Recomposition', 'PR Tracking'],
    intensity: 4,
    weeklySplit: ['Lower strength', 'Upper push', 'Recovery or cardio', 'Posterior chain', 'Upper pull'],
    milestone: 'Hit 3 strength sessions each week and add 2.5% load every 2 weeks.',
  },
  {
    slug: 'cardio-blast',
    title: 'Cardio Blast',
    duration: '8 weeks',
    level: 'Beginner',
    description:
      'High-intensity interval training combined with steady-state cardio for maximum fat loss and endurance.',
    benefits: ['Fat Burning', 'Endurance', 'Heart Health', 'Calorie Deficit'],
    intensity: 3,
    weeklySplit: ['Intervals', 'Zone 2 cardio', 'Mobility flow', 'Intervals', 'Full-body conditioning'],
    milestone: 'Build to 150+ cardio minutes per week with consistent recovery work.',
  },
  {
    slug: 'elite-performance',
    title: 'Elite Performance',
    duration: '16 weeks',
    level: 'Advanced',
    description:
      'Competition-grade program combining strength, power, and conditioning for peak athletic performance.',
    benefits: ['Peak Power', 'Advanced Periodization', 'Sport-Specific', 'Recovery Protocols'],
    intensity: 5,
    weeklySplit: ['Power lower', 'Explosive upper', 'Sprint conditioning', 'Heavy lower', 'Heavy upper'],
    milestone: 'Complete 4 high-output sessions per week while protecting recovery quality.',
  },
];

export const DASHBOARD_CHALLENGES: ChallengeDefinition[] = [
  {
    slug: 'attendance-sprint',
    title: 'Attendance Sprint',
    description: 'Show up consistently this month and stack gym visits.',
    target: 12,
    unit: 'visits',
    reward: 'Consistency badge',
  },
  {
    slug: 'hydration-hero',
    title: 'Hydration Hero',
    description: 'Keep hydration high while training volume climbs.',
    target: 21,
    unit: 'glasses',
    reward: 'Recovery badge',
  },
  {
    slug: 'program-finisher',
    title: 'Program Finisher',
    description: 'Stay locked in and finish weekly program milestones.',
    target: 6,
    unit: 'weeks',
    reward: 'Program badge',
  },
];

export const DEFAULT_NUTRITION_PROFILE: NutritionProfile = {
  age: 25,
  gender: 'male',
  heightCm: 170,
  weightKg: 70,
  activityLevel: 'moderately_active',
  goal: 'maintain',
  mealsPerDay: 4,
  dietaryPreference: 'non_vegetarian',
};

const ACTIVITY_MULTIPLIERS: Record<NutritionProfile['activityLevel'], number> = {
  sedentary: 1.2,
  lightly_active: 1.375,
  moderately_active: 1.55,
  very_active: 1.725,
};

const DREAM_EXERCISE_LIBRARY: Record<
  DreamPhaseExercise['movementPattern'],
  Array<Omit<DreamPhaseExercise, 'id'>>
> = {
  squat: [
    {
      name: 'Goblet Squat',
      focus: 'Leg drive and torso control',
      formCue: 'Sit between your hips and keep your chest stacked.',
      movementPattern: 'squat',
      whyItHelps: 'Builds quad and glute strength with clean movement mechanics.',
      sets: 4,
      reps: '8-10',
      restSeconds: 90,
      tempo: '3-1-1',
    },
    {
      name: 'Leg Press',
      focus: 'Lower-body volume',
      formCue: 'Drive evenly through the full foot and avoid lower-back lift.',
      movementPattern: 'squat',
      whyItHelps: 'Adds safe hypertrophy volume to the phase.',
      sets: 3,
      reps: '10-12',
      restSeconds: 75,
      tempo: '2-0-1',
    },
  ],
  hinge: [
    {
      name: 'Romanian Deadlift',
      focus: 'Posterior chain loading',
      formCue: 'Push hips back while keeping lats tight and spine neutral.',
      movementPattern: 'hinge',
      whyItHelps: 'Improves hamstrings, glutes, and overall athletic shape.',
      sets: 4,
      reps: '6-8',
      restSeconds: 120,
      tempo: '3-1-1',
    },
    {
      name: 'Hip Thrust',
      focus: 'Glute power',
      formCue: 'Lock ribs down and squeeze hard at the top.',
      movementPattern: 'hinge',
      whyItHelps: 'Adds glute-focused strength and physique detail.',
      sets: 3,
      reps: '8-12',
      restSeconds: 90,
      tempo: '2-1-1',
    },
  ],
  push: [
    {
      name: 'Incline Dumbbell Press',
      focus: 'Upper chest and shoulder development',
      formCue: 'Lower with control and press without flaring elbows hard.',
      movementPattern: 'push',
      whyItHelps: 'Builds a fuller upper torso and pressing strength.',
      sets: 4,
      reps: '8-10',
      restSeconds: 90,
      tempo: '2-1-1',
    },
    {
      name: 'Machine Shoulder Press',
      focus: 'Vertical pressing strength',
      formCue: 'Brace core and press smoothly without shrugging.',
      movementPattern: 'push',
      whyItHelps: 'Improves shoulder size and overhead control.',
      sets: 3,
      reps: '10-12',
      restSeconds: 75,
      tempo: '2-0-1',
    },
  ],
  pull: [
    {
      name: 'Chest-Supported Row',
      focus: 'Upper-back thickness',
      formCue: 'Pull elbows back and pause the squeeze for one beat.',
      movementPattern: 'pull',
      whyItHelps: 'Builds back density while protecting lower-back fatigue.',
      sets: 4,
      reps: '8-10',
      restSeconds: 90,
      tempo: '2-1-1',
    },
    {
      name: 'Lat Pulldown',
      focus: 'Lat width',
      formCue: 'Lead with elbows and keep the ribcage quiet.',
      movementPattern: 'pull',
      whyItHelps: 'Helps create width and stronger pulling mechanics.',
      sets: 3,
      reps: '10-12',
      restSeconds: 75,
      tempo: '2-1-1',
    },
  ],
  lunge: [
    {
      name: 'Reverse Lunge',
      focus: 'Single-leg strength and balance',
      formCue: 'Step back softly and drive through the front heel.',
      movementPattern: 'lunge',
      whyItHelps: 'Improves leg symmetry and glute stability.',
      sets: 3,
      reps: '8-10 each side',
      restSeconds: 75,
      tempo: '2-1-1',
    },
    {
      name: 'Walking Lunge',
      focus: 'Control under fatigue',
      formCue: 'Keep torso tall and avoid collapsing into the front knee.',
      movementPattern: 'lunge',
      whyItHelps: 'Builds work capacity and athletic lower-body control.',
      sets: 2,
      reps: '12 steps each side',
      restSeconds: 60,
      tempo: '2-0-1',
    },
  ],
  core: [
    {
      name: 'Dead Bug',
      focus: 'Core stability',
      formCue: 'Keep lower back down as opposite arm and leg extend.',
      movementPattern: 'core',
      whyItHelps: 'Improves trunk control for safer heavy training.',
      sets: 3,
      reps: '10 each side',
      restSeconds: 45,
      tempo: '2-1-2',
    },
    {
      name: 'Plank Shoulder Tap',
      focus: 'Anti-rotation strength',
      formCue: 'Stay square through the hips and move slowly.',
      movementPattern: 'core',
      whyItHelps: 'Builds bracing strength and posture discipline.',
      sets: 3,
      reps: '16 taps',
      restSeconds: 45,
      tempo: '2-0-2',
    },
  ],
};

function safeJsonParse<T>(value: string | null, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function buildDreamPhaseSlug(name: string, index: number) {
  const slug = String(name || `phase-${index + 1}`)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return slug || `phase-${index + 1}`;
}

function getDefaultPatternForPhase(index: number): DreamPhaseExercise['movementPattern'][] {
  const patternSets: Array<DreamPhaseExercise['movementPattern'][]> = [
    ['squat', 'hinge', 'push', 'core'],
    ['push', 'pull', 'lunge', 'core'],
    ['hinge', 'pull', 'squat', 'core'],
  ];

  return patternSets[index % patternSets.length];
}

function createDreamExerciseId(phaseSlug: string, name: string, index: number) {
  const cleanName = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return `${phaseSlug}-${cleanName || `exercise-${index + 1}`}`;
}

function buildFallbackExercises(phaseSlug: string, index: number) {
  return getDefaultPatternForPhase(index).flatMap((pattern) =>
    DREAM_EXERCISE_LIBRARY[pattern].map((exercise, exerciseIndex) => ({
      ...exercise,
      id: createDreamExerciseId(phaseSlug, exercise.name, exerciseIndex),
    })),
  );
}

function normalizeDreamPhase(rawPhase: Partial<DreamPhysiquePhase>, index: number): DreamPhysiquePhase {
  const slug = rawPhase.slug || buildDreamPhaseSlug(rawPhase.name || `Phase ${index + 1}`, index);

  const normalizedExercises = Array.isArray(rawPhase.exercises) && rawPhase.exercises.length > 0
    ? rawPhase.exercises.map((exercise, exerciseIndex) => ({
        id: exercise.id || createDreamExerciseId(slug, exercise.name, exerciseIndex),
        name: exercise.name,
        focus: exercise.focus,
        formCue: exercise.formCue,
        movementPattern: exercise.movementPattern,
        whyItHelps: exercise.whyItHelps,
        sets: exercise.sets,
        reps: exercise.reps,
        restSeconds: exercise.restSeconds,
        tempo: exercise.tempo,
      }))
    : buildFallbackExercises(slug, index);

  return {
    slug,
    name: rawPhase.name || `Phase ${index + 1}`,
    durationWeeks: rawPhase.durationWeeks || 4,
    calorieTarget: rawPhase.calorieTarget || 'Around maintenance',
    focus: rawPhase.focus || 'Drive steady progress and keep execution clean.',
    checkpoint: rawPhase.checkpoint || 'Hit the weekly performance target before progressing.',
    detail:
      rawPhase.detail ||
      `Use this block to accumulate high-quality work, recover well, and tighten execution before moving forward.`,
    progressionRule:
      rawPhase.progressionRule || 'Add a little load or 1 to 2 reps once all working sets feel controlled.',
    successMarker:
      rawPhase.successMarker || 'Training quality stays high and physique check-ins move in the right direction.',
    exercises: normalizedExercises,
  };
}

export function normalizeDreamPlan(rawPlan: Partial<DreamPhysiquePlan>): DreamPhysiquePlan {
  const planId = rawPlan.id || createId('dream');
  return {
    id: planId,
    createdAt: rawPlan.createdAt || new Date().toISOString(),
    description: rawPlan.description || 'Dream physique roadmap',
    currentBodyFat: rawPlan.currentBodyFat || 20,
    targetBodyFat: rawPlan.targetBodyFat || 12,
    estimatedWeeks: rawPlan.estimatedWeeks || 12,
    estimatedMonths: rawPlan.estimatedMonths || 3,
    phases: Array.isArray(rawPlan.phases) ? rawPlan.phases.map((phase, index) => normalizeDreamPhase(phase, index)) : [],
    trainingPriorities: Array.isArray(rawPlan.trainingPriorities) ? rawPlan.trainingPriorities : [],
    nutritionPriorities: Array.isArray(rawPlan.nutritionPriorities) ? rawPlan.nutritionPriorities : [],
    referenceImageNote: rawPlan.referenceImageNote,
  };
}

export function createDreamPlanProgress(plan: DreamPhysiquePlan): DreamPlanProgress {
  return {
    currentPhaseIndex: 0,
    completedPhaseSlugs: [],
    phaseNotes: Object.fromEntries(plan.phases.map((phase) => [phase.slug, ''])),
  };
}

export function calculateMacroTargets(profile: NutritionProfile): MacroTargets {
  const bmr =
    profile.gender === 'male'
      ? 10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age + 5
      : 10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age - 161;
  const tdee = bmr * (ACTIVITY_MULTIPLIERS[profile.activityLevel] || 1.55);

  let dailyCalories = tdee;
  if (profile.goal === 'cut') dailyCalories -= 400;
  if (profile.goal === 'bulk') dailyCalories += 350;

  const proteinG = Math.round(profile.weightKg * 2);
  const proteinCalories = proteinG * 4;
  const fatG = Math.round((dailyCalories * 0.25) / 9);
  const carbsG = Math.round(Math.max(0, (dailyCalories - proteinCalories - fatG * 9) / 4));

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    dailyCalories: Math.round(dailyCalories),
    proteinG,
    carbsG,
    fatG,
  };
}

export function getFeatureHref(feature: DashboardFeatureId, options?: { program?: string }) {
  const params = new URLSearchParams({ feature });
  if (options?.program) params.set('program', options.program);
  return `/dashboard?${params.toString()}`;
}

export function getAuthRedirectHref(feature: DashboardFeatureId, options?: { program?: string }) {
  return `/login?redirect=${encodeURIComponent(getFeatureHref(feature, options))}`;
}

export function createSampleMealPlan(profile: NutritionProfile, macros = calculateMacroTargets(profile)) {
  const caloriesPerMeal = Math.round(macros.dailyCalories / profile.mealsPerDay);
  const vegetarianMeals = [
    { meal: 'Masala oats with peanut curd bowl', protein: 18, carbs: 44, fat: 12 },
    { meal: 'Rajma rice with cucumber salad', protein: 22, carbs: 58, fat: 10 },
    { meal: 'Paneer bhurji wrap', protein: 28, carbs: 34, fat: 16 },
    { meal: 'Greek yogurt, banana, and almonds', protein: 20, carbs: 28, fat: 9 },
  ];
  const nonVegetarianMeals = [
    { meal: 'Egg bhurji toast with fruit', protein: 24, carbs: 34, fat: 14 },
    { meal: 'Chicken curry with rice', protein: 35, carbs: 52, fat: 12 },
    { meal: 'Grilled fish with roti and salad', protein: 33, carbs: 30, fat: 11 },
    { meal: 'Whey shake with banana and oats', protein: 26, carbs: 35, fat: 5 },
  ];
  const veganMeals = [
    { meal: 'Tofu scramble with millet toast', protein: 22, carbs: 36, fat: 11 },
    { meal: 'Chickpea quinoa bowl', protein: 24, carbs: 52, fat: 9 },
    { meal: 'Soy chaap wrap with slaw', protein: 28, carbs: 34, fat: 10 },
    { meal: 'Peanut smoothie with chia seeds', protein: 18, carbs: 30, fat: 13 },
  ];

  const source =
    profile.dietaryPreference === 'vegan'
      ? veganMeals
      : profile.dietaryPreference === 'vegetarian' || profile.dietaryPreference === 'jain'
        ? vegetarianMeals
        : nonVegetarianMeals;

  return Array.from({ length: profile.mealsPerDay }).map((_, index) => {
    const selection = source[index % source.length];
    return {
      ...selection,
      calories: caloriesPerMeal,
      mealType:
        index === 0
          ? 'Breakfast'
          : index === profile.mealsPerDay - 1
            ? 'Dinner'
            : index === 1
              ? 'Lunch'
              : 'Snack',
    };
  });
}

export function evaluateFormCoach(input: {
  exercise: string;
  reps: number;
  depth: number;
  stability: number;
  tempo: number;
  pain: number;
}) {
  const rawScore = Math.round(input.depth * 0.32 + input.stability * 0.33 + input.tempo * 0.25 + (10 - input.pain) * 1);
  const score = Math.max(40, Math.min(98, rawScore));

  const cues: string[] = [];
  if (input.depth < 7) cues.push('Add a little more range of motion before loading heavier.');
  if (input.stability < 7) cues.push('Slow the rep down and brace harder to stay stacked.');
  if (input.tempo < 7) cues.push('Control the lowering phase and keep the pace even.');
  if (input.pain > 3) cues.push('Reduce intensity and stop if discomfort turns sharp or unstable.');
  if (cues.length === 0) cues.push('Movement quality looks solid. Keep the same tempo next session.');

  const verdict =
    score >= 85 ? 'Strong mechanics' : score >= 72 ? 'Good base, tighten technique' : 'Needs form cleanup';

  return { score, verdict, cues };
}

export function buildDreamPhysiquePlan(input: {
  description: string;
  currentBodyFat: number;
  targetBodyFat: number;
  weightKg: number;
}) {
  const difference = Math.abs(input.currentBodyFat - input.targetBodyFat);
  const estimatedWeeks = Math.max(6, Math.round(difference * 2.5));
  const estimatedMonths = Math.max(2, Math.ceil(estimatedWeeks / 4));
  const phases: Array<Partial<DreamPhysiquePhase>> =
    input.currentBodyFat > input.targetBodyFat
      ? [
          {
            name: 'Phase 1 - Cut with muscle retention',
            durationWeeks: Math.max(4, Math.round(estimatedWeeks * 0.55)),
            calorieTarget: 'TDEE - 350 to 450 kcal',
            focus: 'Keep protein high and maintain strength lifts.',
            checkpoint: 'Drop 0.4 to 0.7 kg per week while preserving performance.',
          },
          {
            name: 'Phase 2 - Lean build',
            durationWeeks: Math.max(3, Math.round(estimatedWeeks * 0.3)),
            calorieTarget: 'TDEE + 150 to 250 kcal',
            focus: 'Add muscle back slowly with progressive overload.',
            checkpoint: 'Increase volume without letting waist size jump.',
          },
          {
            name: 'Phase 3 - Polish and maintain',
            durationWeeks: Math.max(2, Math.round(estimatedWeeks * 0.15)),
            calorieTarget: 'Around maintenance',
            focus: 'Lock in habits and keep the look sustainable.',
            checkpoint: 'Hold body composition steady for 2 straight weeks.',
          },
        ]
      : [
          {
            name: 'Phase 1 - Lean build',
            durationWeeks: Math.max(4, Math.round(estimatedWeeks * 0.65)),
            calorieTarget: 'TDEE + 200 to 300 kcal',
            focus: 'Build quality muscle with heavy compound work.',
            checkpoint: 'Gain 0.2 to 0.4 kg per week with stable energy.',
          },
          {
            name: 'Phase 2 - Recomp and sharpen',
            durationWeeks: Math.max(3, Math.round(estimatedWeeks * 0.35)),
            calorieTarget: 'Near maintenance',
            focus: 'Keep muscle, improve shape, and tighten conditioning.',
            checkpoint: 'Improve lift numbers while waist stays controlled.',
          },
        ];

  return {
    id: createId('dream'),
    createdAt: new Date().toISOString(),
    description: input.description,
    currentBodyFat: input.currentBodyFat,
    targetBodyFat: input.targetBodyFat,
    estimatedWeeks,
    estimatedMonths,
    phases: phases.map((phase, index) => normalizeDreamPhase(phase, index)),
    trainingPriorities: [
      'Train 4 to 5 times per week around your main lifts.',
      'Keep progressive overload simple and measurable.',
      'Use cardio to support recovery and energy expenditure, not punish yourself.',
    ],
    nutritionPriorities: [
      `Protein target: ${Math.round(input.weightKg * 2)} g per day.`,
      'Base meals on repeatable whole-food options you can actually sustain.',
      'Review body weight and waist trends every 2 weeks before adjusting calories.',
    ],
  } satisfies DreamPhysiquePlan;
}

export function getBadgeHighlights(state: MemberWorkspaceState, attendanceCount: number) {
  const badges: Array<{ title: string; unlocked: boolean; detail: string }> = [
    {
      title: 'Consistency Badge',
      unlocked: attendanceCount >= 5,
      detail: attendanceCount >= 5 ? 'Unlocked by showing up 5 times.' : `${attendanceCount}/5 visits completed.`,
    },
    {
      title: 'Nutrition Badge',
      unlocked: state.mealLogs.length >= 5,
      detail: state.mealLogs.length >= 5 ? 'Unlocked from logging meals.' : `${state.mealLogs.length}/5 meals logged.`,
    },
    {
      title: 'Program Badge',
      unlocked: Object.values(state.programProgress).some((program) => program.completedWeeks >= 4),
      detail: 'Finish 4 program weeks to unlock.',
    },
  ];

  return badges;
}

export function createId(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function getDefaultWorkspaceState(): MemberWorkspaceState {
  return {
    nutritionProfile: { ...DEFAULT_NUTRITION_PROFILE },
    mealLogs: [],
    waterGlasses: 0,
    hydrationDate: new Date().toISOString().slice(0, 10),
    progressEntries: [],
    formChecks: [],
    dreamPlans: [],
    dreamPlanProgress: {},
    activeProgramSlug: null,
    programProgress: {},
    challenges: {},
  };
}

function getWorkspaceStorageKey(userId: string) {
  return `fitusion.memberWorkspace.${userId}`;
}

export function loadMemberWorkspace(userId: string) {
  if (typeof window === 'undefined') return getDefaultWorkspaceState();
  const stored = safeJsonParse<Partial<MemberWorkspaceState>>(
    window.localStorage.getItem(getWorkspaceStorageKey(userId)),
    {},
  );

  const today = new Date().toISOString().slice(0, 10);
  const hydrationDate = stored.hydrationDate || today;

  return {
    ...getDefaultWorkspaceState(),
    ...stored,
    nutritionProfile: {
      ...DEFAULT_NUTRITION_PROFILE,
      ...(stored.nutritionProfile || {}),
    },
    mealLogs: Array.isArray(stored.mealLogs) ? stored.mealLogs : [],
    waterGlasses: hydrationDate === today ? stored.waterGlasses || 0 : 0,
    hydrationDate: today,
    progressEntries: Array.isArray(stored.progressEntries) ? stored.progressEntries : [],
    formChecks: Array.isArray(stored.formChecks) ? stored.formChecks : [],
    dreamPlans: Array.isArray(stored.dreamPlans) ? stored.dreamPlans.map((plan) => normalizeDreamPlan(plan)) : [],
    dreamPlanProgress: stored.dreamPlanProgress || {},
    programProgress: stored.programProgress || {},
    challenges: stored.challenges || {},
  };
}

export function saveMemberWorkspace(userId: string, state: MemberWorkspaceState) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(getWorkspaceStorageKey(userId), JSON.stringify(state));
}
