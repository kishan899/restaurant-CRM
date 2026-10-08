import express from 'express';
import { protect, authorize } from '../middleware/auth.middleware.js';
import { getPushStatus, registerPushToken, removePushToken, sendTestPush } from '../controllers/notification.controller.js';

const router = express.Router();
router.use(protect, authorize('owner'));
router.get('/status', getPushStatus);
router.post('/test', sendTestPush);
router.post('/token', registerPushToken);
router.delete('/token', removePushToken);

export default router;
