import User from '../models/User.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @desc    Admin dashboard overview stats
// @route   GET /api/admin/stats
// @access  Private/Admin
export const getDashboardStats = async (_req, res, next) => {
  try {
    const [
      totalProducts,
      lowStockCount,
      totalCustomers,
      orderAgg,
      recentOrders,
      recentCustomers,
    ] = await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ stock: { $lte: 5 } }),
      User.countDocuments({ role: 'user' }),
      Order.aggregate([
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalRevenue: {
              $sum: {
                $cond: [{ $ne: ['$status', 'Cancelled'] }, '$totalAmount', 0],
              },
            },
            pendingOrders: {
              $sum: {
                $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0],
              },
            },
          },
        },
      ]),
      Order.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('user', 'name email'),
      User.find({ role: 'user' })
        .select('-password')
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    const orderSummary = orderAgg[0] || {
      totalOrders: 0,
      totalRevenue: 0,
      pendingOrders: 0,
    };

    res.json({
      success: true,
      stats: {
        totalProducts,
        lowStockCount,
        totalCustomers,
        totalOrders: orderSummary.totalOrders,
        totalRevenue: orderSummary.totalRevenue,
        pendingOrders: orderSummary.pendingOrders,
      },
      recentOrders,
      recentCustomers,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all registered customers with order stats (Admin only)
// @route   GET /api/admin/customers
// @access  Private/Admin
export const getCustomers = async (req, res, next) => {
  try {
    const { search = '', sort = 'newest' } = req.query;

    const matchStage = { role: 'user' };
    if (search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      matchStage.$or = [
        { name: rx },
        { email: rx },
        { phone: rx },
        { 'address.city': rx },
      ];
    }

    const sortMap = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      name_asc: { name: 1 },
      spent_desc: { totalSpent: -1, createdAt: -1 },
      orders_desc: { orderCount: -1, createdAt: -1 },
    };
    const sortStage = sortMap[sort] || sortMap.newest;

    const customers = await User.aggregate([
      { $match: matchStage },
      {
        $lookup: {
          from: 'orders',
          localField: '_id',
          foreignField: 'user',
          as: 'orders',
        },
      },
      {
        $addFields: {
          orderCount: { $size: '$orders' },
          totalSpent: {
            $sum: {
              $map: {
                input: {
                  $filter: {
                    input: '$orders',
                    as: 'ord',
                    cond: { $ne: ['$$ord.status', 'Cancelled'] },
                  },
                },
                as: 'validOrd',
                in: '$$validOrd.totalAmount',
              },
            },
          },
          lastOrderAt: { $max: '$orders.createdAt' },
        },
      },
      {
        $project: {
          password: 0,
          orders: 0,
        },
      },
      { $sort: sortStage },
    ]);

    res.json({
      success: true,
      count: customers.length,
      customers,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single customer details & order history (Admin only)
// @route   GET /api/admin/customers/:id
// @access  Private/Admin
export const getCustomerById = async (req, res, next) => {
  try {
    const customer = await User.findById(req.params.id).select('-password');
    if (!customer || customer.role !== 'user') {
      res.status(404);
      throw new Error('Customer not found');
    }

    const orders = await Order.find({ user: customer._id }).sort({ createdAt: -1 });
    const totalSpent = orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((acc, o) => acc + o.totalAmount, 0);

    res.json({
      success: true,
      customer: {
        ...customer.toObject(),
        orderCount: orders.length,
        totalSpent,
      },
      orders,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Block or unblock a customer account (Admin only)
// @route   PATCH /api/admin/customers/:id/block
// @access  Private/Admin
export const toggleBlockCustomer = async (req, res, next) => {
  try {
    const customer = await User.findById(req.params.id).select('-password');
    if (!customer || customer.role !== 'user') {
      res.status(404);
      throw new Error('Customer not found');
    }

    const nextBlocked =
      req.body.isBlocked !== undefined ? Boolean(req.body.isBlocked) : !customer.isBlocked;

    customer.isBlocked = nextBlocked;
    customer.blockedReason = nextBlocked
      ? String(req.body.reason || 'Suspicious or fraudulent activity').trim()
      : '';

    await customer.save({ validateBeforeSave: false });

    res.json({
      success: true,
      message: nextBlocked
        ? `${customer.name} has been blocked.`
        : `${customer.name} has been unblocked.`,
      customer,
    });
  } catch (error) {
    next(error);
  }
};
