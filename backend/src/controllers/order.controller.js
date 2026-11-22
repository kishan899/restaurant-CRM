import mongoose from 'mongoose';
import Order from '../models/order.model.js';
import OrderCounter from '../models/orderCounter.model.js';
import Restaurant from '../models/restaurant.model.js';
import MenuItem from '../models/menuItem.model.js';
import Table from '../models/table.model.js';
import GuestAddress from '../models/guestAddress.model.js';
import { validGuestSession } from '../utils/guestSession.js';
import { verifyToken } from '../utils/jwt.utils.js';
import { emitRestaurantEvent } from '../realtime/socket.js';
import { sendNewOrderPush } from '../utils/push.utils.js';

const getNextOrderNumber = async (restaurantId) => {
  let counter = await OrderCounter.findOneAndUpdate(
    { _id: restaurantId },
    { $inc: { sequence: 1 } },
    { new: true },
  );

  if (!counter) {
    // Start after existing orders when this feature is first enabled for a restaurant.
    const existingOrders = await Order.countDocuments({ restaurant: restaurantId });
    try {
      await OrderCounter.create({ _id: restaurantId, sequence: 1000 + existingOrders });
    } catch (error) {
      // Another simultaneous first order may have initialized this restaurant's counter.
      if (error.code !== 11000) throw error;
    }

    counter = await OrderCounter.findOneAndUpdate(
      { _id: restaurantId },
      { $inc: { sequence: 1 } },
      { new: true },
    );
  }

  if (!counter) throw new Error('Could not allocate an order number.');
  return `#${counter.sequence}`;
};

