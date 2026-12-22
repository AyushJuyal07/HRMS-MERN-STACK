import express from 'express';
import authRoutes from './routes/authRoutes.js';
import candidateRoutes from './routes/candidateRoutes.js';
import employeeRoutes from './routes/employeeRoutes.js';
import leaveRoutes from './routes/leaveRoutes.js';
import aiRoutes from './routes/aiRoutes.js';

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/candidates', candidateRoutes);
router.use('/employees', employeeRoutes);
router.use('/leaves', leaveRoutes);
router.use('/ai', aiRoutes);

export default router;
