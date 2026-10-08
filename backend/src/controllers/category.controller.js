import Category from '../models/category.model.js';
import MenuItem from '../models/menuItem.model.js';
import { buildCategoryTree } from '../utils/categoryTree.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../middleware/upload.middleware.js';

// GET /api/v1/categories  — returns full nested tree
export const getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find({ restaurant: req.user.restaurant });
    const tree = buildCategoryTree(categories);
    res.status(200).json({ success: true, data: { categories: tree } });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/categories/flat  — flat list (useful for dropdowns)
export const getCategoriesFlat = async (req, res, next) => {
  try {
    const categories = await Category.find({ restaurant: req.user.restaurant })
      .sort({ sortOrder: 1 })
      .populate('parent', 'name');
    res.status(200).json({ success: true, count: categories.length, data: { categories } });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/categories
export const createCategory = async (req, res, next) => {
  try {
    const { name, description, parent, sortOrder } = req.body;

    // Validate parent belongs to same restaurant
    if (parent) {
      const parentCat = await Category.findOne({ _id: parent, restaurant: req.user.restaurant });
      if (!parentCat) {
        return res.status(400).json({ success: false, message: 'Parent category not found.' });
      }
    }

    const lastSibling = await Category.findOne({ restaurant: req.user.restaurant, parent: parent || null })
      .sort({ sortOrder: -1, createdAt: -1 })
      .select('sortOrder');

    const category = await Category.create({
      restaurant: req.user.restaurant,
      name,
      description,
      parent: parent || null,
      sortOrder: sortOrder === undefined ? (lastSibling?.sortOrder ?? -1) + 1 : Number(sortOrder),
    });

    // Handle optional image upload
    if (req.file) {
      const result = await uploadToCloudinary(
        req.file.buffer,
        `restaurant-crm/${req.user.restaurant}/categories`
      );
      category.image = { url: result.secure_url, publicId: result.public_id };
      await category.save();
    }

    res.status(201).json({ success: true, data: { category } });
  } catch (err) {
    next(err);
  }
};

// PUT /api/v1/categories/:id
export const updateCategory = async (req, res, next) => {
  try {
    const { name, description, parent, sortOrder, isActive } = req.body;

    const category = await Category.findOne({ _id: req.params.id, restaurant: req.user.restaurant });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    // Prevent setting itself or a descendant as parent
    if (parent && parent.toString() === req.params.id) {
      return res.status(400).json({ success: false, message: 'A category cannot be its own parent.' });
    }

    const previousParentId = category.parent?.toString() || null;
    const nextParentId = parent !== undefined ? (parent || null) : previousParentId;

    if (name !== undefined) category.name = name;
    if (description !== undefined) category.description = description;
    if (parent !== undefined) category.parent = parent || null;
    if (sortOrder !== undefined) category.sortOrder = sortOrder;
    else if (nextParentId !== previousParentId) {
      const lastSibling = await Category.findOne({
        restaurant: req.user.restaurant,
        parent: nextParentId,
        _id: { $ne: category._id },
      }).sort({ sortOrder: -1, createdAt: -1 }).select('sortOrder');
      category.sortOrder = (lastSibling?.sortOrder ?? -1) + 1;
    }
    if (isActive !== undefined) category.isActive = isActive;

    // Handle image replacement
    if (req.file) {
      await deleteFromCloudinary(category.image?.publicId);
      const result = await uploadToCloudinary(
        req.file.buffer,
        `restaurant-crm/${req.user.restaurant}/categories`
      );
      category.image = { url: result.secure_url, publicId: result.public_id };
    }

    await category.save();
    res.status(200).json({ success: true, data: { category } });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/v1/categories/:id  — cascades to sub-categories and their items
export const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findOne({ _id: req.params.id, restaurant: req.user.restaurant });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    // Gather all descendant IDs recursively
    const getAllDescendantIds = async (parentId) => {
      const children = await Category.find({ parent: parentId, restaurant: req.user.restaurant });
      let ids = [parentId];
      for (const child of children) {
        ids = ids.concat(await getAllDescendantIds(child._id));
      }
      return ids;
    };

    const idsToDelete = await getAllDescendantIds(category._id);

    // Delete all menu items in these categories
    await MenuItem.deleteMany({ category: { $in: idsToDelete } });

    // Delete category images from Cloudinary
    const catsToDelete = await Category.find({ _id: { $in: idsToDelete } });
    await Promise.all(catsToDelete.map((c) => deleteFromCloudinary(c.image?.publicId)));

    // Delete all categories
    await Category.deleteMany({ _id: { $in: idsToDelete } });

    res.status(200).json({
      success: true,
      message: `Deleted category and ${idsToDelete.length - 1} sub-categories.`,
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/categories/:id/reorder
export const reorderCategory = async (req, res, next) => {
  try {
    const { sortOrder } = req.body;

    if (sortOrder === undefined) {
      return res.status(400).json({ success: false, message: 'sortOrder is required.' });
    }

    const category = await Category.findOneAndUpdate(
      { _id: req.params.id, restaurant: req.user.restaurant },
      { sortOrder },
      { new: true }
    );

    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    res.status(200).json({ success: true, data: { category } });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/categories/reorder — persist the complete order of one sibling group
export const reorderCategories = async (req, res, next) => {
  try {
    const { categoryIds, parentId = null } = req.body;
    if (!Array.isArray(categoryIds) || categoryIds.some((id) => !id) || new Set(categoryIds).size !== categoryIds.length) {
      return res.status(400).json({ success: false, message: 'A unique categoryIds list is required.' });
    }

    if (parentId) {
      const parentExists = await Category.exists({ _id: parentId, restaurant: req.user.restaurant });
      if (!parentExists) return res.status(400).json({ success: false, message: 'Parent category not found.' });
    }

    const siblings = await Category.find({
      restaurant: req.user.restaurant,
      parent: parentId || null,
      _id: { $in: categoryIds },
    }).select('_id');

    if (siblings.length !== categoryIds.length) {
      return res.status(400).json({ success: false, message: 'Categories must belong to the same menu level.' });
    }

    const siblingCount = await Category.countDocuments({ restaurant: req.user.restaurant, parent: parentId || null });
    if (siblingCount !== categoryIds.length) {
      return res.status(400).json({ success: false, message: 'Include every sibling category when saving the order.' });
    }

    await Category.bulkWrite(categoryIds.map((id, sortOrder) => ({
      updateOne: { filter: { _id: id, restaurant: req.user.restaurant }, update: { $set: { sortOrder } } },
    })));

    res.status(200).json({ success: true, data: { categoryIds } });
  } catch (err) {
    next(err);
  }
};
