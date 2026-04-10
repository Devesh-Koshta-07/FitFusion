/**
 * Mifflin-St Jeor BMR Calculator + TDEE
 * As specified in PRD Section 2.5.2
 */

interface MacroInput {
  age: number;
  gender: 'male' | 'female';
  heightCm: number;
  weightKg: number;
  activityLevel: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
  goal: 'cut' | 'bulk' | 'maintain';
}

interface MacroOutput {
  bmr: number;
  tdee: number;
  dailyCalories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

const ACTIVITY_MULTIPLIERS: Record<string, number> = {
  sedentary: 1.2,
  lightly_active: 1.375,
  moderately_active: 1.55,
  very_active: 1.725,
};

export function calculateMacros(input: MacroInput): MacroOutput {
  // Mifflin-St Jeor Equation
  let bmr: number;
  if (input.gender === 'male') {
    bmr = 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.age + 5;
  } else {
    bmr = 10 * input.weightKg + 6.25 * input.heightCm - 5 * input.age - 161;
  }

  const tdee = bmr * (ACTIVITY_MULTIPLIERS[input.activityLevel] || 1.55);

  // Adjust for goal
  let dailyCalories: number;
  switch (input.goal) {
    case 'cut':
      dailyCalories = tdee - 400; // 300-500 kcal deficit
      break;
    case 'bulk':
      dailyCalories = tdee + 350; // 250-500 kcal surplus
      break;
    default:
      dailyCalories = tdee;
  }

  // Macro split
  // Protein: 2g per kg bodyweight
  const proteinG = Math.round(input.weightKg * 2);
  const proteinCals = proteinG * 4;

  // Fat: 25% of calories
  const fatCals = dailyCalories * 0.25;
  const fatG = Math.round(fatCals / 9);

  // Carbs: remaining calories
  const carbsCals = dailyCalories - proteinCals - fatCals;
  const carbsG = Math.round(Math.max(0, carbsCals / 4));

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    dailyCalories: Math.round(dailyCalories),
    proteinG,
    carbsG,
    fatG,
  };
}
