import crypto from 'crypto';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Setting from '../models/Setting.js';
import Coupon from '../models/Coupon.js';

const generateOrderNumber = () => {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `NV-${stamp}-${rand}`;
};

const verifyRazorpaySignature = (orderId, paymentId, signature) => {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret || !orderId || !paymentId || !signature) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  const bufA = Buffer.from(expected, 'utf8');
  const bufB = Buffer.from(String(signature), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

const resolveCouponDiscount = async (couponCode, subtotal) => {
  const normalizedCode = String(couponCode || '').trim().toUpperCase();
  if (!normalizedCode) return { code: '', discountAmount: 0 };

  let coupon = await Coupon.findOne({ code: normalizedCode, isActive: true });
  if (!coupon) {
    const storeSettings = await Setting.findOne({ key: 'store' });
    if (
      storeSettings &&
      storeSettings.festivalTheme !== 'none' &&
      storeSettings.festivalCoupon &&
      storeSettings.festivalCoupon.toUpperCase() === normalizedCode &&
      storeSettings.festivalDiscountPercent > 0
    ) {
      coupon = {
        code: storeSettings.festivalCoupon.toUpperCase(),
        discountType: 'percent',
        discountValue: storeSettings.festivalDiscountPercent,
        minOrderAmount: 0,
      };
    }
  }

  if (!coupon || subtotal < (coupon.minOrderAmount || 0)) {
    return { code: '', discountAmount: 0 };
  }

  const discountAmount =
    coupon.discountType === 'percent'
      ? Math.min(subtotal, Math.round((subtotal * coupon.discountValue) / 100))
      : Math.min(subtotal, Math.round(coupon.discountValue));

  return { code: normalizedCode, discountAmount };
};

// @desc    Create a new order
// @route   POST /api/orders
// @access  Private
export const createOrder = async (req, res, next) => {
  const decremented = [];
  try {
    const {
      items,
      shippingAddress,
      paymentMethod = 'COD',
      couponCode = '',
      razorpayOrderId = '',
      razorpayPaymentId = '',
      razorpaySignature = '',
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      res.status(400);
      throw new Error('Your cart is empty');
    }

    const requiredAddr = ['fullName', 'phone', 'street', 'city', 'state', 'postalCode'];
    for (const field of requiredAddr) {
      if (!shippingAddress || !String(shippingAddress[field] || '').trim()) {
        res.status(400);
        throw new Error(`Shipping address field "${field}" is required`);
      }
    }

    const normalizedMethod = ['COD', 'Card', 'UPI'].includes(paymentMethod)
      ? paymentMethod
      : 'COD';

    // Server-side Razorpay signature verification for online UPI payments
    let paymentStatus = 'Pending';
    if (normalizedMethod === 'UPI') {
      if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
        res.status(400);
        throw new Error('Verified Razorpay payment proof is required for online payment orders.');
      }
      if (!verifyRazorpaySignature(razorpayOrderId, razorpayPaymentId, razorpaySignature)) {
        res.status(400);
        throw new Error('Razorpay payment signature verification failed.');
      }
      paymentStatus = 'Paid';
    }

    const validatedItems = [];
    let subtotal = 0;

    // Atomic conditional stock decrement with rollback if any item is unavailable
    for (const item of items) {
      const qty = Math.floor(Number(item.quantity));
      if (!item.productId || Number.isNaN(qty) || qty < 1) {
        res.status(400);
        throw new Error('Invalid order item or quantity');
      }

      const sizeLabel = item.size ? String(item.size).trim() : '';
      const existingCheck = await Product.findById(item.productId).select('name stock variantStock');
      if (!existingCheck) {
        res.status(404);
        throw new Error('One of the products in your cart is no longer available');
      }

      const matchedVariant =
        sizeLabel && Array.isArray(existingCheck.variantStock)
          ? existingCheck.variantStock.find(
              (v) => v.label.toLowerCase() === sizeLabel.toLowerCase()
            )
          : null;

      let product;
      if (matchedVariant) {
        product = await Product.findOneAndUpdate(
          {
            _id: item.productId,
            variantStock: {
              $elemMatch: { label: matchedVariant.label, stock: { $gte: qty } },
            },
          },
          { $inc: { stock: -qty, 'variantStock.$.stock': -qty } },
          { new: true }
        );
        if (!product) {
          res.status(409);
          throw new Error(
            `Insufficient stock for "${existingCheck.name}" (${matchedVariant.label}). Only ${matchedVariant.stock} left.`
          );
        }
        decremented.push({ productId: product._id, qty, variantLabel: matchedVariant.label });
      } else {
        product = await Product.findOneAndUpdate(
          { _id: item.productId, stock: { $gte: qty } },
          { $inc: { stock: -qty } },
          { new: true }
        );
        if (!product) {
          res.status(409);
          throw new Error(
            `Insufficient stock for "${existingCheck.name}". Only ${existingCheck.stock} left.`
          );
        }
        decremented.push({ productId: product._id, qty, variantLabel: '' });
      }

      validatedItems.push({
        product: product._id,
        name: product.name,
        image: product.image,
        price: product.price,
        quantity: qty,
        size: sizeLabel || 'Free Size',
      });

      subtotal += product.price * qty;
    }

    const storeSettings = await Setting.findOne({ key: 'store' });
    const freeThreshold = storeSettings?.freeShippingThreshold ?? 1999;
    const baseShippingFee = storeSettings?.shippingFee ?? 99;
    const shippingFee = subtotal >= freeThreshold ? 0 : baseShippingFee;

    const { code: appliedCode, discountAmount } = await resolveCouponDiscount(
      couponCode,
      subtotal
    );

    const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      user: req.user._id,
      items: validatedItems,
      shippingAddress: {
        fullName: String(shippingAddress.fullName).trim(),
        phone: String(shippingAddress.phone).trim(),
        street: String(shippingAddress.street).trim(),
        city: String(shippingAddress.city).trim(),
        state: String(shippingAddress.state).trim(),
        postalCode: String(shippingAddress.postalCode).trim(),
        country: String(shippingAddress.country || 'India').trim(),
      },
      paymentMethod: normalizedMethod,
      paymentStatus,
      razorpayOrderId: normalizedMethod === 'UPI' ? String(razorpayOrderId) : '',
      razorpayPaymentId: normalizedMethod === 'UPI' ? String(razorpayPaymentId) : '',
      couponCode: appliedCode,
      discountAmount,
      subtotal,
      shippingFee,
      totalAmount,
      status: 'Pending',
    });

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      order,
    });
  } catch (error) {
    // Roll back any stock already decremented if order creation failed
    if (decremented.length > 0) {
      await Promise.all(
        decremented.map(({ productId, qty, variantLabel }) =>
          variantLabel
            ? Product.findOneAndUpdate(
                { _id: productId, 'variantStock.label': variantLabel },
                { $inc: { stock: qty, 'variantStock.$.stock': qty } }
              )
            : Product.findByIdAndUpdate(productId, { $inc: { stock: qty } })
        )
      ).catch(() => {});
    }
    next(error);
  }
};

