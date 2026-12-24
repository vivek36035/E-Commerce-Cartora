import Product from '../models/Product.js';
import { isCloudinaryConfigured, uploadToCloudinary } from '../config/cloudinary.js';

const resolveUploadedImage = async (file) => {
  if (isCloudinaryConfigured()) {
    return await uploadToCloudinary(file.path, 'cartora/products');
  }
  return `/uploads/${file.filename}`;
};

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ name: rx }, { description: rx }, { brand: rx }, { category: rx }];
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
    res.json({ success: true, product });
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
      image,
      stock,
      featured,
    } = req.body;

    const resolvedImage = req.file
      ? await resolveUploadedImage(req.file)
      : (imageUrl || image || '').trim();

    if (!resolvedImage) {
      res.status(400);
      throw new Error('Please upload a product image or provide a valid image URL');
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
      stock: Math.floor(parsedStock),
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
      image,
      stock,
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
    if (featured !== undefined) product.featured = featured === true || featured === 'true';

    if (req.file) {
      product.image = await resolveUploadedImage(req.file);
    } else if (imageUrl && imageUrl.trim()) {
      product.image = imageUrl.trim();
    } else if (image && image.trim()) {
      product.image = image.trim();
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
