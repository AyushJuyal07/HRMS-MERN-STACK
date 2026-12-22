import Candidate from '../models/Candidate.js';
import {
  analyzeCandidateResume,
  generateCandidateInterviewQuestions,
  saveCandidateAiNotes,
  searchCandidatesByMeaning
} from '../services/candidateAiService.js';

const validId = id => /^[a-f\d]{24}$/i.test(id || '');
const publicCandidate = candidate => {
  if (!candidate) return null;
  const data = candidate.toObject ? candidate.toObject() : { ...candidate };
  delete data.aiEmbedding;
  return data;
};

export const analyzeResume = async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid candidate id' });
  try {
    const candidate = await analyzeCandidateResume(req.params.id);
    return res.status(200).json({ candidate: publicCandidate(candidate) });
  } catch (error) {
    if (error.status === 404) return res.status(404).json({ message: error.message });
    const candidate = await Candidate.findById(req.params.id).catch(() => null);
    return res.status(error.code === 'AI_NOT_CONFIGURED' || error.code === 'AI_DISABLED' ? 503 : 502)
      .json({ message: error.message || 'Resume analysis failed', candidate: publicCandidate(candidate) });
  }
};

export const updateCandidateAiNotes = async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid candidate id' });
  try {
    const candidate = await saveCandidateAiNotes(req.params.id, req.body || {});
    return res.status(200).json({ candidate: publicCandidate(candidate), embeddingReady: Boolean(candidate.aiAnalysis.embeddingModel) });
  } catch (error) {
    return res.status(error.status || 500).json({ message: error.message || 'Could not save AI notes' });
  }
};

export const getInterviewQuestions = async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid candidate id' });
  const focus = req.body?.focus;
  if (focus !== undefined && (typeof focus !== 'string' || focus.length > 500)) return res.status(400).json({ message: 'Focus must be 500 characters or fewer' });
  try {
    const candidate = await Candidate.findById(req.params.id);
    if (!candidate) return res.status(404).json({ message: 'Candidate not found' });
    const result = await generateCandidateInterviewQuestions(candidate, focus?.trim());
    return res.status(200).json(result);
  } catch (error) {
    return res.status(error.code === 'AI_NOT_CONFIGURED' || error.code === 'AI_DISABLED' ? 503 : 502)
      .json({ message: error.message || 'Could not generate interview questions' });
  }
};

export const aiCandidateSearch = async (req, res) => {
  try {
    const status = req.body?.status;
    const position = req.body?.position;
    if (status && !['New', 'Scheduled', 'Ongoing', 'Selected', 'Rejected'].includes(status)) return res.status(400).json({ message: 'Invalid candidate status filter' });
    if (position !== undefined && (typeof position !== 'string' || position.length > 120)) return res.status(400).json({ message: 'Invalid position filter' });
    const results = await searchCandidatesByMeaning(req.body?.query, { status, position });
    return res.status(200).json({ results });
  } catch (error) {
    return res.status(error.status || (error.code === 'AI_NOT_CONFIGURED' || error.code === 'AI_DISABLED' ? 503 : 502))
      .json({ message: error.message || 'AI candidate search failed' });
  }
};
