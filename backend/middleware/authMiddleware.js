import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401);
      throw new Error('Not authorized — missing authentication token');
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      res.status(401);
      throw new Error('Not authorized — user no longer exists');
    }

    if (user.isBlocked) {
      res.status(403);
      throw new Error(
        user.blockedReason
          ? `Your account has been blocked: ${user.blockedReason}`
          : 'Your account has been blocked by the administrator. Please contact support.'
      );
    }

    req.user = user;
    next();
  } catch (error) {
    if (res.statusCode === 200) res.status(401);
    next(new Error(error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError'
      ? 'Not authorized — invalid or expired token'
      : error.message));
  }
};

export const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  res.status(403);
  next(new Error('Access denied — administrator privileges required'));
};
