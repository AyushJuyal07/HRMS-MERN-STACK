import express from 'express';
import { createCandidate, deleteCandidate, getAllCandidates, updateCandidateStatus } from '../controllers/candidateController.js';
import upload from '../middleware/upload.js';
import { protect, requireRole } from '../middleware/authMiddleware.js';
import { aiCandidateSearch, analyzeResume, getInterviewQuestions, updateCandidateAiNotes } from '../controllers/candidateAiController.js';

const router = express.Router();

router.use(protect, requireRole('HR'));
router.post('/ai-search', aiCandidateSearch);
router.post('/:id/ai/analyze', analyzeResume);
router.post('/:id/ai/interview-questions', getInterviewQuestions);
router.patch('/:id/ai-analysis', updateCandidateAiNotes);
router.post('/create', upload.single('resume'), createCandidate);
router.get('/get', getAllCandidates);
router.delete('/:id', deleteCandidate);
router.patch('/update/:id', updateCandidateStatus);

export default router;
