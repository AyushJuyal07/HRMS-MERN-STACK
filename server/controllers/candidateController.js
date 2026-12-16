import Candidate from '../models/Candidate.js';
import fs from 'fs/promises';
import path from 'path';
import { hasPdfSignature, uploadDirectory } from '../middleware/upload.js';
import { analyzeCandidateResume } from '../services/candidateAiService.js';

export const createCandidate = async (req, res) => {
  try {
    const { name, email, phoneNumber, position, experience } = req.body;
    if (!req.file) return res.status(400).json({ message: 'A PDF resume is required' });
    if (!await hasPdfSignature(req.file.path)) {
      await fs.unlink(req.file.path).catch(() => {});
      return res.status(400).json({ message: 'Uploaded file is not a valid PDF' });
    }
    if (![name, email, phoneNumber, position].every(value => typeof value === 'string' && value.trim()) || !/^\S+@\S+\.\S+$/.test(email) || !Number.isFinite(Number(experience)) || Number(experience) < 0) {
      await fs.unlink(req.file.path).catch(() => {});
      return res.status(400).json({ message: 'Provide valid candidate details and non-negative experience' });
    }
    const resumeUrl = path.basename(req.file.path);

    const candidate = await Candidate.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phoneNumber,
      position: position.trim(),
      experience: Number(experience),
      resumeUrl,
    });

    let candidateWithAnalysis = candidate;
    try {
      candidateWithAnalysis = await analyzeCandidateResume(candidate._id);
    } catch {
      candidateWithAnalysis = await Candidate.findById(candidate._id).catch(() => candidate);
    }
    const responseCandidate = candidateWithAnalysis.toObject();
    delete responseCandidate.aiEmbedding;
    res.status(201).json({ message: 'Candidate created', candidate: responseCandidate });
  } catch (err) {
    if (req.file) await fs.unlink(req.file.path).catch(() => {});
    if (err.name === 'ValidationError') return res.status(400).json({ message: 'Invalid candidate data' });
    res.status(500).json({ message: 'Error creating candidate' });
  }
};


export const getAllCandidates = async (req, res) => {
  try {
    const candidates = await Candidate.find().sort({ createdAt: -1 });
    res.status(200).json(candidates);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching candidates' });
  }
};

export const deleteCandidate = async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(400).json({ message: 'Invalid candidate id' });
    const candidate = await Candidate.findById(req.params.id);

    if (!candidate) {
      return res.status(404).json({ message: 'Candidate not found' });
    }

    await candidate.deleteOne();
    if (candidate.resumeUrl) await fs.unlink(path.join(uploadDirectory, path.basename(candidate.resumeUrl))).catch(() => {});
    res.status(200).json({ message: 'Candidate deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting candidate' });
  }
};

export const updateCandidateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!/^[a-f\d]{24}$/i.test(id)) return res.status(400).json({ message: 'Invalid candidate id' });

    if (!['New', 'Scheduled', 'Ongoing', 'Selected', 'Rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid candidate status' });
    }

    const candidate = await Candidate.findById(id);
    if (!candidate) {
      return res.status(404).json({ message: 'Candidate not found' });
    }

    candidate.status = status;
    await candidate.save();

    res.status(200).json({ message: 'Status updated successfully' });
  } catch (err) {
    console.error('Error updating candidate status:', err);
    res.status(500).json({ message: 'Server error while updating status' });
  }
};
