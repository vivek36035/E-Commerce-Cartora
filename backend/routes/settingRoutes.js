import express from 'express';
import Setting from '../models/Setting.js';
import Coupon from '../models/Coupon.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';
import { uploadFestivalMedia } from '../middleware/uploadMiddleware.js';
import { isCloudinaryConfigured, uploadToCloudinary } from '../config/cloudinary.js';

const router = express.Router();

const getOrCreateSettings = async () => {
  let settings = await Setting.findOne({ key: 'store' });
  if (!settings) {
    settings = await Setting.create({
      key: 'store',
      freeShippingThreshold: 1999,
      shippingFee: 99,
    });
  }
  return settings;
};

// @desc    Get live store delivery settings
// @route   GET /api/settings
// @access  Public
router.get('/', async (_req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    res.json({ success: true, settings });
  } catch (error) {
    next(error);
  }
});

// @desc    Update store delivery settings (Admin only)
// @route   PUT /api/settings
// @access  Private/Admin
router.put('/', protect, adminOnly, async (req, res, next) => {
  try {
    const update = {};
    if (req.body.freeShippingThreshold !== undefined) {
      update.freeShippingThreshold = Math.max(0, Number(req.body.freeShippingThreshold) || 0);
    }
    if (req.body.shippingFee !== undefined) {
      update.shippingFee = Math.max(0, Number(req.body.shippingFee) || 0);
    }
    if (req.body.festivalTheme !== undefined) {
      update.festivalTheme = String(req.body.festivalTheme || 'none').trim() || 'none';
    }
    if (req.body.festivalTitle !== undefined) {
      update.festivalTitle = String(req.body.festivalTitle || '').trim();
    }
    if (req.body.festivalCoupon !== undefined) {
      update.festivalCoupon = String(req.body.festivalCoupon || '').trim().toUpperCase();
    }
    if (req.body.festivalDiscountPercent !== undefined) {
      update.festivalDiscountPercent = Math.min(
        100,
        Math.max(0, Number(req.body.festivalDiscountPercent) || 0)
      );
    }

    const prevSettings = await getOrCreateSettings();
    const prevFestivalCoupon = prevSettings.festivalCoupon
      ? prevSettings.festivalCoupon.toUpperCase()
      : '';

    const settings = await Setting.findOneAndUpdate(
      { key: 'store' },
      { $set: update },
      { new: true, upsert: true }
    );

    // If switched to Simple (No Festival) or coupon code changed, deactivate the old festival coupon
    if (
      prevFestivalCoupon &&
      (settings.festivalTheme === 'none' || settings.festivalCoupon !== prevFestivalCoupon)
    ) {
      await Coupon.updateOne({ code: prevFestivalCoupon }, { $set: { isActive: false } });
    }

    // Auto-sync active festival coupon into the Coupons collection so it works immediately at checkout
    if (settings.festivalTheme !== 'none' && settings.festivalCoupon) {
      const existingCoupon = await Coupon.findOne({ code: settings.festivalCoupon });
      if (!existingCoupon && settings.festivalDiscountPercent > 0) {
        await Coupon.create({
          code: settings.festivalCoupon,
          discountType: 'percent',
          discountValue: settings.festivalDiscountPercent,
          minOrderAmount: 0,
          isActive: true,
        });
      } else if (existingCoupon) {
        if (req.body.festivalDiscountPercent !== undefined && settings.festivalDiscountPercent > 0) {
          existingCoupon.discountType = 'percent';
          existingCoupon.discountValue = settings.festivalDiscountPercent;
        }
        existingCoupon.isActive = true;
        await existingCoupon.save();
      }
    }

    res.json({
      success: true,
      message: 'Store settings updated!',
      settings,
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Add a custom festival manually (Admin only, supports URL or file upload)
// @route   POST /api/settings/festivals
// @access  Private/Admin
router.post('/festivals', protect, adminOnly, uploadFestivalMedia, async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    let mediaUrl = String(req.body.mediaUrl || '').trim();
    if (!name) {
      res.status(400);
      throw new Error('Festival name is required');
    }

    const key = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    if (!key || ['none', 'christmas', 'diwali', 'ganesh', 'holi'].includes(key)) {
      res.status(409);
      throw new Error(`Festival "${name}" already exists`);
    }

    const settings = await getOrCreateSettings();
    if ((settings.customFestivals || []).some((f) => f.key === key)) {
      res.status(409);
      throw new Error(`Festival "${name}" already exists`);
    }

    if (req.file) {
      mediaUrl = isCloudinaryConfigured()
        ? await uploadToCloudinary(req.file.path, 'cartora/festivals')
        : `/uploads/${req.file.filename}`;
    }

    settings.customFestivals = [...(settings.customFestivals || []), { key, name, mediaUrl }];
    await settings.save();

    res.status(201).json({
      success: true,
      message: `Festival "${name}" added!`,
      festival: { key, name, mediaUrl },
      customFestivals: settings.customFestivals,
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Delete a custom festival (Admin only)
// @route   DELETE /api/settings/festivals/:key
// @access  Private/Admin
router.delete('/festivals/:key', protect, adminOnly, async (req, res, next) => {
  try {
    const targetKey = String(req.params.key || '').trim().toLowerCase();
    const settings = await getOrCreateSettings();
    const before = (settings.customFestivals || []).length;
    settings.customFestivals = (settings.customFestivals || []).filter((f) => f.key !== targetKey);
    if (settings.customFestivals.length === before) {
      res.status(404);
      throw new Error('Custom festival not found');
    }
    if (settings.festivalTheme === targetKey) {
      settings.festivalTheme = 'none';
      settings.festivalTitle = '';
      settings.festivalCoupon = '';
      settings.festivalDiscountPercent = 0;
    }
    await settings.save();
    res.json({
      success: true,
      message: 'Custom festival deleted',
      customFestivals: settings.customFestivals,
      festivalTheme: settings.festivalTheme,
    });
  } catch (error) {
    next(error);
  }
});

// @desc    List all coupons (Admin only)
// @route   GET /api/settings/coupons
// @access  Private/Admin
router.get('/coupons', protect, adminOnly, async (_req, res, next) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json({ success: true, coupons });
  } catch (error) {
    next(error);
  }
});

// @desc    Create a new coupon (Admin only)
// @route   POST /api/settings/coupons
// @access  Private/Admin
router.post('/coupons', protect, adminOnly, async (req, res, next) => {
  try {
    const code = String(req.body.code || '').trim().toUpperCase();
    const discountType = req.body.discountType === 'flat' ? 'flat' : 'percent';
    const discountValue = Number(req.body.discountValue);
    const minOrderAmount = Math.max(0, Number(req.body.minOrderAmount) || 0);

    if (!code) {
      res.status(400);
      throw new Error('Coupon code is required');
    }
    if (!discountValue || discountValue <= 0) {
      res.status(400);
      throw new Error('Enter a valid discount value');
    }
    if (discountType === 'percent' && discountValue > 100) {
      res.status(400);
      throw new Error('Percentage discount cannot exceed 100%');
    }

    const exists = await Coupon.findOne({ code });
    if (exists) {
      res.status(409);
      throw new Error(`Coupon "${code}" already exists`);
    }

    const coupon = await Coupon.create({
      code,
      discountType,
      discountValue,
      minOrderAmount,
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: `Coupon "${code}" created!`,
      coupon,
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Toggle coupon active/inactive (Admin only)
// @route   PATCH /api/settings/coupons/:id
// @access  Private/Admin
router.patch('/coupons/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      res.status(404);
      throw new Error('Coupon not found');
    }
    coupon.isActive = req.body.isActive !== undefined ? Boolean(req.body.isActive) : !coupon.isActive;
    await coupon.save();
    res.json({ success: true, coupon });
  } catch (error) {
    next(error);
  }
});

// @desc    Delete a coupon (Admin only)
// @route   DELETE /api/settings/coupons/:id
// @access  Private/Admin
router.delete('/coupons/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const deleted = await Coupon.findByIdAndDelete(req.params.id);
    if (!deleted) {
      res.status(404);
      throw new Error('Coupon not found');
    }
    res.json({ success: true, message: 'Coupon deleted' });
  } catch (error) {
    next(error);
  }
});

// @desc    Validate & calculate coupon discount for checkout
// @route   POST /api/settings/coupons/apply
// @access  Public
router.post('/coupons/apply', async (req, res, next) => {
  try {
    const code = String(req.body.code || '').trim().toUpperCase();
    const subtotal = Math.max(0, Number(req.body.subtotal) || 0);

    if (!code) {
      res.status(400);
      throw new Error('Please enter a coupon code');
    }

    let coupon = await Coupon.findOne({ code, isActive: true });

    // Fallback: also accept the active festival animation coupon saved in Settings
    if (!coupon) {
      const settings = await getOrCreateSettings();
      if (
        settings.festivalTheme !== 'none' &&
        settings.festivalCoupon &&
        settings.festivalCoupon.toUpperCase() === code &&
        settings.festivalDiscountPercent > 0
      ) {
        coupon = {
          code: settings.festivalCoupon.toUpperCase(),
          discountType: 'percent',
          discountValue: settings.festivalDiscountPercent,
          minOrderAmount: 0,
        };
      }
    }

    if (!coupon) {
      res.status(404);
      throw new Error('Invalid or inactive coupon code');
    }

    if (subtotal < coupon.minOrderAmount) {
      res.status(400);
      throw new Error(`Minimum order of ₹${coupon.minOrderAmount} required for "${code}"`);
    }

    const discountAmount =
      coupon.discountType === 'percent'
        ? Math.min(subtotal, Math.round((subtotal * coupon.discountValue) / 100))
        : Math.min(subtotal, Math.round(coupon.discountValue));

    res.json({
      success: true,
      coupon: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
      },
      discountAmount,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
