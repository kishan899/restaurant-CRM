import { Server } from 'socket.io';
import User from '../models/user.model.js';
import Restaurant from '../models/restaurant.model.js';
import { verifyToken } from '../utils/jwt.utils.js';

let io;

const getAllowedOrigins = () => (process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:5174')
  .split(',')
  .map((origin) => origin.trim());

export const initializeRealtime = (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: getAllowedOrigins(), credentials: true },
    pingInterval: 25000,
    pingTimeout: 20000,
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication required.'));

      const claims = verifyToken(token);
      const owner = await User.findById(claims.id).select('_id role isActive');
      if (!owner || owner.role !== 'owner' || !owner.isActive) return next(new Error('Owner authentication required.'));

      const restaurant = await Restaurant.findOne({ owner: owner._id }).select('_id status');
      if (!restaurant) return next(new Error('Restaurant not found.'));

      socket.data.ownerId = owner._id.toString();
      socket.data.restaurantId = restaurant._id.toString();
      next();
    } catch {
      next(new Error('Invalid or expired session.'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`restaurant:${socket.data.restaurantId}`);
  });

  return io;
};

export const emitRestaurantEvent = (restaurantId, event, payload) => {
  if (!io) return 0;
  const room = `restaurant:${restaurantId}`;
  const connections = io.sockets.adapter.rooms.get(room)?.size || 0;
  io.to(room).emit(event, payload);
  return connections;
};
