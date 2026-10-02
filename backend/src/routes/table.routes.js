import express from 'express';
import { getTables, createTable, deleteTable, updateTable } from '../controllers/table.controller.js';
import { protect, authorize, requireApproved, attachRestaurant } from '../middleware/auth.middleware.js';

const router = express.Router();

// All table routes require the user to be an owner, have a restaurant, and be approved.
router.use(protect, authorize('owner'), attachRestaurant, requireApproved);
router.get('/', getTables);
router.post('/', createTable);

router.put('/:id', updateTable);
router.delete('/:id', deleteTable);

export default router;
