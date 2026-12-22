import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Candidate from '../models/Candidate.js';
import Employee from '../models/Employee.js';
import Leave from '../models/Leaves.js';

const categories = ['candidates', 'employees', 'leaves'];
const currentAccount = req => mongoose.isObjectIdOrHexString(req.user?.id)
  ? User.findById(req.user.id)
  : null;

const accountDetails = user => ({
  name: user.name,
  email: user.email,
  role: user.role,
  notifications: user.notifications,
});

export const getAccount = async (req, res) => {
  const user = await currentAccount(req);
  if (!user) return res.status(401).json({ message: 'Sign in to manage your account.' });
  return res.json({ account: accountDetails(user) });
};

export const updateProfile = async (req, res) => {
  const { name, email, currentPassword } = req.body || {};
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 120 ||
      normalizedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({ message: 'Enter a valid name and email address.' });
  }
  const user = await currentAccount(req);
  if (!user) return res.status(401).json({ message: 'Sign in to manage your account.' });

  const filter = { _id: user._id };
  const changes = { name: name.trim() };
  if (normalizedEmail !== user.email) {
    if (typeof currentPassword !== 'string' || !await bcrypt.compare(currentPassword, user.password)) {
      return res.status(400).json({ message: 'Enter your current password to change your email address.' });
    }
    filter.password = user.password;
    changes.email = normalizedEmail;
  }

  try {
    const updated = await User.findOneAndUpdate(filter, { $set: changes }, { new: true, runValidators: true });
    if (!updated) return res.status(409).json({ message: 'Your account changed. Reload and try again.' });
    return res.json({ account: accountDetails(updated) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'That email address is already in use.' });
    throw error;
  }
};

export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof currentPassword !== 'string' || !currentPassword || typeof newPassword !== 'string' ||
      newPassword.length < 12 || Buffer.byteLength(newPassword, 'utf8') > 72) {
    return res.status(400).json({ message: 'Enter your current password and a new password of at least 12 characters and at most 72 bytes.' });
  }
  const user = await currentAccount(req);
  if (!user) return res.status(401).json({ message: 'Sign in to manage your account.' });
  if (!await bcrypt.compare(currentPassword, user.password)) {
    return res.status(400).json({ message: 'The current password is incorrect.' });
  }
  if (await bcrypt.compare(newPassword, user.password)) {
    return res.status(400).json({ message: 'Choose a password different from your current one.' });
  }
  const password = await bcrypt.hash(newPassword, 10);
  const updated = await User.updateOne({ _id: user._id, password: user.password }, { $set: { password } });
  if (!updated.matchedCount) return res.status(409).json({ message: 'Your password changed. Reload and try again.' });
  return res.json({ message: 'Password changed.' });
};

export const updateNotifications = async (req, res) => {
  const settings = req.body || {};
  if (!categories.every(category => typeof settings[category] === 'boolean')) {
    return res.status(400).json({ message: 'Provide a notification preference for each category.' });
  }
  const user = await currentAccount(req);
  if (!user) return res.status(401).json({ message: 'Sign in to manage your account.' });
  user.notifications = Object.fromEntries(categories.map(category => [category, settings[category]]));
  await user.save();
  return res.json({ account: accountDetails(user) });
};

export const getActivity = async (req, res) => {
  const user = await currentAccount(req);
  if (!user) return res.status(401).json({ message: 'Sign in to open your activity.' });
  if (user.role !== 'HR') return res.json({ inbox: [], notifications: [], readAt: null });
  const now = new Date();
  const since = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const [pending, candidates, employees, leaves] = await Promise.all([
    Leave.find({ status: 'Pending' }).select('employee createdAt').populate('employee', 'name').sort({ createdAt: -1 }).limit(12).lean(),
    user.notifications.candidates ? Candidate.find({ createdAt: { $gte: since } }).select('name createdAt').sort({ createdAt: -1 }).limit(12).lean() : [],
    user.notifications.employees ? Employee.find({ createdAt: { $gte: since } }).select('name createdAt').sort({ createdAt: -1 }).limit(12).lean() : [],
    user.notifications.leaves ? Leave.find({ updatedAt: { $gte: since } }).select('employee status updatedAt').populate('employee', 'name').sort({ updatedAt: -1 }).limit(12).lean() : [],
  ]);
  const inbox = pending.map(leave => ({
    id: String(leave._id), title: `Leave request from ${leave.employee?.name || 'an employee'}`,
    date: leave.createdAt, destination: '/dashboard/leaves',
  }));
  const notifications = [
    ...candidates.map(({ _id, name, createdAt }) => ({ id: `candidate-${_id}`, title: `Candidate added: ${name}`, date: createdAt, destination: '/dashboard/candidates' })),
    ...employees.map(({ _id, name, createdAt }) => ({ id: `employee-${_id}`, title: `Employee added: ${name}`, date: createdAt, destination: '/dashboard/employees' })),
    ...leaves.map(({ _id, employee, status, updatedAt }) => ({
      id: `leave-${_id}`, title: `Leave for ${employee?.name || 'an employee'}: ${status}`,
      date: updatedAt, destination: '/dashboard/leaves',
    })),
  ].sort((left, right) => right.date - left.date).slice(0, 12);
  return res.json({ inbox, notifications, readAt: user.notificationsReadAt, asOf: now });
};

export const markNotificationsRead = async (req, res) => {
  const { asOf } = req.body || {};
  const timestamp = typeof asOf === 'string' ? Date.parse(asOf) : NaN;
  if (!Number.isFinite(timestamp) || timestamp > Date.now()) {
    return res.status(400).json({ message: 'Refresh notifications and try again.' });
  }
  const user = await currentAccount(req);
  if (!user) return res.status(401).json({ message: 'Sign in to open your activity.' });
  const updated = await User.findByIdAndUpdate(
    user._id, { $max: { notificationsReadAt: new Date(timestamp) } }, { new: true }
  );
  if (!updated) return res.status(401).json({ message: 'Sign in to open your activity.' });
  return res.json({ readAt: updated.notificationsReadAt });
};
