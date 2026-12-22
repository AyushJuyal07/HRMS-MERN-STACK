import express from 'express';
import { aiStatus, draftHrContent } from '../controllers/aiController.js';
import { protect, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protect, requireRole('HR'));
router.get('/status', aiStatus);
router.post('/draft', draftHrContent);

export default router;
