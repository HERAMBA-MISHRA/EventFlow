import mongoose from 'mongoose';

const emailCampaignSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    organizerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organizer',
      required: true,
    },
    templateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmailTemplate',
      default: null,
    },
    kind: {
      type: String,
      enum: ['campaign', 'auto_confirmation', 'test', 'certificate'],
      default: 'campaign',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      maxlength: 10000,
    },
    recipientFilter: {
      scope: {
        type: String,
        enum: ['all_active', 'selected', 'filtered', 'single'],
        default: 'all_active',
      },
      q: { type: String, default: '' },
      status: { type: String, default: 'active' },
      registrationIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Registration' }],
    },
    totalRecipients: { type: Number, default: 0, min: 0 },
    pendingCount: { type: Number, default: 0, min: 0 },
    processingCount: { type: Number, default: 0, min: 0 },
    acceptedCount: { type: Number, default: 0, min: 0 },
    failedCount: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'completed_with_errors', 'failed'],
      default: 'pending',
      index: true,
    },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

emailCampaignSchema.index({ eventId: 1, createdAt: -1 });

export default mongoose.model('EmailCampaign', emailCampaignSchema);
