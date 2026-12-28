import Product from '../models/Product.js';
import Order from '../models/Order.js';
import {
  isCloudinaryConfigured,
  uploadToCloudinary,
  deleteFromCloudinary,
} from '../config/cloudinary.js';

const resolveUploadedImage = async (file) => {
  if (isCloudinaryConfigured()) {
    return await uploadToCloudinary(file.path, 'cartora/products');
  }
  return `/uploads/${file.filename}`;
};

const parseImageUrls = (raw) => {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map((u) => String(u).trim()).filter(Boolean);
  }
  const str = String(raw).trim();
  if (!str) return [];
  try {
    const parsed = JSON.parse(str);
    if (Array.isArray(parsed)) return parsed.map((u) => String(u).trim()).filter(Boolean);
  } catch {
    // not JSON, fall back to newline/comma split
  }
  return str
    .split(/[\n,]+/)
    .map((u) => u.trim())
    .filter(Boolean);
};

const collectUploadedFiles = (req) => {
  const files = [];
  if (req.file) files.push(req.file);
  if (Array.isArray(req.files)) {
    files.push(...req.files);
  } else if (req.files && typeof req.files === 'object') {
    if (Array.isArray(req.files.image)) files.push(...req.files.image);
    if (Array.isArray(req.files.images)) files.push(...req.files.images);
  }
  return files;
};

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseSizes = (raw) => {
  if (!raw) return [];
  let list = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      list = Array.isArray(parsed) ? parsed : trimmed.split(',');
    } catch {
      list = trimmed.split(',');
    }
  }
  const seen = new Set();
  return list
    .map((s) => String(s).trim())
    .filter((s) => {
      const key = s.toLowerCase();
      if (!s || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
};

const buildFlexibleRegex = (str) => {
  const cleaned = str.trim().replace(/[\s\-_]+/g, '');
  if (!cleaned) return new RegExp(escapeRegex(str.trim()), 'i');
  // Strip one or more trailing 's' (e.g. "tshirtsss", "shirts", "shoesss")
  const base = cleaned.length > 3
    ? cleaned.replace(/s+$/i, '') || cleaned
    : cleaned;
  const pattern = base
    .split('')
    .map((ch) => escapeRegex(ch))
    .join('[\\s\\-_]*');
  return new RegExp(pattern, 'i');
};

// @desc    Get all products with search, filter, sort, pagination
// @route   GET /api/products
// @access  Public
export const getProducts = async (req, res, next) => {
  try {
    const {
      search = '',
      category = '',
      featured,
      inStock,
      minPrice,
      maxPrice,
      sort = 'newest',
      page = 1,
      limit = 24,
    } = req.query;

    const filter = {};

    if (search.trim()) {
      const rx = buildFlexibleRegex(search);
      filter.$or = [
        { name: rx },
        { description: rx },
        { brand: rx },
        { category: rx },
        { sizes: rx },
      ];
    }

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (featured === 'true') {
      filter.featured = true;
    }

    if (inStock === 'true') {
      filter.stock = { $gt: 0 };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== '' && !Number.isNaN(Number(minPrice))) {
        filter.price.$gte = Number(minPrice);
      }
      if (maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
        filter.price.$lte = Number(maxPrice);
      }
      if (Object.keys(filter.price).length === 0) delete filter.price;
    }

    const sortMap = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      name_asc: { name: 1 },
      rating: { rating: -1 },
    };
    const sortOption = sortMap[sort] || sortMap.newest;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 24));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(filter).sort(sortOption).skip(skip).limit(limitNum),
      Product.countDocuments(filter),
    ]);

    res.json({
      success: true,
      products,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get distinct categories with product counts
// @route   GET /api/products/categories
// @access  Public
export const getCategories = async (_req, res, next) => {
  try {
    const categories = await Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $project: { _id: 0, name: '$_id', count: 1 } },
    ]);
    res.json({ success: true, categories });
  } catch (error) {
    next(error);
  }
};

