import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import authRoutes       from './routes/auth.routes.js';
import restaurantRoutes from './routes/restaurant.routes.js';
import adminRoutes      from './routes/admin.routes.js';
import categoryRoutes   from './routes/category.routes.js';
import menuRoutes       from './routes/menu.routes.js';
import publicRoutes     from './routes/public.routes.js';
import tableRoutes      from './routes/table.routes.js';
import orderRoutes      from './routes/order.routes.js';
import guestAddressRoutes from './routes/guestAddress.routes.js';
import notificationRoutes from './routes/notification.routes.js';

import errorHandler from './middleware/error.middleware.js';
import { notFound }  from './middleware/notFound.middleware.js';

const app = express();

// ─── Security ─────────────────────────────────────────────────────────────────
app.use(helmet());

// ─── Rate Limiting ─────────────────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  // Order lists are intentionally polled every 15 seconds by the CRM and guest app.
  // Do not count those background refreshes against the general per-IP allowance.
  skip: (req) => req.method === 'GET' && /^\/api\/v1\/orders(?:\/guest)?\/?$/.test(req.originalUrl.split('?')[0]),
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Request limit reached. Please wait a little and try again.' },
});
app.use('/api', limiter);

// ─── CORS ──────────────────────────────────────────────────────────────────────
const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:5174')
  .split(',')
  .map((o) => o.trim());

app.use(cors({
  origin: (origin, cb) => {
    // Allow requests with no origin (mobile apps, curl, Postman)
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error(`CORS: Origin ${origin} not allowed`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Guest-Session'],
}));

// ─── Body Parsing ──────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

// ─── HTTP Logging ──────────────────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

// ─── Health Check ──────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  const databaseReady = mongoose.connection.readyState === 1;
  res.status(databaseReady ? 200 : 503).json({
    success: databaseReady,
    server: 'up',
    database: databaseReady ? 'connected' : 'disconnected',
  });
});

// ─── API Routes ────────────────────────────────────────────────────────────────
app.use('/api/v1/auth',        authRoutes);
app.use('/api/v1/restaurant',  restaurantRoutes);
app.use('/api/v1/admin',       adminRoutes);
app.use('/api/v1/categories',  categoryRoutes);
app.use('/api/v1/menu',        menuRoutes);
app.use('/api/v1/public',      publicRoutes);
app.use('/api/v1/tables',      tableRoutes);
app.use('/api/v1/orders',      orderRoutes);
app.use('/api/v1/guest-addresses', guestAddressRoutes);
app.use('/api/v1/notifications', notificationRoutes);

// ─── Error Handling ────────────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

export default app;
