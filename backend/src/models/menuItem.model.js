import mongoose from 'mongoose';

const menuItemSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    name: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      maxlength: [120, 'Name cannot exceed 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    portionPrices: {
      half: { type: Number, default: null, min: 0 },
      full: { type: Number, default: null, min: 0 },
    },
    image: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },
    isVeg: {
      type: Boolean,
      required: [true, 'Please specify if the item is veg or non-veg'],
    },
    prepTime: {
      type: Number, // minutes
      default: null,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    // Future-ready
    tags: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

// Index for fast per-restaurant & per-category queries
menuItemSchema.index({ restaurant: 1, category: 1 });

const MenuItem = mongoose.model('MenuItem', menuItemSchema);

export default MenuItem;
