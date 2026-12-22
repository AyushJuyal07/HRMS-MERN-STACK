import express from 'express';
import {
  createLeave,
  getAllLeaves,
  updateLeaveStatus
} from '../controllers/leaveController.js';
import { protect, requireRole } from '../middleware/authMiddleware.js';
import upload from '../middleware/upload.js';
import { downloadLeaveDocument } from '../controllers/leaveController.js';

const router = express.Router();

router.use(protect, requireRole('HR'));
router.post('/create', upload.single('document'), createLeave);
router.get('/get', getAllLeaves);
router.get('/:id/document', downloadLeaveDocument);
router.patch('/update/:id', updateLeaveStatus);

export default router;
