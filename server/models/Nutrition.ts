import mongoose, { Schema, Document } from 'mongoose';

// --- Meal Plan ---
export interface IMealPlan extends Document {
  userId: mongoose.Types.ObjectId;
  goal: 'cut' | 'bulk' | 'maintain';
  dailyCalories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  dietaryPreference: string;
  mealsPerDay: number;
  planData: Array<{
    day: number;
    meals: Array<{
      mealType: string;
      name: string;
      ingredients: Array<{ name: string; qty: number; unit: string }>;
      macros: { calories: number; protein: number; carbs: number; fat: number };
      prepTimeMin: number;
      recipeSteps: string[];
    }>;
  }>;
  generatedAt: Date;
  isActive: boolean;
}

const MealPlanSchema = new Schema<IMealPlan>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  goal: { type: String, enum: ['cut', 'bulk', 'maintain'], required: true },
  dailyCalories: { type: Number, required: true },
  proteinG: Number,
  carbsG: Number,
  fatG: Number,
  dietaryPreference: String,
  mealsPerDay: { type: Number, default: 4 },
  planData: { type: Schema.Types.Mixed, default: [] },
  generatedAt: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

MealPlanSchema.index({ userId: 1 });

export const MealPlan = mongoose.model<IMealPlan>('MealPlan', MealPlanSchema);

// --- Food Log ---
export interface IFoodLog extends Document {
  userId: mongoose.Types.ObjectId;
  date: Date;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  foodName: string;
  portionSize: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  barcode?: string;
}

const FoodLogSchema = new Schema<IFoodLog>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, required: true },
  mealType: { type: String, enum: ['breakfast', 'lunch', 'dinner', 'snack'] },
  foodName: { type: String, required: true },
  portionSize: String,
  calories: { type: Number, default: 0 },
  protein: { type: Number, default: 0 },
  carbs: { type: Number, default: 0 },
  fat: { type: Number, default: 0 },
  barcode: String,
}, { timestamps: true });

FoodLogSchema.index({ userId: 1, date: -1 });

export const FoodLog = mongoose.model<IFoodLog>('FoodLog', FoodLogSchema);

// --- Water Intake ---
export interface IWaterLog extends Document {
  userId: mongoose.Types.ObjectId;
  date: Date;
  glasses: number;
  target: number;
}

const WaterLogSchema = new Schema<IWaterLog>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, required: true },
  glasses: { type: Number, default: 0 },
  target: { type: Number, default: 8 },
}, { timestamps: true });

export const WaterLog = mongoose.model<IWaterLog>('WaterLog', WaterLogSchema);

// --- Supplement Log ---
export interface ISupplementLog extends Document {
  userId: mongoose.Types.ObjectId;
  date: Date;
  supplementName: string;
  dosage: string;
  takenAt: Date;
  reminderTime?: string;
}

const SupplementLogSchema = new Schema<ISupplementLog>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, required: true },
  supplementName: { type: String, required: true },
  dosage: String,
  takenAt: Date,
  reminderTime: String,
}, { timestamps: true });

export const SupplementLog = mongoose.model<ISupplementLog>('SupplementLog', SupplementLogSchema);
