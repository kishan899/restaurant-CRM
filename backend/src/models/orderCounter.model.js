import mongoose from 'mongoose';

const orderCounterSchema = new mongoose.Schema({
  _id: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant' },
  sequence: { type: Number, required: true, min: 1000 },
});

export default mongoose.model('OrderCounter', orderCounterSchema);
