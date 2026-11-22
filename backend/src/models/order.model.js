import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema({
  menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true },
  name: { type: String, required: true },
  portion: { type: String, enum: ['half', 'full'], default: null },
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true, min: 0 },
}, { _id: false });

const orderSchema = new mongoose.Schema({
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
  table: { type: mongoose.Schema.Types.ObjectId, ref: 'Table', default: null },
  tableNumber: { type: String, default: null },
  orderNumber: { type: String, required: true },
  customerName: { type: String, required: true, trim: true, maxlength: 80 },
  guestSessionId: { type: String, required: true },
  customerPhone: { type: String, trim: true, maxlength: 24, default: '' },
  note: { type: String, trim: true, maxlength: 500, default: '' },
  items: { type: [orderItemSchema], validate: v => v.length > 0 },
  subtotal: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['new', 'preparing', 'ready', 'completed', 'cancelled'], default: 'new', index: true },
}, { timestamps: true });

orderSchema.index({ restaurant: 1, createdAt: -1 });
orderSchema.index({ guestSessionId: 1, restaurant: 1, createdAt: -1 });
export default mongoose.model('Order', orderSchema);
