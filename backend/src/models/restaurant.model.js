import mongoose from 'mongoose';

const restaurantSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true, // one restaurant per owner
    },
    name: {
      type: String,
      required: [true, 'Restaurant name is required'],
      trim: true,
      maxlength: [120, 'Name cannot exceed 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    logo: {
      url: { type: String, default: null },
      publicId: { type: String, default: null }, // cloudinary public_id for deletion
    },
    coverImage: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },
    cuisineType: {
      type: [String],
      default: [],
    },
    address: {
      street: { type: String, trim: true },
      area:   { type: String, trim: true },
      city:   { type: String, trim: true },
    },
    contact: {
      type: String,
      trim: true,
    },
    openingHours: {
      open:  { type: String }, // "09:00"
      close: { type: String }, // "22:00"
    },
    socialLinks: {
      instagram: { type: String, trim: true },
      facebook:  { type: String, trim: true },
      website:   { type: String, trim: true },
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    rejectionReason: {
      type: String,
      default: null,
    },
    // Future-ready fields (scaffolded, not active yet)
    tableCount: { type: Number, default: 0 },
    isAcceptingOrders: { type: Boolean, default: false },
    menuTheme: { type: String, enum: ['bistro', 'editorial', 'midnight', 'crave'], default: 'bistro' },
  },
  { timestamps: true }
);

const Restaurant = mongoose.model('Restaurant', restaurantSchema);

export default Restaurant;
