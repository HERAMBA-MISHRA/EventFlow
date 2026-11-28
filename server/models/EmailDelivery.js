import mongoose from 'mongoose';

const emailDeliverySchema = new mongoose.Schema(
  {
    campaignId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmailCampaign',
      required: true,
      index: true,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    templateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmailTemplate',
      default: null,
    },
    registrationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Registration',
      default: null,
      index: true,
    },
    certificateId: { type: mongoose.Schema.Types.ObjectId, ref: 'Certificate' },
    recipientName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    recipientEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
    kind: {
      type: String,
      enum: ['campaign', 'auto_confirmation', 'test', 'certificate'],
      default: 'campaign',
      required: true,
    },
    idempotencyKey: {
      type: String,
      default: undefined,
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'provider_accepted', 'failed', 'delivered', 'bounced'],
      default: 'pending',
      required: true,
      index: true,
    },
    attemptCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    provider: {
      type: String,
      enum: ['gmail', 'resend', 'mailjet'],
      default: null,
    },
    providerMessageId: {
      type: String,
      default: null,
    },
    lastError: {
      type: String,
      default: null,
      maxlength: 500,
    },
    processingStartedAt: {
      type: Date,
      default: null,
    },
    uncertainSince: {
      type: Date,
      default: null,
    },
    sentAt: {
      type: Date,
      default: null,
    },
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

emailDeliverySchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });
emailDeliverySchema.index({ campaignId: 1, status: 1, createdAt: 1 });
emailDeliverySchema.index({ status: 1, processingStartedAt: 1 });

export default mongoose.model('EmailDelivery', emailDeliverySchema);
