import mongoose from 'mongoose';
import GuestAddress from '../models/guestAddress.model.js';
import Restaurant from '../models/restaurant.model.js';
import { validGuestSession } from '../utils/guestSession.js';
import { normalizeGuestAddress } from '../utils/guestAddress.js';
import { reverseGeocode } from '../utils/reverseGeocode.js';

const getContext = req => ({ restaurant: req.params.restaurantId, guestSessionId: req.get('x-guest-session') });
const addressKeys = ['label', 'line1', 'houseFlat', 'floor', 'buildingStreet', 'mapAddress', 'area', 'city', 'state', 'postalCode', 'landmark', 'latitude', 'longitude'];
const toGuestAddress = address => ({ _id: address._id, ...Object.fromEntries(addressKeys.map(key => [key, address[key]])) });

export const listGuestAddresses = async (req, res, next) => {
  try {
    const context = getContext(req);
    if (!mongoose.Types.ObjectId.isValid(context.restaurant) || !validGuestSession(context.guestSessionId)) {
      return res.status(400).json({ success: false, message: 'Invalid address session.' });
    }
    const addresses = await GuestAddress.find(context).select(addressKeys.join(' ')).sort({ createdAt: -1 }).limit(20).lean();
    res.json({ success: true, data: { addresses } });
  } catch (error) { next(error); }
};

export const createGuestAddress = async (req, res, next) => {
  try {
    const context = getContext(req);
    if (!mongoose.Types.ObjectId.isValid(context.restaurant) || !validGuestSession(context.guestSessionId)) {
      return res.status(400).json({ success: false, message: 'Invalid address session.' });
    }
    const restaurant = await Restaurant.exists({ _id: context.restaurant, status: 'approved' });
    if (!restaurant) return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    const details = normalizeGuestAddress(req.body);
    if (!details) {
      return res.status(400).json({ success: false, message: 'Enter your house details and select a valid address on the map.' });
    }
    if (await GuestAddress.countDocuments(context) >= 20) {
      return res.status(400).json({ success: false, message: 'You can save up to 20 addresses.' });
    }
    const address = await GuestAddress.create({ ...context, ...details });
    res.status(201).json({ success: true, data: { address: toGuestAddress(address) } });
  } catch (error) { next(error); }
};

export const reverseGuestAddress = async (req, res, next) => {
  try {
    const context = getContext(req);
    const latitude = Number(req.query.latitude);
    const longitude = Number(req.query.longitude);
    if (!mongoose.Types.ObjectId.isValid(context.restaurant) || !validGuestSession(context.guestSessionId)
      || !Number.isFinite(latitude) || !Number.isFinite(longitude)
      || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
      return res.status(400).json({ success: false, message: 'Select a valid map location.' });
    }
    const address = await reverseGeocode(latitude, longitude);
    if (!address) return res.status(404).json({ success: false, message: 'No address found for this pin. Move it to a nearby street.' });
    res.json({ success: true, data: { address } });
  } catch (error) {
    if (error.code === 'GEOCODER_BUSY') return res.status(429).json({ success: false, message: 'Address lookup is busy. Retry in a moment.' });
    next(error);
  }
};

export const deleteGuestAddress = async (req, res, next) => {
  try {
    const context = getContext(req);
    if (!mongoose.Types.ObjectId.isValid(context.restaurant) || !mongoose.Types.ObjectId.isValid(req.params.addressId)
      || !validGuestSession(context.guestSessionId)) {
      return res.status(400).json({ success: false, message: 'Invalid address session.' });
    }
    const address = await GuestAddress.findOneAndDelete({ ...context, _id: req.params.addressId });
    if (!address) return res.status(404).json({ success: false, message: 'Address not found.' });
    res.json({ success: true });
  } catch (error) { next(error); }
};
