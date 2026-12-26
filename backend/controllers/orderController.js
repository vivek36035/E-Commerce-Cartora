import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Setting from '../models/Setting.js';
import Coupon from '../models/Coupon.js';

const generateOrderNumber = () => {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `NV-${stamp}-${rand}`;
};

// @desc    Create a new order
// @route   POST /api/orders
// @access  Private
export const createOrder = async (req, res, next) => {
  try {
    const { items, shippingAddress, paymentMethod = 'COD', couponCode = '' } = req.body;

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

    const validatedItems = [];
    let subtotal = 0;

    for (const item of items) {
      const qty = Math.floor(Number(item.quantity));
      if (!item.productId || Number.isNaN(qty) || qty < 1) {
        res.status(400);
        throw new Error('Invalid order item or quantity');
      }

      const product = await Product.findById(item.productId);
      if (!product) {
        res.status(404);
        throw new Error('One of the products in your cart is no longer available');
      }

      if (product.stock < qty) {
        res.status(409);
        throw new Error(`Insufficient stock for "${product.name}". Only ${product.stock} left.`);
      }

      validatedItems.push({
        product: product._id,
        name: product.name,
        image: product.image,
        price: product.price,
        quantity: qty,
        size: item.size ? String(item.size).trim() : 'Free Size',
      });

      subtotal += product.price * qty;
    }

    // Decrement product stock
    for (const item of validatedItems) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: -item.quantity },
      });
    }

    const storeSettings = await Setting.findOne({ key: 'store' });
    const freeThreshold = storeSettings?.freeShippingThreshold ?? 1999;
    const baseShippingFee = storeSettings?.shippingFee ?? 99;
    const shippingFee = subtotal >= freeThreshold ? 0 : baseShippingFee;

    let discountAmount = 0;
    const normalizedCode = String(couponCode || '').trim().toUpperCase();
    if (normalizedCode) {
      const coupon = await Coupon.findOne({ code: normalizedCode, isActive: true });
      if (coupon && subtotal >= coupon.minOrderAmount) {
        discountAmount =
          coupon.discountType === 'percent'
            ? Math.min(subtotal, Math.round((subtotal * coupon.discountValue) / 100))
            : Math.min(subtotal, Math.round(coupon.discountValue));
      }
    }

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
      paymentMethod: ['COD', 'Card', 'UPI'].includes(paymentMethod) ? paymentMethod : 'COD',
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

    order.status = status;
    await order.save();

    res.json({
      success: true,
      message: `Order status updated to ${status}`,
      order,
    });
  } catch (error) {
    next(error);
  }
};
