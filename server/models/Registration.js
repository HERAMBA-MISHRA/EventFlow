import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const question = new mongoose.Schema({
  id: { type: String, required: true },
  label: { type: String, required: true },
  type: { type: String, required: true },
  required: Boolean,
  options: [String],
}, { _id: false });

const registrationSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, immutable: true },
  registrationId: { type: String, default: randomUUID, required: true, immutable: true, unique: true },
  fullName: { type: String, required: true, trim: true, maxlength: 120 },
  claimedBy: { type: mongoose.Schema.Types.ObjectId, select: false },
  claimedAt: { type: Date, select: false },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
  answers: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
  questions: [question],
  status: { type: String, enum: ['active', 'cancelled', 'removed'], default: 'active', required: true },
  registeredAt: { type: Date, default: Date.now, immutable: true, required: true },
}, { timestamps: true });

registrationSchema.index({ eventId: 1, email: 1 }, { unique: true });
registrationSchema.index({ claimedBy: 1, registeredAt: -1 });
registrationSchema.index({ email: 1, claimedBy: 1 });
registrationSchema.index({ eventId: 1, status: 1, registeredAt: -1 });

export default mongoose.model('Registration', registrationSchema);
