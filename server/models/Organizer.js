import mongoose from 'mongoose';

/**
 * User / Organizer Schema for EventFlow.
 * Enforces email normalization, strict role immutability (admin, organizer, participant),
 * and safe serialization preventing sensitive passwordHash leaks.
 */
const organizerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
    },
    role: {
      type: String,
      enum: ['admin', 'organizer', 'participant'],
      default: 'organizer',
      immutable: true, // Prevents client or accidental role escalation
    },
    status: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
      index: true,
    },
    suspendedAt: {
      type: Date,
      default: null,
    },
    suspensionReason: {
      type: String,
      trim: true,
      maxlength: [500, 'Suspension reason cannot exceed 500 characters'],
      default: null,
    },
    registrationClaimHash: { type: String, select: false },
    registrationClaimExpiresAt: { type: Date, select: false },
    registrationClaimSentAt: { type: Date, select: false },
    sessionVersion: {
      type: Number,
      default: 0,
      min: 0,
    },
    eventCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    eventQuotaVersion: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform: (doc, ret) => {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

/**
 * Helper to produce a clean public representation of a user.
 */
organizerSchema.methods.toSafeObject = function () {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    role: this.role,
    status: this.status || 'active',
    suspendedAt: this.suspendedAt || null,
    suspensionReason: this.suspensionReason || null,
    eventCount: this.eventCount ?? 0,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

const Organizer = mongoose.model('Organizer', organizerSchema);
export const User = Organizer;

export default Organizer;
