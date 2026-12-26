import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';

const formatUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone || '',
  address: user.address || {},
  createdAt: user.createdAt,
  lastLoginAt: user.lastLoginAt,
});

// @desc    Register a new customer
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, phone, address } = req.body;

    if (!name || !email || !password) {
      res.status(400);
      throw new Error('Name, email, and password are required');
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      res.status(409);
      throw new Error('An account with this email already exists');
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: String(password),
      role: 'user', // Never accept role from public registration
      phone: phone ? String(phone).trim() : '',
      address: address && typeof address === 'object' ? {
        street: address.street || '',
        city: address.city || '',
        state: address.state || '',
        postalCode: address.postalCode || '',
        country: address.country || 'India',
      } : {},
      lastLoginAt: new Date(),
    });

    const token = generateToken(user._id, user.role);
    res.status(201).json({
      success: true,
      token,
      user: formatUser(user),
    });
  } catch (error) {
    next(error);
  }
};

const authenticateCredentials = async (email, password, requireAdmin = false) => {
  if (!email || !password) {
    const err = new Error('Please provide both email and password');
    err.statusCode = 400;
    throw err;
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user || !(await user.matchPassword(String(password)))) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }

  if (requireAdmin && user.role !== 'admin') {
    const err = new Error('Access denied. Administrator privileges required.');
    err.statusCode = 403;
    throw err;
  }

  if (user.isBlocked) {
    const err = new Error(
      user.blockedReason
        ? `Your account has been blocked: ${user.blockedReason}`
        : 'Your account has been blocked by the administrator. Please contact support.'
    );
    err.statusCode = 403;
    throw err;
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  return {
    token: generateToken(user._id, user.role),
    user: formatUser(user),
  };
};

// @desc    Authenticate user or admin & get token
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await authenticateCredentials(email, password, false);
    res.json({ success: true, ...result });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// @desc    Authenticate admin only & get token
// @route   POST /api/auth/admin-login
// @access  Public
export const adminLogin = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await authenticateCredentials(email, password, true);
    res.json({ success: true, ...result });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// @desc    Get current logged-in user profile
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res) => {
  res.json({
    success: true,
    user: formatUser(req.user),
  });
};

// @desc    Update current user profile
// @route   PUT /api/auth/profile
// @access  Private
export const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    if (req.body.name !== undefined) user.name = String(req.body.name).trim();
    if (req.body.phone !== undefined) user.phone = String(req.body.phone).trim();
    if (req.body.address && typeof req.body.address === 'object') {
      user.address = {
        street: req.body.address.street ?? user.address?.street ?? '',
        city: req.body.address.city ?? user.address?.city ?? '',
        state: req.body.address.state ?? user.address?.state ?? '',
        postalCode: req.body.address.postalCode ?? user.address?.postalCode ?? '',
        country: req.body.address.country ?? user.address?.country ?? 'India',
      };
    }

    if (req.body.newPassword) {
      if (!req.body.currentPassword) {
        res.status(400);
        throw new Error('Current password is required to set a new password');
      }
      const matches = await user.matchPassword(String(req.body.currentPassword));
      if (!matches) {
        res.status(401);
        throw new Error('Current password is incorrect');
      }
      user.password = String(req.body.newPassword);
    }

    const updated = await user.save();
    res.json({
      success: true,
      user: formatUser(updated),
    });
  } catch (error) {
    next(error);
  }
};
