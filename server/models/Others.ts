import mongoose, { Schema, Document } from 'mongoose';

// --- Progress Photo ---
export interface IProgressPhoto extends Document {
  userId: mongoose.Types.ObjectId;
  s3Key: string;
  date: Date;
  notes?: string;
  bodyWeight?: number;
}

const ProgressPhotoSchema = new Schema<IProgressPhoto>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  s3Key: { type: String, required: true },
  date: { type: Date, default: Date.now },
  notes: String,
  bodyWeight: Number,
}, { timestamps: true });

ProgressPhotoSchema.index({ userId: 1, date: -1 });

export const ProgressPhoto = mongoose.model<IProgressPhoto>('ProgressPhoto', ProgressPhotoSchema);

// --- Body Measurement ---
export interface IBodyMeasurement extends Document {
  userId: mongoose.Types.ObjectId;
  date: Date;
  weight: number;
  bodyFatPercentage?: number;
  chest?: number;
  waist?: number;
  hips?: number;
  leftArm?: number;
  rightArm?: number;
  leftThigh?: number;
  rightThigh?: number;
  leftCalf?: number;
  rightCalf?: number;
  notes?: string;
}

const BodyMeasurementSchema = new Schema<IBodyMeasurement>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, default: Date.now },
  weight: { type: Number, required: true },
  bodyFatPercentage: Number,
  chest: Number,
  waist: Number,
  hips: Number,
  leftArm: Number,
  rightArm: Number,
  leftThigh: Number,
  rightThigh: Number,
  leftCalf: Number,
  rightCalf: Number,
  notes: String,
}, { timestamps: true });

BodyMeasurementSchema.index({ userId: 1, date: -1 });

export const BodyMeasurement = mongoose.model<IBodyMeasurement>('BodyMeasurement', BodyMeasurementSchema);

// --- Class Schedule ---
export interface IClassSchedule extends Document {
  name: string;
  type: 'yoga' | 'hiit' | 'zumba' | 'strength' | 'cardio' | 'other';
  instructorId: mongoose.Types.ObjectId;
  startTime: Date;
  durationMinutes: number;
  intensity: 'low' | 'medium' | 'high';
  maxCapacity: number;
  enrolledMembers: mongoose.Types.ObjectId[];
  waitlist: mongoose.Types.ObjectId[];
  description?: string;
  isRecurring: boolean;
  recurringDays?: number[];
}

const ClassScheduleSchema = new Schema<IClassSchedule>({
  name: { type: String, required: true },
  type: { type: String, enum: ['yoga', 'hiit', 'zumba', 'strength', 'cardio', 'other'] },
  instructorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  startTime: { type: Date, required: true },
  durationMinutes: { type: Number, default: 60 },
  intensity: { type: String, enum: ['low', 'medium', 'high'] },
  maxCapacity: { type: Number, default: 30 },
  enrolledMembers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  waitlist: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  description: String,
  isRecurring: { type: Boolean, default: false },
  recurringDays: [Number],
}, { timestamps: true });

ClassScheduleSchema.index({ startTime: 1 });
ClassScheduleSchema.index({ instructorId: 1 });

export const ClassSchedule = mongoose.model<IClassSchedule>('ClassSchedule', ClassScheduleSchema);

// --- PT Session ---
export interface IPTSession extends Document {
  trainerId: mongoose.Types.ObjectId;
  memberId: mongoose.Types.ObjectId;
  date: Date;
  durationMinutes: number;
  sessionType: 'assessment' | 'training' | 'checkin';
  status: 'booked' | 'completed' | 'cancelled' | 'no_show';
  exercisesCovered: string[];
  notes?: string;
  rating?: number;
}

const PTSessionSchema = new Schema<IPTSession>({
  trainerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  memberId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, required: true },
  durationMinutes: { type: Number, default: 60 },
  sessionType: { type: String, enum: ['assessment', 'training', 'checkin'], default: 'training' },
  status: { type: String, enum: ['booked', 'completed', 'cancelled', 'no_show'], default: 'booked' },
  exercisesCovered: [String],
  notes: String,
  rating: { type: Number, min: 1, max: 5 },
}, { timestamps: true });

PTSessionSchema.index({ trainerId: 1, date: -1 });
PTSessionSchema.index({ memberId: 1 });

export const PTSession = mongoose.model<IPTSession>('PTSession', PTSessionSchema);

// --- Challenge ---
export interface IChallenge extends Document {
  name: string;
  description: string;
  startDate: Date;
  endDate: Date;
  type: 'steps' | 'workouts' | 'attendance' | 'nutrition' | 'custom';
  targetValue: number;
  unit: string;
  participants: Array<{ userId: mongoose.Types.ObjectId; progress: number; joinedAt: Date }>;
  createdBy: mongoose.Types.ObjectId;
  isActive: boolean;
}

const ChallengeSchema = new Schema<IChallenge>({
  name: { type: String, required: true },
  description: String,
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  type: { type: String, enum: ['steps', 'workouts', 'attendance', 'nutrition', 'custom'] },
  targetValue: { type: Number, required: true },
  unit: { type: String, default: 'count' },
  participants: [{
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    progress: { type: Number, default: 0 },
    joinedAt: { type: Date, default: Date.now },
  }],
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export const Challenge = mongoose.model<IChallenge>('Challenge', ChallengeSchema);

// --- Badge ---
export interface IBadge extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  description: string;
  icon: string;
  earnedAt: Date;
  category: 'workout' | 'streak' | 'membership' | 'nutrition' | 'pr' | 'challenge';
}

const BadgeSchema = new Schema<IBadge>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  description: String,
  icon: { type: String, default: '🏆' },
  earnedAt: { type: Date, default: Date.now },
  category: { type: String, enum: ['workout', 'streak', 'membership', 'nutrition', 'pr', 'challenge'] },
}, { timestamps: true });

BadgeSchema.index({ userId: 1 });

export const Badge = mongoose.model<IBadge>('Badge', BadgeSchema);

// --- Announcement ---
export interface IAnnouncement extends Document {
  title: string;
  content: string;
  image?: string;
  createdBy: mongoose.Types.ObjectId;
  isActive: boolean;
}

const AnnouncementSchema = new Schema<IAnnouncement>({
  title: { type: String, required: true },
  content: { type: String, required: true },
  image: String,
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export const Announcement = mongoose.model<IAnnouncement>('Announcement', AnnouncementSchema);

// --- Audit Log ---
export interface IAuditLog extends Document {
  adminId: mongoose.Types.ObjectId;
  action: string;
  targetUserId?: mongoose.Types.ObjectId;
  details?: string;
  ipAddress?: string;
}

const AuditLogSchema = new Schema<IAuditLog>({
  adminId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, required: true },
  targetUserId: { type: Schema.Types.ObjectId, ref: 'User' },
  details: String,
  ipAddress: String,
}, { timestamps: true });

AuditLogSchema.index({ adminId: 1 });
AuditLogSchema.index({ createdAt: -1 });

export const AuditLog = mongoose.model<IAuditLog>('AuditLog', AuditLogSchema);