export const createPublicOrder = async (req, res, next) => {
  try {
    const { restaurantId, tableToken, orderType, addressId, guestSessionId, customerName, customerPhone = '', note = '', items } = req.body;
    if (!validGuestSession(guestSessionId)) {
      return res.status(400).json({ success: false, message: 'Guest session is invalid. Refresh the menu and try again.' });
    }
    if (!mongoose.Types.ObjectId.isValid(restaurantId) || !Array.isArray(items) || !items.length || items.length > 40) {
      return res.status(400).json({ success: false, message: 'Please provide a restaurant and at least one menu item.' });
    }
    const restaurant = await Restaurant.findOne({ _id: restaurantId, status: 'approved' });
    if (!restaurant) return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    if (!restaurant.isAcceptingOrders) return res.status(409).json({ success: false, message: 'This restaurant is offline and is not accepting orders right now.' });
    if (!customerName?.trim()) return res.status(400).json({ success: false, message: 'Your name is required.' });
    if (tableToken && orderType && orderType !== 'table') return res.status(400).json({ success: false, message: 'Table QR orders must be placed at the table.' });
    if (!tableToken && !['takeaway', 'delivery'].includes(orderType)) return res.status(400).json({ success: false, message: 'Choose takeaway or delivery.' });
    if (orderType === 'delivery' && !customerPhone?.trim()) return res.status(400).json({ success: false, message: 'A phone number is required for delivery.' });
    let table = null;
    if (tableToken) {
      table = await Table.findOne({ restaurant: restaurant._id, qrToken: tableToken }).select('_id tableNumber');
      if (!table) {
        try {
          const claims = verifyToken(tableToken);
          if (claims.purpose === 'public-menu' && claims.restaurantId === restaurant._id.toString() && claims.tableId && claims.tableNumber) {
            table = await Table.findOne({ _id: claims.tableId, restaurant: restaurant._id, tableNumber: claims.tableNumber }).select('_id tableNumber');
          }
        } catch { /* Not a legacy menu JWT; continue with short QR lookup. */ }
      }
      if (!table && /^[A-Za-z0-9_-]{22}$/.test(tableToken)) {
        const legacy = Buffer.from(tableToken, 'base64url');
        if (legacy.length === 16) table = await Table.findOne({ restaurant: restaurant._id, qrToken: legacy.toString('hex') }).select('_id tableNumber');
      }
      if (!table && mongoose.Types.ObjectId.isValid(tableToken) && tableToken.length === 24) {
        table = await Table.findOne({ _id: tableToken, restaurant: restaurant._id }).select('_id tableNumber');
      }
      if (!table) return res.status(400).json({ success: false, message: 'This table QR is no longer active.' });
    }
    let deliveryAddress = null;
    if (!table && orderType === 'delivery') {
      if (!mongoose.Types.ObjectId.isValid(addressId)) return res.status(400).json({ success: false, message: 'Choose a saved delivery address.' });
      const address = await GuestAddress.findOne({ _id: addressId, restaurant: restaurant._id, guestSessionId }).lean();
      if (!address) return res.status(400).json({ success: false, message: 'This delivery address is unavailable.' });
      const { label, line1, houseFlat, floor, buildingStreet, mapAddress, area, city, state, postalCode, landmark, latitude, longitude } = address;
      deliveryAddress = { label, line1, houseFlat, floor, buildingStreet, mapAddress, area, city, state, postalCode, landmark, latitude, longitude };
    }
    const ids = [...new Set(items.map(x => String(x.menuItemId || '')))];
    if (ids.some(id => !mongoose.Types.ObjectId.isValid(id))) return res.status(400).json({ success: false, message: 'A menu item is invalid.' });
    const menuItems = await MenuItem.find({ _id: { $in: ids }, restaurant: restaurant._id, isAvailable: true });
    if (menuItems.length !== ids.length) return res.status(400).json({ success: false, message: 'One or more items are unavailable. Refresh the menu and try again.' });
    const byId = new Map(menuItems.map(item => [item._id.toString(), item]));
    const normalized = [];
    for (const { menuItemId, quantity, portion } of items) {
      const item = byId.get(String(menuItemId));
      const qty = Number(quantity);
      if (!item) return res.status(400).json({ success: false, message: 'A menu item is unavailable.' });
      if (!Number.isInteger(qty) || qty < 1 || qty > 30) return res.status(400).json({ success: false, message: 'Each item quantity must be between 1 and 30.' });
      const half = item.portionPrices?.half;
      const full = item.portionPrices?.full;
      const hasPortions = half != null || full != null;
      if (hasPortions && !['half', 'full'].includes(portion)) return res.status(400).json({ success: false, message: 'Choose an available portion for each item.' });
      if (!hasPortions && portion) return res.status(400).json({ success: false, message: 'This item does not have portion sizes.' });
      const unitPrice = hasPortions ? item.portionPrices[portion] : item.price;
      if (unitPrice == null) return res.status(400).json({ success: false, message: 'The selected portion is unavailable.' });
      normalized.push({ menuItem: item._id, name: item.name, portion: hasPortions ? portion : null, quantity: qty, unitPrice });
    }
    const subtotal = normalized.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    const orderNumber = await getNextOrderNumber(restaurant._id);
    const order = await Order.create({ restaurant: restaurant._id, table: table?._id, tableNumber: table?.tableNumber, orderType: table ? 'table' : orderType, deliveryAddress, orderNumber, guestSessionId, customerName: customerName.trim(), customerPhone, note, items: normalized, subtotal });
    emitRestaurantEvent(restaurant._id, 'order:new', order.toObject());
    sendNewOrderPush(restaurant._id, order.toObject()).catch((error) => console.error(`Could not send new-order push: ${error.message}`));
    res.status(201).json({ success: true, data: { order: { _id: order._id, orderNumber: order.orderNumber, orderType: order.orderType, status: order.status, subtotal: order.subtotal } } });
  } catch (err) { next(err); }
};

export const listGuestOrders = async (req, res, next) => {
  try {
    const guestSessionId = req.get('x-guest-session');
    const { restaurantId } = req.query;
    if (!/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(guestSessionId || '') || !mongoose.Types.ObjectId.isValid(restaurantId)) {
      return res.status(400).json({ success: false, message: 'Guest order session is invalid.' });
    }
    const orders = await Order.find({ guestSessionId, restaurant: restaurantId })
      .select('orderNumber tableNumber orderType deliveryAddress.label deliveryAddress.line1 customerName items subtotal status createdAt')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.status(200).json({ success: true, count: orders.length, data: { orders } });
  } catch (err) { next(err); }
};

export const listOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ restaurant: req.user.restaurant }).select('-guestSessionId').sort({ createdAt: -1 }).limit(100).lean();
    res.status(200).json({ success: true, count: orders.length, data: { orders } });
  } catch (err) { next(err); }
};

