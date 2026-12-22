import Candidate from '../models/Candidate.js';
import path from 'path';
import { uploadDirectory } from '../middleware/upload.js';

export const createCandidate = async (req, res) => {
  try {
    const { name, email, phoneNumber, position, experience } = req.body;
    const resumeUrl = req.file.filename;

    const candidate = await Candidate.create({
      name,
      email,
      phoneNumber,
      position,
      experience,
      resumeUrl,
    });

    res.status(201).json({ message: 'Candidate created', candidate });
  } catch (err) {
    res.status(500).json({ message: 'Error creating candidate', error: err.message });
  }
};

export const downloadCandidateResume = async (req, res, next) => {
  const { id } = req.params;
  if (!/^[a-f\d]{24}$/i.test(id)) {
    return res.status(400).json({ message: 'Invalid candidate ID' });
  }

  const candidate = await Candidate.findById(id).select('resumeUrl').lean();
  const filename = path.win32.basename(candidate?.resumeUrl || '');
  if (!filename || path.extname(filename).toLowerCase() !== '.pdf') {
    return res.status(404).json({ message: 'Resume not found' });
  }

  const downloadName = filename.replace(/^\d+-/, '') || 'resume.pdf';
  res.set('Cache-Control', 'private, no-store');
  res.download(filename, downloadName, { root: uploadDirectory }, error => {
    if (!error) return;
    if (res.headersSent) return next(error);
    if (error.status === 404) return res.status(404).json({ message: 'Resume file is missing' });
    return res.status(500).json({ message: 'Could not download resume' });
  });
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
    const candidate = await Candidate.findById(req.params.id);

    if (!candidate) {
      return res.status(404).json({ message: 'Candidate not found' });
    }

    // if (candidate.resumeUrl && fs.existsSync(candidate.resumeUrl)) {
    //   fs.unlinkSync(candidate.resumeUrl);
    // }

    await candidate.deleteOne();
    res.status(200).json({ message: 'Candidate deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting candidate' });
  }
};

export const updateCandidateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ message: 'Status is required' });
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
