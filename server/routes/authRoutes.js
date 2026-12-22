import express from 'express';
import { register, login, logoutUser, createHrUser } from '../controllers/authController.js';
import { protect, requireRole } from '../middleware/authMiddleware.js';
import { getAccount, updateProfile, changePassword, updateNotifications, getActivity, markNotificationsRead } from '../controllers/accountController.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/users', protect, requireRole('HR'), createHrUser);
router.post('/logout', protect, logoutUser);
router.get('/me', protect, getAccount);
router.patch('/me', protect, updateProfile);
router.patch('/me/password', protect, changePassword);
router.patch('/me/notifications', protect, updateNotifications);
router.get('/me/activity', protect, getActivity);
router.post('/me/notifications/read', protect, markNotificationsRead);
export default router;
