import mongoose, { Schema, Document } from 'mongoose';

export interface IMembershipPlan extends Document {
  name: string;
  priceMonthly: number;
  priceAnnual: number;
  features: string[];
  colorAccent: string;
  trialDays: number;
  maxFreezeDays: number;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: Date;
}

const MembershipPlanSchema = new Schema<IMembershipPlan>({
  name: { type: String, required: true, unique: true },
  priceMonthly: { type: Number, required: true },
  priceAnnual: { type: Number, required: true },
  features: [{ type: String }],
  colorAccent: { type: String, default: '#CCFF00' },
  trialDays: { type: Number, default: 0 },
  maxFreezeDays: { type: Number, default: 14 },
  isFeatured: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.model<IMembershipPlan>('MembershipPlan', MembershipPlanSchema);

// --- Membership (user's active membership) ---

export interface IMembership extends Document {
  userId: mongoose.Types.ObjectId;
  planId: mongoose.Types.ObjectId;
  status: 'active' | 'frozen' | 'expired' | 'cancelled' | 'trial';
  startDate: Date;
  endDate: Date;
  billingCycle: 'monthly' | 'annual';
  autoRenew: boolean;
  freezeStartDate?: Date;
  freezeEndDate?: Date;
  freezeDaysUsed: number;
  paymentId?: string;
  cancelledAt?: Date;
  cancelReason?: string;
}

const MembershipSchema = new Schema<IMembership>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  planId: { type: Schema.Types.ObjectId, ref: 'MembershipPlan', required: true },
  status: { type: String, enum: ['active', 'frozen', 'expired', 'cancelled', 'trial'], default: 'active' },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  billingCycle: { type: String, enum: ['monthly', 'annual'], default: 'monthly' },
  autoRenew: { type: Boolean, default: false },
  freezeStartDate: Date,
  freezeEndDate: Date,
  freezeDaysUsed: { type: Number, default: 0 },
  paymentId: String,
  cancelledAt: Date,
  cancelReason: String,
}, { timestamps: true });

MembershipSchema.index({ userId: 1 });
MembershipSchema.index({ status: 1 });
MembershipSchema.index({ endDate: 1 });

export const Membership = mongoose.model<IMembership>('Membership', MembershipSchema);
