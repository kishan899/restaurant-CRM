import MenuItem from '../models/menuItem.model.js';
import Category from '../models/category.model.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../middleware/upload.middleware.js';

const parsePrices = (body) => {
  const hasPortions = body.halfPrice !== undefined || body.fullPrice !== undefined;
  if (!hasPortions) {
    if (body.price == null || body.price === '') return null;
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 0) return null;
    return { price, portionPrices: { half: null, full: null } };
  }
  const half = body.halfPrice == null || body.halfPrice === '' ? null : Number(body.halfPrice);
  const full = body.fullPrice == null || body.fullPrice === '' ? null : Number(body.fullPrice);
  if ([half, full].some(value => value !== null && (!Number.isFinite(value) || value < 0))) return null;
  if (half === null && full === null) {
    if (body.price == null || body.price === '') return null;
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 0) return null;
    return { price, portionPrices: { half: null, full: null } };
  }
  return { price: Math.min(...[half, full].filter(value => value !== null)), portionPrices: { half, full } };
};

// GET /api/v1/menu?category=<id>
export const getMenuItems = async (req, res, next) => {
  try {
    const filter = { restaurant: req.user.restaurant };
    if (req.query.category) filter.category = req.query.category;

    const items = await MenuItem.find(filter)
      .populate('category', 'name parent')
      .sort({ sortOrder: 1, createdAt: -1 });

    res.status(200).json({ success: true, count: items.length, data: { items } });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/menu
export const createMenuItem = async (req, res, next) => {
  try {
    const { name, description, category, isVeg, prepTime, sortOrder } = req.body;
    const pricing = parsePrices(req.body);
    if (!pricing) return res.status(400).json({ success: false, message: 'Enter valid prices for the selected portions.' });

    // Ensure category belongs to this restaurant
    const cat = await Category.findOne({ _id: category, restaurant: req.user.restaurant });
    if (!cat) {
      return res.status(400).json({ success: false, message: 'Category not found.' });
    }

    const item = await MenuItem.create({
      restaurant: req.user.restaurant,
      category,
      name,
      description,
      price: pricing.price,
      portionPrices: pricing.portionPrices,
      isVeg: isVeg === true || isVeg === 'true',
      prepTime: prepTime || null,
      sortOrder: sortOrder || 0,
    });

    // Handle optional image upload
    if (req.file) {
      const result = await uploadToCloudinary(
        req.file.buffer,
        `restaurant-crm/${req.user.restaurant}/menu`
      );
      item.image = { url: result.secure_url, publicId: result.public_id };
      await item.save();
    }

    res.status(201).json({ success: true, data: { item } });
  } catch (err) {
    next(err);
  }
};

// PUT /api/v1/menu/:id
export const updateMenuItem = async (req, res, next) => {
  try {
    const item = await MenuItem.findOne({ _id: req.params.id, restaurant: req.user.restaurant });
    if (!item) {
      return res.status(404).json({ success: false, message: 'Menu item not found.' });
    }

    const fields = ['name', 'description', 'isVeg', 'prepTime', 'sortOrder', 'category'];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) item[f] = req.body[f];
    });
    if (req.body.price !== undefined || req.body.halfPrice !== undefined || req.body.fullPrice !== undefined) {
      const pricing = parsePrices(req.body);
      if (!pricing) return res.status(400).json({ success: false, message: 'Enter valid prices for the selected portions.' });
      item.price = pricing.price;
      item.portionPrices = pricing.portionPrices;
    }

    // Handle image replacement
    if (req.file) {
      await deleteFromCloudinary(item.image?.publicId);
      const result = await uploadToCloudinary(
        req.file.buffer,
        `restaurant-crm/${req.user.restaurant}/menu`
      );
      item.image = { url: result.secure_url, publicId: result.public_id };
    }

    await item.save();
    res.status(200).json({ success: true, data: { item } });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/v1/menu/:id
export const deleteMenuItem = async (req, res, next) => {
  try {
    const item = await MenuItem.findOne({ _id: req.params.id, restaurant: req.user.restaurant });
    if (!item) {
      return res.status(404).json({ success: false, message: 'Menu item not found.' });
    }

    await deleteFromCloudinary(item.image?.publicId);
    await item.deleteOne();

    res.status(200).json({ success: true, message: 'Menu item deleted.' });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/menu/:id/toggle
export const toggleAvailability = async (req, res, next) => {
  try {
    const item = await MenuItem.findOne({ _id: req.params.id, restaurant: req.user.restaurant });
    if (!item) {
      return res.status(404).json({ success: false, message: 'Menu item not found.' });
    }

    item.isAvailable = !item.isAvailable;
    await item.save();

    res.status(200).json({
      success: true,
      message: `Item marked as ${item.isAvailable ? 'available' : 'unavailable'}.`,
      data: { isAvailable: item.isAvailable },
    });
  } catch (err) {
    next(err);
  }
};
