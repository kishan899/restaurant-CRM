import mongoose from 'mongoose';
import crypto from 'crypto';

const tableSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
    },
    tableNumber: {
      type: String,
      required: [true, 'Table number or identifier is required'],
      trim: true,
    },
    qrToken: {
      type: String,
      unique: true,
      default: () => crypto.randomBytes(12).toString('base64url'),
    },
  },
  { timestamps: true }
);

// A restaurant cannot have duplicate table numbers
tableSchema.index({ restaurant: 1, tableNumber: 1 }, { unique: true });

const Table = mongoose.model('Table', tableSchema);
export default Table;
