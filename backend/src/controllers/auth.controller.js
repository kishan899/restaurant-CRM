import User from '../models/user.model.js';
import Restaurant from '../models/restaurant.model.js';
import { signToken } from '../utils/jwt.utils.js';

const sendTokenResponse = (user, statusCode, res) => {
  const token = signToken({ id: user._id, role: user.role });
  user.password = undefined;
  res.status(statusCode).json({ success: true, token, data: { user } });
};

// POST /api/v1/auth/register
export const register = async (req, res, next) => {
  try {
    const { name, email, password, restaurantName } = req.body;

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
    const { email, password } = req.body;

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

// GET /api/v1/auth/me
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate('restaurant', 'name status');
    res.status(200).json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
};
