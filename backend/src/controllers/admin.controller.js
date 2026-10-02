import Restaurant from '../models/restaurant.model.js';
import Category from '../models/category.model.js';
import MenuItem from '../models/menuItem.model.js';

// GET /api/v1/admin/restaurants?status=pending|approved|rejected
export const getAllRestaurants = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;

    const restaurants = await Restaurant.find(filter)
      .populate('owner', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: restaurants.length,
      data: { restaurants },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/admin/restaurants/:id
export const getRestaurantById = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id).populate('owner', 'name email');
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    }
    res.status(200).json({ success: true, data: { restaurant } });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/admin/restaurants/:id/approve
export const approveRestaurant = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findByIdAndUpdate(
      req.params.id,
      { status: 'approved', rejectionReason: null },
      { new: true }
    );

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    }

    res.status(200).json({ success: true, message: 'Restaurant approved.', data: { restaurant } });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/admin/restaurants/:id/reject
export const rejectRestaurant = async (req, res, next) => {
  try {
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({ success: false, message: 'Rejection reason is required.' });
    }

    const restaurant = await Restaurant.findByIdAndUpdate(
      req.params.id,
      { status: 'rejected', rejectionReason: reason },
      { new: true }
    );

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    }

    res.status(200).json({ success: true, message: 'Restaurant rejected.', data: { restaurant } });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/admin/stats
export const getStats = async (req, res, next) => {
  try {
    const [total, pending, approved, rejected, totalItems] = await Promise.all([
      Restaurant.countDocuments(),
      Restaurant.countDocuments({ status: 'pending' }),
      Restaurant.countDocuments({ status: 'approved' }),
      Restaurant.countDocuments({ status: 'rejected' }),
      MenuItem.countDocuments(),
    ]);

    res.status(200).json({
      success: true,
      data: { stats: { total, pending, approved, rejected, totalMenuItems: totalItems } },
    });
  } catch (err) {
    next(err);
  }
};
