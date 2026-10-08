import express from 'express';
import {
  getCategories,
  getCategoriesFlat,
  createCategory,
  updateCategory,
  deleteCategory,
  reorderCategory,
  reorderCategories,
} from '../controllers/category.controller.js';
import { protect, authorize, attachRestaurant } from '../middleware/auth.middleware.js';
import { upload } from '../middleware/upload.middleware.js';

const router = express.Router();

router.use(protect, authorize('owner'), attachRestaurant);

router.get('/',        getCategories);
router.get('/flat',    getCategoriesFlat);
router.patch('/reorder', reorderCategories);
router.post('/',       upload.single('image'), createCategory);
router.put('/:id',     upload.single('image'), updateCategory);
router.delete('/:id',  deleteCategory);
router.patch('/:id/reorder', reorderCategory);

export default router;
