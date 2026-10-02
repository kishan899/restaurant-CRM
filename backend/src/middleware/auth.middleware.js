import { verifyToken } from '../utils/jwt.utils.js';
import User from '../models/user.model.js';
import Restaurant from '../models/restaurant.model.js';
// Verify JWT and attach user to req
export const protect = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ success: false, message: 'Not authorized. No token provided.' });
    }

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({ success: false, message: 'User no longer exists.' });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
  }
};

// Role guard — e.g. authorize('admin')
export const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: `Role '${req.user.role}' is not authorized for this action.`,
    });
  }
  next();
};

// Owner must have an approved restaurant to access certain routes
export const requireApproved = async (req, res, next) => {
  const restaurant = await Restaurant.findOne({ owner: req.user.id });

  if (!restaurant || restaurant.status !== 'approved') {
    return res.status(403).json({
      success: false,
      message: 'Your restaurant must be approved before you can perform this action.',
    });
  }

  req.user.restaurant = restaurant._id;
  next();
};

// Attach restaurant ID to req.user for all owner routes (approved or not)
export const attachRestaurant = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user.id });
    if (restaurant) req.user.restaurant = restaurant._id;
    next();
  } catch (err) {
    next(err);
  }
};
