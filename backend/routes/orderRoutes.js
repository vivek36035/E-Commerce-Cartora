import express from 'express';
import {
  createOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
  requestOrderReturn,
  getReturnRequests,
  resolveReturnRequest,
  restockReturnedOrder,
} from '../controllers/orderController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, createOrder);
router.get('/mine', protect, getMyOrders);
router.get('/returns', protect, adminOnly, getReturnRequests);
router.get('/', protect, adminOnly, getAllOrders);
router.patch('/:id/status', protect, adminOnly, updateOrderStatus);
router.post('/:id/return', protect, requestOrderReturn);
router.patch('/:id/return', protect, adminOnly, resolveReturnRequest);
router.post('/:id/return/restock', protect, adminOnly, restockReturnedOrder);

export default router;
