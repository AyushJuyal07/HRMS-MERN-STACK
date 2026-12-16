import jwt from 'jsonwebtoken';
import RevokedToken from '../models/RevokedToken.js';

export const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer '))
    return res.status(401).json({ message: 'Unauthorized: No token provided' });

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.jti && await RevokedToken.exists({ jti: decoded.jti })) {
      return res.status(401).json({ message: 'Unauthorized: Token has been revoked' });
    }
    req.user = decoded; 
    req.token = token;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Unauthorized: Token expired or invalid' });
  }
};

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  next();
};