// @desc    Get logged-in user's orders
// @route   GET /api/orders/mine
// @access  Private
export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, orders });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all orders (Admin only)
// @route   GET /api/orders
// @access  Private/Admin
export const getAllOrders = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status && status !== 'All') {
      filter.status = status;
    }

    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .populate('user', 'name email phone');

    res.json({ success: true, orders });
  } catch (error) {
    next(error);
  }
};

// @desc    Update order status (Admin only)
// @route   PATCH /api/orders/:id/status
// @access  Private/Admin
export const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowed = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
    if (!allowed.includes(status)) {
      res.status(400);
      throw new Error('Invalid order status');
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    const prevStatus = order.status;
    if (prevStatus === 'Cancelled' && status !== 'Cancelled') {
      res.status(409);
      throw new Error('Cancelled orders cannot be reopened.');
    }
    if (prevStatus === 'Delivered' && status !== 'Delivered') {
      res.status(409);
      throw new Error('Delivered orders cannot be reverted to an earlier status.');
    }

    order.status = status;
    if (prevStatus !== 'Delivered' && status === 'Delivered') {
      order.deliveredAt = new Date();
    }
    await order.save();

    // Restore product & variant stock automatically when cancelling an active order
    if (prevStatus !== 'Cancelled' && status === 'Cancelled') {
      await Promise.all(
        (order.items || []).map(async (item) => {
          const updatedVariant = await Product.findOneAndUpdate(
            { _id: item.product, 'variantStock.label': item.size },
            { $inc: { stock: item.quantity, 'variantStock.$.stock': item.quantity } }
          );
          if (!updatedVariant) {
            await Product.findByIdAndUpdate(item.product, {
              $inc: { stock: item.quantity },
            });
          }
        })
      );
    }

    res.json({
      success: true,
      message:
        prevStatus !== 'Cancelled' && status === 'Cancelled'
          ? 'Order cancelled and stock restored'
          : `Order status updated to ${status}`,
      order,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Request a return for a delivered order (Customer)
// @route   POST /api/orders/:id/return
// @access  Private
export const requestOrderReturn = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }
    if (String(order.user) !== String(req.user._id)) {
      res.status(403);
      throw new Error('Not authorized to request a return for this order');
    }
    if (order.status !== 'Delivered') {
      res.status(400);
      throw new Error('Only delivered orders can be returned');
    }
    const deliveredRef = order.deliveredAt || order.updatedAt || order.createdAt;
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    if (deliveredRef && Date.now() - new Date(deliveredRef).getTime() > sevenDaysMs) {
      res.status(400);
      throw new Error('Return window expired. Returns are only allowed within 7 days of delivery.');
    }
    const existingStatus = order.returnRequest?.status || 'None';
    if (existingStatus !== 'None') {
      res.status(409);
      throw new Error(
        existingStatus === 'Rejected'
          ? 'A return request for this order was already rejected and cannot be re-submitted.'
          : `Return request is already ${existingStatus.toLowerCase()}`
      );
    }

    const reason = String(req.body.reason || '').trim();
    const comment = String(req.body.comment || '').trim().slice(0, 500);
    if (!reason) {
      res.status(400);
      throw new Error('Please select a reason for return');
    }

    order.returnRequest = {
      status: 'Pending',
      reason,
      comment,
      adminNote: '',
      requestedAt: new Date(),
      resolvedAt: null,
      stockRestored: false,
      restockedAt: null,
    };
    await order.save();

    res.status(201).json({
      success: true,
      message: 'Return request submitted! Our team will verify and respond shortly.',
      order,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all return requests (Admin only)
// @route   GET /api/orders/returns
// @access  Private/Admin
export const getReturnRequests = async (_req, res, next) => {
  try {
    const returns = await Order.find({
      'returnRequest.status': { $in: ['Pending', 'Approved', 'Rejected'] },
    })
      .sort({ 'returnRequest.requestedAt': -1, updatedAt: -1 })
      .populate('user', 'name email phone');

    const stats = {
      total: returns.length,
      pending: returns.filter((o) => o.returnRequest?.status === 'Pending').length,
      approved: returns.filter((o) => o.returnRequest?.status === 'Approved').length,
      rejected: returns.filter((o) => o.returnRequest?.status === 'Rejected').length,
    };

    res.json({ success: true, stats, returns });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve or reject a return request (Admin only)
// @route   PATCH /api/orders/:id/return
// @access  Private/Admin
export const resolveReturnRequest = async (req, res, next) => {
  try {
    const { action, adminNote = '' } = req.body;
    if (!['Approved', 'Rejected'].includes(action)) {
      res.status(400);
      throw new Error('Invalid action. Use "Approved" or "Rejected".');
    }

    const order = await Order.findById(req.params.id).populate('user', 'name email phone');
    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }
    if (!order.returnRequest || order.returnRequest.status === 'None') {
      res.status(400);
      throw new Error('No return request exists for this order');
    }
    if (order.returnRequest.status !== 'Pending') {
      res.status(409);
      throw new Error(
        `This return request is already ${order.returnRequest.status.toLowerCase()} and cannot be changed.`
      );
    }

    order.returnRequest.status = action;
    order.returnRequest.adminNote = String(adminNote || '').trim().slice(0, 500);
    order.returnRequest.resolvedAt = new Date();
    // Do NOT auto-restock on approval — Admin must inspect/clean & click "Verify & Add to Stock"
    await order.save();

    res.json({
      success: true,
      message:
        action === 'Approved'
          ? 'Return approved! Item is now awaiting inspection before adding back to stock.'
          : 'Return request rejected.',
      order,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify/clean returned items and add them back to sellable stock (Admin only)
// @route   POST /api/orders/:id/return/restock
// @access  Private/Admin
export const restockReturnedOrder = async (req, res, next) => {
  try {
    // Atomically claim the order so concurrent requests can never double-restock
    const order = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        'returnRequest.status': 'Approved',
        'returnRequest.stockRestored': { $ne: true },
      },
      {
        $set: {
          'returnRequest.stockRestored': true,
          'returnRequest.restockedAt': new Date(),
        },
      },
      { new: true }
    ).populate('user', 'name email phone');

    if (!order) {
      const existing = await Order.findById(req.params.id).select('returnRequest');
      if (!existing) {
        res.status(404);
        throw new Error('Order not found');
      }
      if (existing.returnRequest?.status !== 'Approved') {
        res.status(400);
        throw new Error('Only approved returns can be verified and restocked');
      }
      res.status(409);
      throw new Error('This returned order has already been verified and added to stock');
    }

    const missingProducts = [];
    await Promise.all(
      (order.items || []).map(async (item) => {
        const updatedVariant = await Product.findOneAndUpdate(
          { _id: item.product, 'variantStock.label': item.size },
          { $inc: { stock: item.quantity, 'variantStock.$.stock': item.quantity } }
        );
        if (!updatedVariant) {
          const updatedMain = await Product.findByIdAndUpdate(item.product, {
            $inc: { stock: item.quantity },
          });
          if (!updatedMain) {
            missingProducts.push(item.name || String(item.product));
          }
        }
      })
    );

    res.json({
      success: true,
      message:
        missingProducts.length > 0
          ? `Verified! Note: deleted product(s) skipped: ${missingProducts.join(', ')}`
          : 'Returned items verified and added back to live stock!',
      order,
    });
  } catch (error) {
    next(error);
  }
};