// Sanitize reviews so only the reviewer's name is exposed publicly
const sanitizeProductReviews = (product) => {
  const obj = product.toObject ? product.toObject() : { ...product };
  obj.reviews = (obj.reviews || []).map((r) => ({
    _id: r._id,
    name: r.name,
    rating: r.rating,
    comment: r.comment,
    photos: r.photos || [],
    videos: r.videos || [],
    helpfulCount: Array.isArray(r.helpfulVotes) ? r.helpfulVotes.length : 0,
    createdAt: r.createdAt,
  }));
  return obj;
};

// @desc    Get single product by ID
// @route   GET /api/products/:id
// @access  Public
export const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }
    res.json({ success: true, product: sanitizeProductReviews(product) });
  } catch (error) {
    next(error);
  }
};

// @desc    Check whether the logged-in customer can review this product (Amazon-style: 1 editable review per customer per product)
// @route   GET /api/products/:id/can-review
// @access  Private
export const canReviewProduct = async (req, res, next) => {
  try {
    const [deliveredOrder, product] = await Promise.all([
      Order.findOne({
        user: req.user._id,
        status: 'Delivered',
        'items.product': req.params.id,
      }).select('_id'),
      Product.findById(req.params.id).select('reviews'),
    ]);

    const myReviews = product
      ? (product.reviews || []).filter(
          (r) => String(r.user) === String(req.user._id)
        )
      : [];
    const hasReviewed = myReviews.length > 0;

    res.json({
      success: true,
      canReview: Boolean(deliveredOrder) && !hasReviewed,
      hasReviewed,
      canAddMedia: hasReviewed,
      myReviewIds: myReviews.map((r) => String(r._id)),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a product (Admin only)
// @route   POST /api/products
// @access  Private/Admin
export const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      description,
      price,
      compareAtPrice,
      category,
      brand,
      sku,
      imageUrl,
      imageUrls,
      image,
      stock,
      sizes,
      featured,
    } = req.body;

    const uploadedFiles = collectUploadedFiles(req);
    const uploadedUrls = [];
    for (const file of uploadedFiles) {
      uploadedUrls.push(await resolveUploadedImage(file));
    }

    const extraUrls = [
      ...parseImageUrls(imageUrls),
      ...(imageUrl && imageUrl.trim() ? [imageUrl.trim()] : []),
      ...(image && image.trim() ? [image.trim()] : []),
    ];

    const mergedImages = [...new Set([...extraUrls, ...uploadedUrls])];
    const resolvedImage = mergedImages[0] || '';

    if (!resolvedImage) {
      res.status(400);
      throw new Error('Please upload at least one product image or provide a valid image URL');
    }

    const parsedPrice = Number(price);
    const parsedStock = Number(stock);
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      res.status(400);
      throw new Error('Please provide a valid non-negative price');
    }
    if (Number.isNaN(parsedStock) || parsedStock < 0) {
      res.status(400);
      throw new Error('Please provide a valid non-negative stock quantity');
    }

    const product = await Product.create({
      name: String(name || '').trim(),
      description: String(description || '').trim(),
      price: parsedPrice,
      compareAtPrice:
        compareAtPrice !== undefined && compareAtPrice !== '' && !Number.isNaN(Number(compareAtPrice))
          ? Number(compareAtPrice)
          : null,
      category: String(category || 'Other').trim(),
      brand: String(brand || 'Cartora').trim(),
      sku: String(sku || '').trim(),
      image: resolvedImage,
      images: mergedImages,
      stock: Math.floor(parsedStock),
      sizes: parseSizes(sizes),
      featured: featured === true || featured === 'true',
      createdBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'Product added successfully',
      product,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a product (Admin only)
// @route   PUT /api/products/:id
// @access  Private/Admin
export const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    const {
      name,
      description,
      price,
      compareAtPrice,
      category,
      brand,
      sku,
      imageUrl,
      imageUrls,
      image,
      stock,
      sizes,
      featured,
    } = req.body;

    if (name !== undefined) product.name = String(name).trim();
    if (description !== undefined) product.description = String(description).trim();
    if (price !== undefined) product.price = Number(price);
    if (compareAtPrice !== undefined) {
      product.compareAtPrice =
        compareAtPrice === '' || compareAtPrice === null ? null : Number(compareAtPrice);
    }
    if (category !== undefined) product.category = String(category).trim();
    if (brand !== undefined) product.brand = String(brand).trim();
    if (sku !== undefined) product.sku = String(sku).trim();
    if (stock !== undefined) product.stock = Math.max(0, Math.floor(Number(stock)));
    if (sizes !== undefined) product.sizes = parseSizes(sizes);
    if (featured !== undefined) product.featured = featured === true || featured === 'true';

    const uploadedFiles = collectUploadedFiles(req);
    const uploadedUrls = [];
    for (const file of uploadedFiles) {
      uploadedUrls.push(await resolveUploadedImage(file));
    }

    const hasUrlList = imageUrls !== undefined;
    const baseUrls = hasUrlList
      ? parseImageUrls(imageUrls)
      : imageUrl && imageUrl.trim()
      ? [imageUrl.trim()]
      : image && image.trim()
      ? [image.trim()]
      : null;

    if (uploadedUrls.length > 0 || baseUrls !== null) {
      const nextImages = [...new Set([...(baseUrls ?? product.images ?? [product.image]), ...uploadedUrls])].filter(Boolean);
      if (nextImages.length > 0) {
        product.images = nextImages;
        product.image = nextImages[0];
      }
    }

    const updated = await product.save();
    res.json({
      success: true,
      message: 'Product updated successfully',
      product: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a product (Admin only)
// @route   DELETE /api/products/:id
// @access  Private/Admin
export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }
    res.json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a customer review with optional photos (Delivered orders only)
// @route   POST /api/products/:id/reviews
// @access  Private
export const addProductReview = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    const deliveredOrder = await Order.findOne({
      user: req.user._id,
      status: 'Delivered',
      'items.product': product._id,
    }).select('_id');

    if (!deliveredOrder) {
      res.status(403);
      throw new Error('You can only review and upload photos after your order is delivered.');
    }

    const alreadyReviewed = (product.reviews || []).some(
      (r) => String(r.user) === String(req.user._id)
    );

    if (alreadyReviewed) {
      res.status(409);
      throw new Error(
        'You have already reviewed this product. You can edit your existing review anytime.'
      );
    }

    const rating = Number(req.body.rating);
    const comment = String(req.body.comment || '').trim();
    if (!rating || rating < 1 || rating > 5) {
      res.status(400);
      throw new Error('Please choose a star rating between 1 and 5.');
    }

    const photoUrls = [];
    const videoUrls = [];
    const photoFiles = Array.isArray(req.files)
      ? req.files
      : Array.isArray(req.files?.photos)
      ? req.files.photos
      : [];
    const videoFiles = Array.isArray(req.files?.videos) ? req.files.videos : [];

    for (const file of photoFiles) {
      photoUrls.push(await resolveUploadedImage(file));
    }
    for (const file of videoFiles) {
      videoUrls.push(await resolveUploadedImage(file));
    }

    product.reviews.unshift({
      user: req.user._id,
      name: req.user.name,
      rating,
      comment,
      photos: photoUrls,
      videos: videoUrls,
    });

    const count = product.reviews.length;
    const avg = count
      ? product.reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / count
      : product.rating || 4.5;

    product.reviewCount = count;
    product.rating = Number(avg.toFixed(1));

    await product.save();

    res.status(201).json({
      success: true,
      message: 'Review submitted! Thank you for your feedback.',
      product: sanitizeProductReviews(product),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Edit own product review
// @route   PUT /api/products/:id/reviews/:reviewId
// @access  Private (owner only)
export const updateProductReview = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    const review = product.reviews.id(req.params.reviewId);
    if (!review) {
      res.status(404);
      throw new Error('Review not found');
    }

    if (String(review.user) !== String(req.user._id)) {
      res.status(403);
      throw new Error('You can only edit your own review.');
    }

    const rating = Number(req.body.rating);
    const comment = String(req.body.comment || '').trim();
    if (!rating || rating < 1 || rating > 5) {
      res.status(400);
      throw new Error('Please choose a star rating between 1 and 5.');
    }

    review.rating = rating;
    review.comment = comment;

    // Update kept existing photos/videos if provided by the editor (allows deleting saved media)
    if (req.body.keepPhotos !== undefined) {
      try {
        const parsed = JSON.parse(req.body.keepPhotos);
        if (Array.isArray(parsed)) {
          const removed = (review.photos || []).filter((p) => !parsed.includes(p));
          await Promise.all(removed.map((url) => deleteFromCloudinary(url)));
          review.photos = (review.photos || []).filter((p) => parsed.includes(p));
        }
      } catch {
        // ignore invalid JSON
      }
    }
    if (req.body.keepVideos !== undefined) {
      try {
        const parsed = JSON.parse(req.body.keepVideos);
        if (Array.isArray(parsed)) {
          const removed = (review.videos || []).filter((v) => !parsed.includes(v));
          await Promise.all(removed.map((url) => deleteFromCloudinary(url)));
          review.videos = (review.videos || []).filter((v) => parsed.includes(v));
        }
      } catch {
        // ignore invalid JSON
      }
    }

    // Amazon-style: owner can add photos/videos when editing their review anytime
    const photoFiles = Array.isArray(req.files?.photos) ? req.files.photos : [];
    const videoFiles = Array.isArray(req.files?.videos) ? req.files.videos : [];
    for (const file of photoFiles) {
      const url = await resolveUploadedImage(file);
      review.photos = [...(review.photos || []), url].slice(0, 10);
    }
    for (const file of videoFiles) {
      const url = await resolveUploadedImage(file);
      review.videos = [...(review.videos || []), url].slice(0, 4);
    }

    const count = product.reviews.length;
    const avg = count
      ? product.reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / count
      : 0;
    product.rating = Number(avg.toFixed(1));
    product.reviewCount = count;

    await product.save();

    res.json({
      success: true,
      message: 'Review updated successfully!',
      product: sanitizeProductReviews(product),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a product review (owner or Admin moderation) & clean up Cloudinary media
// @route   DELETE /api/products/:id/reviews/:reviewId
// @access  Private (owner or Admin)
export const deleteProductReview = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    const review = product.reviews.id(req.params.reviewId);
    if (!review) {
      res.status(404);
      throw new Error('Review not found');
    }

    const isOwner = String(review.user) === String(req.user._id);
    const isAdminUser = req.user.role === 'admin';
    if (!isOwner && !isAdminUser) {
      res.status(403);
      throw new Error('Not authorized to delete this review.');
    }

    const mediaToDelete = [...(review.photos || []), ...(review.videos || [])];
    await Promise.all(mediaToDelete.map((url) => deleteFromCloudinary(url)));

    review.deleteOne();

    const count = product.reviews.length;
    const avg = count
      ? product.reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / count
      : 0;
    product.rating = Number(avg.toFixed(1));
    product.reviewCount = count;

    await product.save();

    res.json({
      success: true,
      message: 'Review deleted successfully.',
      product: sanitizeProductReviews(product),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle Helpful vote on a product review
// @route   POST /api/products/:id/reviews/:reviewId/helpful
// @access  Private
export const toggleReviewHelpful = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    const review = product.reviews.id(req.params.reviewId);
    if (!review) {
      res.status(404);
      throw new Error('Review not found');
    }

    if (!Array.isArray(review.helpfulVotes)) review.helpfulVotes = [];
    const uid = String(req.user._id);
    const idx = review.helpfulVotes.findIndex((id) => String(id) === uid);
    if (idx >= 0) {
      review.helpfulVotes.splice(idx, 1);
    } else {
      review.helpfulVotes.push(req.user._id);
    }

    await product.save();

    res.json({
      success: true,
      helpfulCount: review.helpfulVotes.length,
      product: sanitizeProductReviews(product),
    });
  } catch (error) {
    next(error);
  }
};
