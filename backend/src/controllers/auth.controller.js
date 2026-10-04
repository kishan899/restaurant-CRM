import User from '../models/user.model.js';
import Restaurant from '../models/restaurant.model.js';
import { signToken } from '../utils/jwt.utils.js';
import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { sendPasswordResetEmail } from '../utils/email.utils.js';

const sendTokenResponse = (user, statusCode, res) => {
  const token = signToken({ id: user._id, role: user.role });
  user.password = undefined;
  res.status(statusCode).json({ success: true, token, data: { user } });
};

// POST /api/v1/auth/register
export const register = async (req, res, next) => {
  try {
    const { name, password, restaurantName } = req.body;
    const email = String(req.body.email || '').trim().toLowerCase();

    if (!restaurantName) {
      return res.status(400).json({ success: false, message: 'Restaurant name is required.' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'Email already in use.' });
    }

    // Create owner account
    const user = await User.create({ name, email, password, role: 'owner' });

    // Create stub restaurant — status: pending until admin approves
    const restaurant = await Restaurant.create({
      owner: user._id,
      name: restaurantName,
    });

    // Link restaurant back to user
    user.restaurant = restaurant._id;
    await user.save({ validateBeforeSave: false });

    sendTokenResponse(user, 201, res);
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/auth/login
export const login = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const { password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Your account has been deactivated.' });
    }

    sendTokenResponse(user, 200, res);
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/auth/forgot-password
export const forgotPassword = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!email) return res.status(400).json({ success: false, message: 'Email is required.' });

    const user = await User.findOne({ email });
    // Keep the response generic so callers cannot enumerate owner accounts.
    if (!user) return res.status(200).json({ success: true, message: 'If that email belongs to an account, a reset link has been sent.' });

    const token = randomBytes(32).toString('hex');
    user.passwordResetTokenHash = createHash('sha256').update(token).digest('hex');
    user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    try {
      await sendPasswordResetEmail(user.email, token);
    } catch {
      user.passwordResetTokenHash = undefined;
      user.passwordResetExpiresAt = undefined;
      await user.save();
      return res.status(503).json({ success: false, message: 'Reset email could not be sent. Please try again later.' });
    }

    return res.status(200).json({ success: true, message: 'If that email belongs to an account, a reset link has been sent.' });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/auth/reset-password
export const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/i.test(token) || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ success: false, message: 'A valid reset link and a password of at least 6 characters are required.' });
    }

    const passwordResetTokenHash = createHash('sha256').update(token).digest('hex');
    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.findOneAndUpdate(
      { passwordResetTokenHash, passwordResetExpiresAt: { $gt: new Date() } },
      { $set: { password: hashedPassword }, $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1 } },
      { new: true, runValidators: true }
    );

    if (!user) return res.status(400).json({ success: false, message: 'This reset link is invalid or expired. Request a new one.' });
    return res.status(200).json({ success: true, message: 'Password updated. You can now sign in.' });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/auth/me
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate('restaurant', 'name status');
    res.status(200).json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
};
