import mongoose from 'mongoose';

const evaluationSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, required: true },
  judgeId: { type: mongoose.Schema.Types.ObjectId, required: true },
  registrationId: { type: mongoose.Schema.Types.ObjectId, required: true },
  marks: [{ _id: false, criterionId: String, value: Number }],
  notes: { type: String, default: '' },
  total: { type: Number, required: true },
  status: { type: String, enum: ['draft', 'submitted'], required: true },
  submittedAt: Date,
}, { timestamps: true });

evaluationSchema.index({ eventId: 1, judgeId: 1, registrationId: 1 }, { unique: true });
evaluationSchema.index({ eventId: 1, status: 1 });
export default mongoose.model('Evaluation', evaluationSchema);
