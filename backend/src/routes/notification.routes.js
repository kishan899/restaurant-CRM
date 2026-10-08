import express from 'express';
import { protect, authorize } from '../middleware/auth.middleware.js';
import { registerPushToken, removePushToken } from '../controllers/notification.controller.js';

const router = express.Router();
router.use(protect, authorize('owner'));
router.post('/token', registerPushToken);
router.delete('/token', removePushToken);

export default router;