export const getOrderAnalytics = async (req, res, next) => {
  try {
    const { from, to, timezone = 'UTC' } = req.query;
    // Some phones report legacy IANA aliases accepted by Intl but rejected by MongoDB's ICU data.
    const mongoTimezone = timezone === 'Asia/Calcutta' ? 'Asia/Kolkata' : timezone;
    const fromDate = new Date(`${from}T00:00:00.000Z`);
    const throughDate = new Date(`${to}T00:00:00.000Z`);
    let validTimezone = true;
    try { new Intl.DateTimeFormat('en-US', { timeZone: mongoTimezone }).format(); } catch { validTimezone = false; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from || '') || !/^\d{4}-\d{2}-\d{2}$/.test(to || '') || Number.isNaN(fromDate.getTime()) || Number.isNaN(throughDate.getTime()) || fromDate.toISOString().slice(0, 10) !== from || throughDate.toISOString().slice(0, 10) !== to || !validTimezone || fromDate > throughDate || throughDate - fromDate > 366 * 24 * 60 * 60 * 1000) {
      return res.status(400).json({ success: false, message: 'Choose a valid date range of up to one year.' });
    }
    const zonedMidnight = (date) => {
      const [year, month, day] = date.split('-').map(Number);
      const target = Date.UTC(year, month - 1, day);
      let timestamp = target;
      for (let iteration = 0; iteration < 2; iteration += 1) {
        const parts = new Intl.DateTimeFormat('en-US', { timeZone: mongoTimezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(timestamp);
        const values = Object.fromEntries(parts.map(part => [part.type, Number(part.value)]));
        const represented = Date.UTC(values.year, values.month - 1, values.day, values.hour, values.minute, values.second);
        timestamp += target - represented;
      }
      return new Date(timestamp);
    };
    const nextDay = new Date(throughDate);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);
    const start = zonedMidnight(from);
    const end = zonedMidnight(nextDay.toISOString().slice(0, 10));
    const match = { restaurant: req.user.restaurant, createdAt: { $gte: start, $lt: end } };
    const [result] = await Order.aggregate([
      { $match: match },
      { $facet: {
        totals: [
          { $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            revenue: { $sum: { $cond: [{ $ne: ['$status', 'cancelled'] }, '$subtotal', 0] } },
            billableOrders: { $sum: { $cond: [{ $ne: ['$status', 'cancelled'] }, 1, 0] } },
            completedOrders: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
            activeOrders: { $sum: { $cond: [{ $in: ['$status', ['new', 'preparing', 'ready']] }, 1, 0] } },
            cancelledOrders: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
            itemsSold: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 0, { $sum: '$items.quantity' }] } },
          } },
        ],
        daily: [
          { $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: mongoTimezone } },
            orders: { $sum: 1 },
            revenue: { $sum: { $cond: [{ $ne: ['$status', 'cancelled'] }, '$subtotal', 0] } },
          } },
          { $sort: { _id: 1 } },
        ],
        topItems: [
          { $match: { status: { $ne: 'cancelled' } } },
          { $unwind: '$items' },
          { $group: { _id: '$items.name', quantity: { $sum: '$items.quantity' }, revenue: { $sum: { $multiply: ['$items.quantity', '$items.unitPrice'] } } } },
          { $sort: { quantity: -1, revenue: -1 } },
          { $limit: 5 },
          { $project: { _id: 0, name: '$_id', quantity: 1, revenue: 1 } },
        ],
      } },
    ]);
    const totals = result.totals[0] || { totalOrders: 0, revenue: 0, billableOrders: 0, completedOrders: 0, activeOrders: 0, cancelledOrders: 0, itemsSold: 0 };
    res.status(200).json({ success: true, data: {
      summary: { ...totals, averageOrderValue: totals.billableOrders ? Math.round(totals.revenue / totals.billableOrders) : 0 },
      daily: result.daily,
      topItems: result.topItems,
    } });
  } catch (err) { next(err); }
};

export const updateOrderStatus = async (req, res, next) => {
  try {
    const allowed = ['preparing', 'ready', 'completed', 'cancelled'];
    if (!allowed.includes(req.body.status)) return res.status(400).json({ success: false, message: 'Invalid order status.' });
    const order = await Order.findOneAndUpdate({ _id: req.params.id, restaurant: req.user.restaurant }, { status: req.body.status }, { new: true, runValidators: true });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
    emitRestaurantEvent(req.user.restaurant, 'order:updated', order.toObject());
    res.status(200).json({ success: true, data: { order } });
  } catch (err) { next(err); }
};
