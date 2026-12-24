import express from 'express';
import {
  getProducts,
  getCategories,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/productController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';
import { uploadProductImage } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.get('/', getProducts);
router.get('/categories', getCategories);
router.get('/:id', getProductById);

router.post('/', protect, adminOnly, uploadProductImage.single('image'), createProduct);
router.put('/:id', protect, adminOnly, uploadProductImage.single('image'), updateProduct);
router.delete('/:id', protect, adminOnly, deleteProduct);

export default router;
