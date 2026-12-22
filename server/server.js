import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import connectDB from './config/db.js';
import apiRoutes from './apiRoutes.js';
import { protect, requireRole } from './middleware/authMiddleware.js';
import { uploadDirectory } from './middleware/upload.js';
import Candidate from './models/Candidate.js';
import fs from 'fs';
import path from 'path';

dotenv.config();
const app = express();

// Middlewares
const allowedOrigins = process.env.CLIENT_ORIGIN?.split(',').map(value => value.trim()) || ['http://localhost:3000'];
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/candidates/:id/resume', protect, requireRole('HR'), async (req, res, next) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(400).json({ message: 'Invalid candidate id' });
    const candidate = await Candidate.findById(req.params.id).select('resumeUrl');
    if (!candidate?.resumeUrl) return res.status(404).json({ message: 'Resume not found' });
    const filename = path.basename(candidate.resumeUrl);
    const filePath = path.join(uploadDirectory, filename);
    if (!fs.existsSync(filePath)) return res.status(404).json({ message: 'Resume file is missing' });
    return res.download(filePath, filename);
  } catch (error) { next(error); }
});

// Routes
app.use('/api', apiRoutes);

app.use((err, req, res, next) => {
  if (err?.name === 'MulterError') return res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ message: err.message });
  if (err?.name === 'ValidationError' || err?.name === 'CastError') return res.status(400).json({ message: 'Invalid request data' });
  if (err?.status) return res.status(err.status).json({ message: err.message });
  console.error(err);
  return res.status(500).json({ message: 'Internal server error' });
});


// Server
const PORT = process.env.PORT || 5000;
if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is required');
  process.exit(1);
}
connectDB().then(() => app.listen(PORT, () => console.log(`Server running on port ${PORT}`)));
