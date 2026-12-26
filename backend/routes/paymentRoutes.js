import express from 'express';
import crypto from 'crypto';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

const getRazorpayKeys = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret || keyId.startsWith('your_') || keySecret.startsWith('your_')) {
    return null;
  }
  return { keyId, keySecret };
};

// @desc    Verify a UPI VPA using Razorpay API
// @route   POST /api/payments/verify-upi
// @access  Private
router.post('/verify-upi', protect, async (req, res, next) => {
  try {
    const vpa = String(req.body.vpa || '').trim();
    if (!vpa || !/^[\w.-]+@[\w.-]+$/.test(vpa)) {
      res.status(400);
      throw new Error('Please enter a valid UPI ID (e.g. name@okaxis)');
    }

    const keys = getRazorpayKeys();
    if (!keys) {
      res.status(503);
      throw new Error(
        'Razorpay test keys are not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env.'
      );
    }

    const auth = Buffer.from(`${keys.keyId}:${keys.keySecret}`).toString('base64');
    const response = await fetch('https://api.razorpay.com/v1/payments/validate/vpa', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ vpa }),
    });

    const data = await response.json();

    if (!response.ok) {
      res.status(response.status);
      throw new Error(data?.error?.description || 'UPI verification failed');
    }

    if (!data.success) {
      res.status(400);
      throw new Error('Invalid or inactive UPI ID');
    }

    res.json({
      success: true,
      vpa: data.vpa,
      customerName: data.customer_name || 'Verified Account',
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Create a Razorpay order for Checkout popup
// @route   POST /api/payments/create-order
// @access  Private
router.post('/create-order', protect, async (req, res, next) => {
  try {
    const amount = Number(req.body.amount);
    if (!amount || amount <= 0) {
      res.status(400);
      throw new Error('Valid payment amount is required');
    }

    const keys = getRazorpayKeys();
    if (!keys) {
      res.status(503);
      throw new Error(
        'Razorpay test keys are not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env.'
      );
    }

    const auth = Buffer.from(`${keys.keyId}:${keys.keySecret}`).toString('base64');
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: Math.round(amount * 100), // INR to paise
        currency: 'INR',
        receipt: `cartora_${Date.now()}`,
      }),
    });

    const order = await response.json();
    if (!response.ok) {
      res.status(response.status);
      throw new Error(order?.error?.description || 'Failed to create Razorpay order');
    }

    res.json({
      success: true,
      keyId: keys.keyId,
      order,
    });
  } catch (error) {
    next(error);
  }
});

// @desc    Verify Razorpay payment signature
// @route   POST /api/payments/verify-payment
// @access  Private
router.post('/verify-payment', protect, async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    const keys = getRazorpayKeys();
    if (!keys) {
      res.status(400);
      throw new Error('Razorpay keys not configured');
    }

    const expected = crypto
      .createHmac('sha256', keys.keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expected !== razorpay_signature) {
      res.status(400);
      throw new Error('Payment signature verification failed');
    }

    res.json({ success: true, verified: true, paymentId: razorpay_payment_id });
  } catch (error) {
    next(error);
  }
});

export default router;
