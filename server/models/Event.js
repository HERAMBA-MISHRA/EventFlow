import mongoose from 'mongoose';
import { fieldTypes, mandatoryFields } from '../../shared/registrationForm.js';

export const EVENT_QUOTA_LIMIT = 5;

/**
 * Event Schema for EventFlow
 * Tracks event lifecycle from draft creation, custom registration forms,
 * judging rubrics, up to completion.
 */
const formFieldSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true, trim: true },
    type: {
      type: String,
      required: true,
      enum: Object.keys(fieldTypes),
      default: 'text',
    },
    required: { type: Boolean, default: false },
    options: [{ type: String, trim: true }],
    placeholder: { type: String, trim: true },
    fixed: { type: Boolean, default: false }, // Fixed fields (e.g., Name, Email) cannot be removed
  },
  { _id: false }
);

const rubricCriteriaSchema = new mongoose.Schema(
  {
    id: String,
    weight: Number,
    order: Number,
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    maxScore: { type: Number, required: true, min: 1, max: 100, default: 10 },
  },
  { _id: false }
);

const eventSchema = new mongoose.Schema(
  {
    organizerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organizer',
      required: [true, 'Organizer ID is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      minlength: [3, 'Event title must be at least 3 characters long'],
      maxlength: [120, 'Event title cannot exceed 120 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Event slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    type: {
      type: String,
      required: [true, 'Event type is required'],
      enum: {
        values: ['Hackathon', 'Coding Contest', 'Pitching Competition', 'Workshop / Session', 'Other'],
        message: '{VALUE} is not a supported event type',
      },
      default: 'Hackathon',
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
      minlength: [10, 'Event description must be at least 10 characters long'],
      maxlength: [5000, 'Event description cannot exceed 5000 characters'],
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    registrationDeadline: {
      type: Date,
      required: [true, 'Registration deadline is required'],
    },
    locationType: {
      type: String,
      required: [true, 'Location type is required'],
      enum: ['in-person', 'virtual', 'hybrid'],
      default: 'in-person',
    },
    venueOrLink: {
      type: String,
      required: [true, 'Venue or virtual link is required'],
      trim: true,
      maxlength: [500, 'Venue or link cannot exceed 500 characters'],
    },
    capacity: {
      type: Number,
      required: [true, 'Capacity is required'],
      min: [1, 'Capacity must be at least 1'],
      max: [50000, 'Capacity cannot exceed 50,000'],
      default: 100,
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'completed', 'cancelled'],
      default: 'draft',
      index: true,
    },
    bannerUrl: {
      type: String,
      default: null,
    },
    registrationCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    formPublished: {
      type: Boolean,
      default: false,
    },
    emailTemplatesInitialized: {
      type: Boolean,
      select: false,
    },
    autoConfirmEmail: {
      type: Boolean,
      default: true,
    },
    formDetails: {
      title: { type: String, default: '' },
      description: { type: String, default: '' },
      instructions: { type: String, default: '' },
    },
    formSchema: {
      type: [formFieldSchema],
      default: () => [
        ...mandatoryFields,
        { id: 'collegeOrOrg', label: 'College / Organization', type: 'text', required: false, fixed: false },
        { id: 'phoneNumber', label: 'Phone Number', type: 'tel', required: false, fixed: false },
      ],
    },
    rubric: {
      type: [rubricCriteriaSchema],
      default: () => [
        { name: 'Innovation & Novelty', description: 'Originality and creativity of the solution', maxScore: 25 },
        { name: 'Technical Execution', description: 'Architecture, code quality, and implementation depth', maxScore: 25 },
        { name: 'Impact & Feasibility', description: 'Real-world utility and practical execution', maxScore: 25 },
        { name: 'Presentation & Pitch', description: 'Clarity, demo quality, and communication', maxScore: 25 },
      ],
    },
    registrationClosed: { type: Boolean, default: false },
    judgingStartedAt: Date,
    certificateTemplate: {
      type: new mongoose.Schema({ issuer: String, participationWording: String, winnerWording: String, signatory: String, logo: String }, { _id: false }),
      select: false,
    },
    tieDecisions: {
      type: [{ _id: false, scoreKey: Number, order: [String], decidedAt: Date }],
      select: false,
    },
    publishedResults: {
      type: new mongoose.Schema({
        publishedAt: Date,
        title: String,
        rows: [{ _id: false, registrationId: mongoose.Schema.Types.ObjectId, name: String, score: Number, rank: Number }],
      }, { _id: false }),
      select: false,
    },
    judgeInvitations: {
      type: [{
        name: String, email: String, tokenHash: String, expiresAt: Date, linkNonce: String,
        accountId: mongoose.Schema.Types.ObjectId, acceptedAt: Date, sentAt: Date,
        revokedAt: Date, accessVersion: Number,
      }],
      select: false,
    },
    judgingRoster: {
      type: [{ _id: false, registrationId: mongoose.Schema.Types.ObjectId, name: String, email: String }],
      select: false,
    },
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.__v;
        delete ret.judgeInvitations;
        delete ret.judgingRoster;
        delete ret.tieDecisions;
        delete ret.publishedResults;
        delete ret.certificateTemplate;
        return ret;
      },
    },
  }
);

eventSchema.index({ 'judgeInvitations.tokenHash': 1 }, { sparse: true });

// Helper to generate slug from title and random suffix
eventSchema.statics.generateSlug = function (title) {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const randomSuffix = Math.random().toString(36).substring(2, 8);
  return `${base || 'event'}-${randomSuffix}`;
};

const Event = mongoose.model('Event', eventSchema);

export default Event;
