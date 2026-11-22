import Restaurant from '../models/restaurant.model.js';
import Category from '../models/category.model.js';
import MenuItem from '../models/menuItem.model.js';
import Table from '../models/table.model.js';
import mongoose from 'mongoose';
import { buildCategoryTree } from '../utils/categoryTree.js';
import { verifyToken } from '../utils/jwt.utils.js';

// GET /api/v1/public/restaurants
export const listRestaurants = async (req, res, next) => {
  try {
    const restaurants = await Restaurant.find({ status: 'approved' })
      .select('name description logo coverImage cuisineType address contact openingHours isAcceptingOrders')
      .sort({ name: 1 });

    res.status(200).json({ success: true, count: restaurants.length, data: { restaurants } });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/public/restaurants/:id
export const getRestaurant = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOne({ _id: req.params.id, status: 'approved' })
      .select('-owner -status -rejectionReason -tableCount');

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    }

    res.status(200).json({ success: true, data: { restaurant } });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/public/restaurants/:id/menu
// Returns full nested category tree with items embedded in each node
export const getPublicMenu = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    const { tableId, token } = req.query;
    const restaurant = await Restaurant.findOne({ _id: req.params.id, status: 'approved' })
      .select('name logo coverImage cuisineType openingHours address menuTheme description contact isAcceptingOrders');

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    }

    let table = req.resolvedTable || null;
    if (!table && (tableId || token)) {
      const tableQuery = { restaurant: restaurant._id };
      if (tableId) {
        if (!mongoose.Types.ObjectId.isValid(tableId)) {
          return res.status(404).json({ success: false, message: 'This table QR is invalid.' });
        }
        tableQuery._id = tableId;
      } else {
        tableQuery.qrToken = token;
      }

      table = await Table.findOne(tableQuery).select('tableNumber');
      if (!table) {
        return res.status(404).json({ success: false, message: 'This table QR is no longer active.' });
      }
    }

    const [categories, items] = await Promise.all([
      Category.find({ restaurant: req.params.id, isActive: true }),
      MenuItem.find({ restaurant: req.params.id, isAvailable: true }).sort({ sortOrder: 1 }),
    ]);

    // Build tree then attach items to each category node
    const attachItems = (tree) =>
      tree.map((node) => ({
        ...node,
        items: items
          .filter((item) => item.category.toString() === node._id.toString())
          .map((item) => item.toObject()),
        children: attachItems(node.children),
      }));

    const tree = attachItems(buildCategoryTree(categories));

    const tableContext = table ? { _id: table._id, tableNumber: table.tableNumber } : null;
    res.status(200).json({ success: true, data: { restaurant, table: tableContext, menu: tree } });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/public/menu/:token
// Resolve a short QR token to its table and restaurant before returning the menu.
export const getPublicMenuByToken = async (req, res, next) => {
  try {
    const token = req.params.token;
    let table = await Table.findOne({ qrToken: token }).select('_id restaurant tableNumber');

    // Resolve menu JWT links that were already printed before switching to short stored codes.
    if (!table) {
      try {
        const claims = verifyToken(token);
        if (claims.purpose === 'public-menu' && claims.tableId && claims.restaurantId && claims.tableNumber) {
          table = await Table.findOne({ _id: claims.tableId, restaurant: claims.restaurantId, tableNumber: claims.tableNumber }).select('_id restaurant tableNumber');
        }
      } catch { /* Not a legacy menu JWT; continue with short QR lookup. */ }
    }
    if (!table && /^[A-Za-z0-9_-]{22}$/.test(token)) {
      const legacyToken = Buffer.from(token, 'base64url');
      if (legacyToken.length === 16) {
        table = await Table.findOne({ qrToken: legacyToken.toString('hex') }).select('_id restaurant tableNumber');
      }
    }

    // Older printed QR cards used the table document ID as their URL code.
    if (!table && mongoose.Types.ObjectId.isValid(token) && token.length === 24) {
      table = await Table.findById(token).select('_id restaurant tableNumber');
    }

    if (!table) {
      return res.status(404).json({ success: false, message: 'This table QR is invalid or no longer active.' });
    }

    req.params.id = table.restaurant.toString();
    req.resolvedTable = table;
    return getPublicMenu(req, res, next);
  } catch (err) {
    return next(err);
  }
};
