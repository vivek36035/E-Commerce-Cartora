import express from 'express';
import {
  getProducts,
  getCategories,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  addProductReview,
  updateProductReview,
  canReviewProduct,
} from '../controllers/productController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';
import { uploadProductImages, uploadReviewPhotos } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.get('/', getProducts);
router.get('/categories', getCategories);
router.get('/:id/can-review', protect, canReviewProduct);
router.get('/:id', getProductById);

router.post('/:id/reviews', protect, uploadReviewPhotos, addProductReview);
router.put('/:id/reviews/:reviewId', protect, uploadReviewPhotos, updateProductReview);

router.post('/', protect, adminOnly, uploadProductImages, createProduct);
router.put('/:id', protect, adminOnly, uploadProductImages, updateProduct);
router.delete('/:id', protect, adminOnly, deleteProduct);

export default router;
