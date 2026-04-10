import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  email: string;
  phone?: string;
  password?: string;
  firstName: string;
  lastName: string;
  role: 'member' | 'trainer' | 'admin';
  authProvider: 'local' | 'google';
  googleId?: string;
  avatar?: string;
  dateOfBirth?: Date;
  gender?: 'male' | 'female' | 'other';
  height?: number; // cm
  weight?: number; // kg
  bodyFatPercentage?: number;
  fitnessGoal?: 'lose_fat' | 'build_muscle' | 'improve_fitness' | 'general_health';
  experienceLevel?: 'beginner' | 'intermediate' | 'advanced';
  trainingDaysPerWeek?: number;
  equipmentAccess?: 'full_gym' | 'limited' | 'bodyweight';
  dietaryPreference?: 'vegetarian' | 'non_vegetarian' | 'vegan' | 'jain';
  allergies?: string[];
  activityLevel?: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
  onboardingCompleted: boolean;
  fcmToken?: string;
  refreshToken?: string;
  dashboardWidgets?: string[];
  themeAccent?: string;
  darkMode: boolean;
  isActive: boolean;
  deletionScheduledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, unique: true, sparse: true, trim: true },
  password: { type: String, select: false },
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  role: { type: String, enum: ['member', 'trainer', 'admin'], default: 'member' },
  authProvider: { type: String, enum: ['local', 'google'], default: 'local' },
  googleId: { type: String, unique: true, sparse: true, trim: true },
  avatar: String,
  dateOfBirth: Date,
  gender: { type: String, enum: ['male', 'female', 'other'] },
  height: Number,
  weight: Number,
  bodyFatPercentage: Number,
  fitnessGoal: { type: String, enum: ['lose_fat', 'build_muscle', 'improve_fitness', 'general_health'] },
  experienceLevel: { type: String, enum: ['beginner', 'intermediate', 'advanced'] },
  trainingDaysPerWeek: { type: Number, min: 2, max: 6 },
  equipmentAccess: { type: String, enum: ['full_gym', 'limited', 'bodyweight'] },
  dietaryPreference: { type: String, enum: ['vegetarian', 'non_vegetarian', 'vegan', 'jain'] },
  allergies: [String],
  activityLevel: { type: String, enum: ['sedentary', 'lightly_active', 'moderately_active', 'very_active'] },
  onboardingCompleted: { type: Boolean, default: false },
  fcmToken: String,
  refreshToken: { type: String, select: false },
  dashboardWidgets: { type: [String], default: ['greeting', 'stats', 'workout', 'progress', 'announcements'] },
  themeAccent: { type: String, default: '#CCFF00' },
  darkMode: { type: Boolean, default: true },
  isActive: { type: Boolean, default: true },
  deletionScheduledAt: Date,
}, { timestamps: true });

UserSchema.index({ email: 1 });
UserSchema.index({ phone: 1 }, { sparse: true });
UserSchema.index({ googleId: 1 }, { sparse: true });
UserSchema.index({ role: 1 });

export default mongoose.model<IUser>('User', UserSchema);
