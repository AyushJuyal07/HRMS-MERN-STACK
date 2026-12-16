import mongoose from 'mongoose';

const candidateAiAnalysisSchema = new mongoose.Schema({
  status: { type: String, enum: ['not_configured', 'pending', 'completed', 'failed', 'edited'], default: 'not_configured' },
  summary: { type: String, default: '' },
  experienceSummary: { type: String, default: '' },
  skills: { type: [String], default: [] },
  searchProfile: { type: String, default: '' },
  model: { type: String, default: '' },
  embeddingModel: { type: String, default: '' },
  analyzedAt: { type: Date, default: null },
  error: { type: String, default: '' }
}, { _id: false });

const candidateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    phoneNumber: { type: String, required: true },
    position: { type: String, required: true },
    experience: { type: Number, required: true },
    resumeUrl: { type: String, required: true }, 
    status: {
    type: String,
    enum: ['New', 'Scheduled', 'Ongoing', 'Selected', 'Rejected'],
    default: 'New'
  },
    aiAnalysis: { type: candidateAiAnalysisSchema, default: () => ({}) },
    aiEmbedding: { type: [Number], select: false, default: undefined }
  },
  { timestamps: true }
);

const Candidate = mongoose.model('Candidate', candidateSchema);
export default Candidate;
