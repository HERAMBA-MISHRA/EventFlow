import mongoose from 'mongoose';
import { randomBytes } from 'node:crypto';

const certificateSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, required: true, immutable: true },
  registrationId: { type: mongoose.Schema.Types.ObjectId, required: true, immutable: true },
  publicId: { type: String, required: true, immutable: true, default: () => randomBytes(24).toString('hex') },
  recipientName: { type: String, required: true, immutable: true },
  recipientEmail: { type: String, required: true, immutable: true },
  eventName: { type: String, required: true, immutable: true },
  eventDate: { type: Date, required: true, immutable: true },
  issuedAt: { type: Date, required: true, immutable: true },
  rank: { type: Number, min: 1, max: 3, immutable: true },
  issuer: { type: String, required: true, immutable: true },
  wording: { type: String, required: true, immutable: true },
  logo: { type: String, immutable: true },
  signatory: { type: String, immutable: true },
  verificationUrl: { type: String, required: true, immutable: true },
  eventType: { type: String, immutable: true },
  organizerName: { type: String, immutable: true },
  organizerId: { type: mongoose.Schema.Types.ObjectId, immutable: true },
  renderingVersion: { type: Number, immutable: true },
  status: { type: String, enum: ['valid', 'revoked'], default: 'valid' },
  revokedAt: Date,
  revokedBy: mongoose.Schema.Types.ObjectId,
  revocationReason: String,
  claimedBy: mongoose.Schema.Types.ObjectId,
  claimedAt: Date,
});

certificateSchema.index({ eventId: 1, registrationId: 1 }, { unique: true });
certificateSchema.index({ publicId: 1 }, { unique: true });
certificateSchema.index({ claimedBy: 1 });
certificateSchema.index({ issuedAt: -1, _id: -1 });
certificateSchema.index({ status: 1, issuedAt: -1, _id: -1 });

export default mongoose.model('Certificate', certificateSchema);
