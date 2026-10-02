import express from 'express';
import {
  getMenuItems,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  toggleAvailability,
} from '../controllers/menu.controller.js';
import { protect, authorize, attachRestaurant } from '../middleware/auth.middleware.js';
import { upload } from '../middleware/upload.middleware.js';

const router = express.Router();

router.use(protect, authorize('owner'), attachRestaurant);

router.get('/',               getMenuItems);
router.post('/',              upload.single('image'), createMenuItem);
router.put('/:id',            upload.single('image'), updateMenuItem);
router.delete('/:id',         deleteMenuItem);
router.patch('/:id/toggle',   toggleAvailability);

export default router;
