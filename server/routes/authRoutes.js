import express from 'express';
import { register, login, logoutUser, createHrUser } from '../controllers/authController.js';
import { protect, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/users', protect, requireRole('HR'), createHrUser);
router.post('/logout', protect, logoutUser);
export default router;
