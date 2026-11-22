import express from 'express';
import { createGuestAddress, deleteGuestAddress, listGuestAddresses, reverseGuestAddress } from '../controllers/guestAddress.controller.js';

const router = express.Router();
router.get('/:restaurantId', listGuestAddresses);
router.get('/:restaurantId/reverse', reverseGuestAddress);
router.post('/:restaurantId', createGuestAddress);
router.delete('/:restaurantId/:addressId', deleteGuestAddress);
export default router;
