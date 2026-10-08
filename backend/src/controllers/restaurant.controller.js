import Restaurant from '../models/restaurant.model.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../middleware/upload.middleware.js';

// GET /api/v1/restaurant/me
export const getMyRestaurant = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user.id });
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    }
    res.status(200).json({ success: true, data: { restaurant } });
  } catch (err) {
    next(err);
  }
};

// PUT /api/v1/restaurant/me
export const updateMyRestaurant = async (req, res, next) => {
  try {
    const allowedFields = [
      'name', 'description', 'cuisineType',
      'address', 'contact', 'openingHours', 'socialLinks',
      'menuTheme',
    ];

    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const restaurant = await Restaurant.findOneAndUpdate(
      { owner: req.user.id },
      updates,
      { new: true, runValidators: true }
    );

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    }

    res.status(200).json({ success: true, data: { restaurant } });
  } catch (err) {
    next(err);
  }
};

export const setOrderAvailability = async (req, res, next) => {
  try {
    if (typeof req.body.isAcceptingOrders !== 'boolean') {
      return res.status(400).json({ success: false, message: 'Order availability must be true or false.' });
    }

    const restaurant = await Restaurant.findOne({ owner: req.user.id });
    if (!restaurant) return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    if (restaurant.status !== 'approved' && req.body.isAcceptingOrders) {
      return res.status(403).json({ success: false, message: 'Your restaurant must be approved before accepting orders.' });
    }

    restaurant.isAcceptingOrders = req.body.isAcceptingOrders;
    await restaurant.save();
    res.status(200).json({ success: true, data: { restaurant } });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/restaurant/me/logo
export const uploadLogo = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an image file.' });
    }

    const restaurant = await Restaurant.findOne({ owner: req.user.id });
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    }

    // Delete old logo from Cloudinary if it exists
    await deleteFromCloudinary(restaurant.logo?.publicId);

    const result = await uploadToCloudinary(
      req.file.buffer,
      `restaurant-crm/${restaurant._id}/logo`
    );

    restaurant.logo = { url: result.secure_url, publicId: result.public_id };
    await restaurant.save();

    res.status(200).json({ success: true, data: { logo: restaurant.logo } });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/restaurant/me/cover
export const uploadCover = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an image file.' });
    }

    const restaurant = await Restaurant.findOne({ owner: req.user.id });
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    }

    await deleteFromCloudinary(restaurant.coverImage?.publicId);

    const result = await uploadToCloudinary(
      req.file.buffer,
      `restaurant-crm/${restaurant._id}/cover`
    );

    restaurant.coverImage = { url: result.secure_url, publicId: result.public_id };
    await restaurant.save();

    res.status(200).json({ success: true, data: { coverImage: restaurant.coverImage } });
  } catch (err) {
    next(err);
  }
};
