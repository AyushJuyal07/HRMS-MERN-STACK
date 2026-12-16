import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { randomUUID } from 'crypto';
import RevokedToken from '../models/RevokedToken.js';

export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (typeof name !== 'string' || !name.trim() || name.length > 120 || typeof email !== 'string' || email.length > 254 || !/^\S+@\S+\.\S+$/.test(email) || typeof password !== 'string' || password.length < 12 || password.length > 128) {
      return res.status(400).json({ message: 'Provide a name, valid email, and password of at least 12 characters' });
    }

    await User.init();
    if (await User.exists({})) {
      return res.status(403).json({ message: 'Registration is closed. Ask an administrator to provision an account.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({ name: name.trim(), email: email.trim().toLowerCase(), password: hashedPassword, role: 'HR', bootstrapAdmin: true });
    res.status(201).json({ message: 'Initial HR account registered successfully' });
  } catch (err) {
    if (err.code === 11000) return res.status(403).json({ message: 'Registration is closed. Ask an administrator to provision an account.' });
    console.error('Registration failed:', err);
    res.status(500).json({ message: 'Unable to register account' });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (typeof email !== 'string' || typeof password !== 'string') return res.status(400).json({ message: 'Email and password are required' });
    if (!process.env.JWT_SECRET) return res.status(503).json({ message: 'Authentication is not configured' });
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.TOKEN_EXPIRES_IN || '2h', jwtid: randomUUID() }
    );

    res.status(200).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error('Login failed:', err);
    res.status(500).json({ message: 'Unable to sign in' });
  }
};

export const createHrUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (typeof name !== 'string' || !name.trim() || name.length > 120 || typeof email !== 'string' || email.length > 254 || !/^\S+@\S+\.\S+$/.test(email) || typeof password !== 'string' || password.length < 12 || password.length > 128) {
      return res.status(400).json({ message: 'Provide a name, valid email, and password between 12 and 128 characters' });
    }
    const user = await User.create({ name: name.trim(), email: email.trim().toLowerCase(), password: await bcrypt.hash(password, 10), role: 'HR' });
    res.status(201).json({ user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'An account with this email already exists' });
    if (err.name === 'ValidationError') return res.status(400).json({ message: 'Invalid account details' });
    console.error('HR account creation failed:', err);
    res.status(500).json({ message: 'Unable to create HR account' });
  }
};


export const logoutUser = async (req, res) => {
  try {
    if (req.user.jti && req.user.exp) {
      await RevokedToken.updateOne(
        { jti: req.user.jti },
        { $setOnInsert: { jti: req.user.jti, expiresAt: new Date(req.user.exp * 1000) } },
        { upsert: true }
      );
    }
    res.status(200).json({ message: 'User logged out successfully' });
  } catch {
    res.status(500).json({ message: 'Could not revoke the session' });
  }
};

