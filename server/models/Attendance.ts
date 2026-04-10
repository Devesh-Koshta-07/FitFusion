import mongoose, { Schema, Document } from 'mongoose';

export interface IAttendance extends Document {
  userId: mongoose.Types.ObjectId;
  checkedInAt: Date;
  method: 'qr_scan' | 'manual' | 'admin_override';
  deviceLat?: number;
  deviceLng?: number;
  isFlagged: boolean;
  flagReason?: string;
  qrToken?: string;
}

const AttendanceSchema = new Schema<IAttendance>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  checkedInAt: { type: Date, default: Date.now },
  method: { type: String, enum: ['qr_scan', 'manual', 'admin_override'], default: 'qr_scan' },
  deviceLat: Number,
  deviceLng: Number,
  isFlagged: { type: Boolean, default: false },
  flagReason: String,
  qrToken: String,
}, { timestamps: true });

AttendanceSchema.index({ userId: 1, checkedInAt: -1 });
AttendanceSchema.index({ checkedInAt: -1 });
AttendanceSchema.index({ isFlagged: 1 });

export default mongoose.model<IAttendance>('Attendance', AttendanceSchema);
