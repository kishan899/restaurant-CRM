import express from 'express';
import { protect, authorize, attachRestaurant } from '../middleware/auth.middleware.js';
import { createPublicOrder, listGuestOrders, listOrders, getOrderAnalytics, updateOrderStatus } from '../controllers/order.controller.js';

const router = express.Router();
router.get('/guest', listGuestOrders);
router.post('/public', createPublicOrder);
router.use(protect, authorize('owner'), attachRestaurant);
router.get('/analytics', getOrderAnalytics);
router.get('/', listOrders);
router.patch('/:id/status', updateOrderStatus);
export default router;
