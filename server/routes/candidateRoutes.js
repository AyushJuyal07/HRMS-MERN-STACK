import express from 'express';
import { createCandidate, deleteCandidate, downloadCandidateResume, getAllCandidates, updateCandidateStatus } from '../controllers/candidateController.js';
import upload from '../middleware/upload.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/create', protect, upload.single('resume'), createCandidate);
router.get('/get', protect, getAllCandidates);
router.get('/:id/resume', protect, (req, res, next) => {
  if (req.user.role !== 'HR') return res.status(403).json({ message: 'HR access is required' });
  return downloadCandidateResume(req, res, next);
});
router.delete('/:id', protect, deleteCandidate);
router.patch('/update/:id', protect, updateCandidateStatus);

export default router;
