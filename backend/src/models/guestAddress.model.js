import mongoose from 'mongoose';

export const addressFields = {
  label: { type: String, required: true, trim: true, maxlength: 40 },
  line1: { type: String, required: true, trim: true, maxlength: 160 },
  houseFlat: { type: String, trim: true, maxlength: 80 },
  floor: { type: String, trim: true, maxlength: 40 },
  buildingStreet: { type: String, trim: true, maxlength: 120 },
  mapAddress: { type: String, trim: true, maxlength: 400 },
  area: { type: String, trim: true, maxlength: 100 },
  city: { type: String, trim: true, maxlength: 80 },
  state: { type: String, trim: true, maxlength: 80 },
  postalCode: { type: String, trim: true, maxlength: 10 },
  landmark: { type: String, trim: true, maxlength: 120, default: '' },
  latitude: { type: Number, required: true, min: -90, max: 90 },
  longitude: { type: Number, required: true, min: -180, max: 180 },
};

const guestAddressSchema = new mongoose.Schema({
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  guestSessionId: { type: String, required: true, index: true },
  ...addressFields,
}, { timestamps: true });

guestAddressSchema.index({ restaurant: 1, guestSessionId: 1, createdAt: -1 });

export default mongoose.model('GuestAddress', guestAddressSchema);
