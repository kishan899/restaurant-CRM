import express from 'express';
import { listRestaurants, getRestaurant, getPublicMenu, getPublicMenuByToken } from '../controllers/public.controller.js';

const router = express.Router();

// All public — no auth required
router.get('/restaurants',          listRestaurants);
router.get('/menu/:token',          getPublicMenuByToken);
router.get('/restaurants/:id',      getRestaurant);
router.get('/restaurants/:id/menu', getPublicMenu);

export default router;
