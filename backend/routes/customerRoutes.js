import express from 'express';
import {
  getDashboardStats,
  getCustomers,
  getCustomerById,
  toggleBlockCustomer,
} from '../controllers/customerController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, adminOnly);

router.get('/stats', getDashboardStats);
router.get('/customers', getCustomers);
router.get('/customers/:id', getCustomerById);
router.patch('/customers/:id/block', toggleBlockCustomer);

export default router;
