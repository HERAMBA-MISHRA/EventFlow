import mongoose from 'mongoose';
import { EMAIL_TEMPLATE_TYPES } from '../../shared/emailTemplates.js';

const emailTemplateSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    type: {
      type: String,
      required: true,
      enum: Object.keys(EMAIL_TEMPLATE_TYPES),
      default: 'general_announcement',
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 200,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 10000,
    },
    isDefault: {
      type: Boolean,
      default: false,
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

emailTemplateSchema.index({ eventId: 1, type: 1, updatedAt: -1 });

export default mongoose.model('EmailTemplate', emailTemplateSchema);
