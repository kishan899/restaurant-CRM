import express from 'express';
import { getMyRestaurant, updateMyRestaurant, setOrderAvailability, uploadLogo, uploadCover } from '../controllers/restaurant.controller.js';
import { protect, authorize, attachRestaurant } from '../middleware/auth.middleware.js';
import { upload } from '../middleware/upload.middleware.js';

const router = express.Router();

// All routes require auth + owner role + restaurant attached
router.use(protect, authorize('owner'), attachRestaurant);

router.get('/me', getMyRestaurant);
router.put('/me', updateMyRestaurant);
router.patch('/me/availability', setOrderAvailability);
router.post('/me/logo',  upload.single('logo'),  uploadLogo);
router.post('/me/cover', upload.single('cover'), uploadCover);

export default router;
