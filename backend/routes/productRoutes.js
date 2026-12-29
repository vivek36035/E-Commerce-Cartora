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
  deleteProductReview,
  toggleReviewHelpful,
  canReviewProduct,
  getMediaFeed,
  getAdminReviews,
} from '../controllers/productController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';
import { uploadProductImages, uploadReviewPhotos } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.get('/', getProducts);
router.get('/categories', getCategories);
router.get('/media-feed', getMediaFeed);
router.get('/admin/reviews', protect, adminOnly, getAdminReviews);
router.get('/:id/can-review', protect, canReviewProduct);
router.get('/:id', getProductById);

router.post('/:id/reviews', protect, uploadReviewPhotos, addProductReview);
router.put('/:id/reviews/:reviewId', protect, uploadReviewPhotos, updateProductReview);
router.delete('/:id/reviews/:reviewId', protect, deleteProductReview);
router.post('/:id/reviews/:reviewId/helpful', protect, toggleReviewHelpful);

router.post('/', protect, adminOnly, uploadProductImages, createProduct);
router.put('/:id', protect, adminOnly, uploadProductImages, updateProduct);
router.delete('/:id', protect, adminOnly, deleteProduct);

export default router;
