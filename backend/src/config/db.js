import mongoose from 'mongoose';

let connectionEventsRegistered = false;

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/restaurant-crm';
  mongoose.set('bufferCommands', false);

  if (!connectionEventsRegistered) {
    mongoose.connection.on('disconnected', () => console.error('MongoDB disconnected; waiting for automatic reconnection.'));
    mongoose.connection.on('reconnected', () => console.log('MongoDB reconnected.'));
    mongoose.connection.on('error', (error) => console.error(`MongoDB connection error: ${error.message}`));
    connectionEventsRegistered = true;
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      heartbeatFrequencyMS: 10000,
      maxPoolSize: 20,
      minPoolSize: 1,
    });
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    throw error;
  }
};

export default connectDB;
