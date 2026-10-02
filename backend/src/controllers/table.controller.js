import Table from '../models/table.model.js';

// @desc    Get all tables/QRs for the logged-in owner's restaurant
// @route   GET /api/v1/tables
// @access  Private (Owner only)
export const getTables = async (req, res, next) => {
  try {
    const tables = await Table.find({ restaurant: req.user.restaurant }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: tables.length, data: { tables } });
  } catch (err) {
    next(err);
  }
};

// @desc    Create a new table/QR (generates unique QR token automatically)
// @route   POST /api/v1/tables
// @access  Private (Owner only)
export const createTable = async (req, res, next) => {
  try {
    const tableNumber = typeof req.body.tableNumber === 'string' ? req.body.tableNumber.trim() : '';
    if (!tableNumber) return res.status(400).json({ success: false, message: 'Table name or number is required' });
    if (tableNumber.length > 80) return res.status(400).json({ success: false, message: 'Table name cannot exceed 80 characters' });

    const existingTable = await Table.findOne({ restaurant: req.user.restaurant, tableNumber });
    if (existingTable) return res.status(409).json({ success: false, message: `A table named "${tableNumber}" already exists in your restaurant` });

    const table = await Table.create({ restaurant: req.user.restaurant, tableNumber });
    res.status(201).json({ success: true, data: { table } });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete a table/QR
// @route   DELETE /api/v1/tables/:id
// @access  Private (Owner only)
export const deleteTable = async (req, res, next) => {
  try {
    const table = await Table.findOne({ _id: req.params.id, restaurant: req.user.restaurant });
    if (!table) return res.status(404).json({ success: false, message: 'QR not found' });

    await table.deleteOne();
    res.status(200).json({ success: true, message: 'QR deleted successfully' });
  } catch (err) {
    next(err);
  }
};

// @desc    Update a table/QR
// @route   PUT /api/v1/tables/:id
// @access  Private (Owner only)
export const updateTable = async (req, res, next) => {
  try {
    const tableNumber = typeof req.body.tableNumber === 'string' ? req.body.tableNumber.trim() : '';
    let table = await Table.findOne({ _id: req.params.id, restaurant: req.user.restaurant });
    if (!table) return res.status(404).json({ success: false, message: 'QR not found' });

    if (req.body.tableNumber !== undefined && !tableNumber) {
      return res.status(400).json({ success: false, message: 'Table name or number is required' });
    }
    if (tableNumber.length > 80) {
      return res.status(400).json({ success: false, message: 'Table name cannot exceed 80 characters' });
    }

    if (tableNumber && tableNumber !== table.tableNumber) {
      const existing = await Table.findOne({ restaurant: req.user.restaurant, tableNumber });
      if (existing) return res.status(409).json({ success: false, message: `A table named "${tableNumber}" already exists` });
      table.tableNumber = tableNumber;
    }

    await table.save();
    res.status(200).json({ success: true, data: { table } });
  } catch (err) {
    next(err);
  }
};
