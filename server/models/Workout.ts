import mongoose, { Schema, Document } from 'mongoose';

// --- Exercise ---
export interface IExercise extends Document {
  name: string;
  targetMuscles: string[];
  secondaryMuscles: string[];
  equipment: string;
  category: 'compound' | 'isolation' | 'cardio' | 'flexibility' | 'bodyweight';
  instructions: string[];
  commonMistakes: string[];
  animationUrl?: string;
  formThresholds?: Record<string, { min: number; max: number }>;
  restSeconds: number;
  createdBy: mongoose.Types.ObjectId;
}

const ExerciseSchema = new Schema<IExercise>({
  name: { type: String, required: true },
  targetMuscles: [String],
  secondaryMuscles: [String],
  equipment: { type: String, default: 'None' },
  category: { type: String, enum: ['compound', 'isolation', 'cardio', 'flexibility', 'bodyweight'], default: 'compound' },
  instructions: [String],
  commonMistakes: [String],
  animationUrl: String,
  formThresholds: { type: Schema.Types.Mixed },
  restSeconds: { type: Number, default: 90 },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

ExerciseSchema.index({ name: 'text' });
ExerciseSchema.index({ targetMuscles: 1 });

export const Exercise = mongoose.model<IExercise>('Exercise', ExerciseSchema);

// --- Workout Program ---
export interface IWorkoutDay {
  dayName: string;
  isRestDay: boolean;
  exercises: Array<{
    exerciseId: mongoose.Types.ObjectId;
    sets: number;
    repsMin: number;
    repsMax: number;
    restSeconds: number;
    tempo?: string;
    notes?: string;
  }>;
}

export interface IWorkoutWeek {
  weekNumber: number;
  days: IWorkoutDay[];
}

export interface IWorkoutProgram extends Document {
  name: string;
  description: string;
  durationWeeks: number;
  level: 'beginner' | 'intermediate' | 'advanced';
  goal: 'strength' | 'hypertrophy' | 'endurance' | 'fat_loss' | 'general';
  daysPerWeek: number;
  weeks: IWorkoutWeek[];
  createdBy: mongoose.Types.ObjectId;
  isPublic: boolean;
  assignedTo: mongoose.Types.ObjectId[];
}

const WorkoutProgramSchema = new Schema<IWorkoutProgram>({
  name: { type: String, required: true },
  description: String,
  durationWeeks: { type: Number, required: true },
  level: { type: String, enum: ['beginner', 'intermediate', 'advanced'] },
  goal: { type: String, enum: ['strength', 'hypertrophy', 'endurance', 'fat_loss', 'general'] },
  daysPerWeek: Number,
  weeks: [{
    weekNumber: Number,
    days: [{
      dayName: String,
      isRestDay: { type: Boolean, default: false },
      exercises: [{
        exerciseId: { type: Schema.Types.ObjectId, ref: 'Exercise' },
        sets: Number,
        repsMin: Number,
        repsMax: Number,
        restSeconds: Number,
        tempo: String,
        notes: String,
      }]
    }]
  }],
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  isPublic: { type: Boolean, default: false },
  assignedTo: [{ type: Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true });

export const WorkoutProgram = mongoose.model<IWorkoutProgram>('WorkoutProgram', WorkoutProgramSchema);

// --- Workout Session ---
export interface ISetLog {
  exerciseId: mongoose.Types.ObjectId;
  setNumber: number;
  reps: number;
  weightKg: number;
  rpe?: number;
  completedAt: Date;
  formScore?: number;
  notes?: string;
}

export interface IWorkoutSession extends Document {
  userId: mongoose.Types.ObjectId;
  programId?: mongoose.Types.ObjectId;
  weekNumber?: number;
  dayIndex?: number;
  workoutName: string;
  startedAt: Date;
  completedAt?: Date;
  durationMinutes?: number;
  setsLog: ISetLog[];
  totalVolume: number;
  caloriesBurned?: number;
  personalRecords: Array<{ exerciseId: mongoose.Types.ObjectId; type: string; value: number }>;
  notes?: string;
}

const WorkoutSessionSchema = new Schema<IWorkoutSession>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  programId: { type: Schema.Types.ObjectId, ref: 'WorkoutProgram' },
  weekNumber: Number,
  dayIndex: Number,
  workoutName: { type: String, required: true },
  startedAt: { type: Date, default: Date.now },
  completedAt: Date,
  durationMinutes: Number,
  setsLog: [{
    exerciseId: { type: Schema.Types.ObjectId, ref: 'Exercise' },
    setNumber: Number,
    reps: Number,
    weightKg: Number,
    rpe: Number,
    completedAt: { type: Date, default: Date.now },
    formScore: Number,
    notes: String,
  }],
  totalVolume: { type: Number, default: 0 },
  caloriesBurned: Number,
  personalRecords: [{
    exerciseId: { type: Schema.Types.ObjectId, ref: 'Exercise' },
    type: String,
    value: Number,
  }],
  notes: String,
}, { timestamps: true });

WorkoutSessionSchema.index({ userId: 1, startedAt: -1 });

export const WorkoutSession = mongoose.model<IWorkoutSession>('WorkoutSession', WorkoutSessionSchema);
