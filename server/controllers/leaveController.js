import Leave from '../models/Leaves.js';
import Employee from '../models/Employee.js';
import fs from 'fs/promises';
import path from 'path';
import { hasPdfSignature, uploadDirectory } from '../middleware/upload.js';

const businessDay = date => new Intl.DateTimeFormat('en-CA', {
  timeZone: process.env.BUSINESS_TIME_ZONE || 'Asia/Kolkata',
  year: 'numeric', month: '2-digit', day: '2-digit'
}).format(date);

export const createLeave = async (req, res) => {
  try {
    const { employeeId, date, reason } = req.body;
    if (req.file && !await hasPdfSignature(req.file.path)) {
      await fs.unlink(req.file.path).catch(() => {});
      return res.status(400).json({ message: 'Uploaded file is not a valid PDF' });
    }
    if (!/^[a-f\d]{24}$/i.test(employeeId || '') || !date || Number.isNaN(Date.parse(date)) || typeof reason !== 'string' || !reason.trim() || reason.length > 1000) {
      if (req.file) await fs.unlink(req.file.path).catch(() => {});
      return res.status(400).json({ message: 'Provide a valid employee, date, and reason (up to 1000 characters)' });
    }

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      if (req.file) await fs.unlink(req.file.path).catch(() => {});
      return res.status(404).json({ message: 'Employee not found' });
    }
    const today = businessDay(new Date());
    const currentAttendance = employee.attendanceStatus.find(entry => businessDay(entry.date) === today);
    if (currentAttendance?.status !== 'Present') {
      if (req.file) await fs.unlink(req.file.path).catch(() => {});
      return res.status(400).json({ message: 'Only employees marked Present today can apply for leave' });
    }

    const leave = await Leave.create({
      employee: employeeId,
      date,
      reason: reason.trim(),
      status: 'Pending',
      documentUrl: req.file ? path.basename(req.file.path) : undefined
    });
    const populated = await leave.populate('employee', 'name email profileUrl department position');
    res.status(201).json({ message: 'Leave applied successfully', leave: populated });
  } catch (err) {
    if (req.file) await fs.unlink(req.file.path).catch(() => {});
    if (err.name === 'ValidationError' || err.name === 'CastError') return res.status(400).json({ message: 'Invalid leave data' });
    res.status(500).json({ message: 'Error creating leave' });
  }
};

export const getAllLeaves = async (req, res) => {
  try {
    const leaves = await Leave.find().populate('employee', 'name email profileUrl department position').sort({ createdAt: -1 });
    res.status(200).json(leaves);
  } catch {
    res.status(500).json({ message: 'Error fetching leaves' });
  }
};

export const updateLeaveStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!/^[a-f\d]{24}$/i.test(id)) return res.status(400).json({ message: 'Invalid leave id' });
    if (!['Approved', 'Rejected', 'Pending'].includes(status)) return res.status(400).json({ message: 'Invalid leave status' });
    const leave = await Leave.findById(id);
    if (!leave) return res.status(404).json({ message: 'Leave not found' });
    leave.status = status;
    await leave.save();
    res.status(200).json({ message: 'Leave status updated', leave });
  } catch (err) {
    if (err.name === 'ValidationError' || err.name === 'CastError') return res.status(400).json({ message: 'Invalid leave data' });
    res.status(500).json({ message: 'Error updating leave' });
  }
};

export const downloadLeaveDocument = async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(400).json({ message: 'Invalid leave id' });
    const leave = await Leave.findById(req.params.id).select('documentUrl');
    if (!leave?.documentUrl) return res.status(404).json({ message: 'Leave document not found' });
    const filename = path.basename(leave.documentUrl);
    return res.download(path.join(uploadDirectory, filename), filename, error => {
      if (error && !res.headersSent) res.status(404).json({ message: 'Document file is missing' });
    });
  } catch {
    return res.status(500).json({ message: 'Unable to download document' });
  }
};
