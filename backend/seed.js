import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Product from './models/Product.js';
import Order from './models/Order.js';

dotenv.config();

const sampleProducts = [
  {
    name: 'Aether Wireless Studio Headphones',
    description:
      'Active noise-cancelling over-ear headphones crafted with anodized aluminum yokes, memory-foam ear cushions, and 40-hour lossless battery life.',
    price: 14999,
    compareAtPrice: 18999,
    category: 'Audio',
    brand: 'Aether Audio',
    sku: 'AA-HP-001',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85',
    stock: 28,
    featured: true,
    rating: 4.9,
    reviewCount: 142,
  },
  {
    name: 'Chrono Minimalist Wristwatch',
    description:
      'Sapphire crystal dress watch with brushed stainless steel bezel, Japanese quartz movement, and full-grain Italian leather strap.',
    price: 8499,
    compareAtPrice: 10999,
    category: 'Accessories',
    brand: 'Meridian',
    sku: 'MR-WT-014',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85',
    stock: 19,
    featured: true,
    rating: 4.8,
    reviewCount: 89,
  },
  {
    name: 'Solace Ceramic Pour-Over Kettle',
    description:
      'Precision gooseneck electric kettle featuring variable temperature control, matte terracotta powder finish, and rapid 90-second boil.',
    price: 4299,
    compareAtPrice: 5199,
    category: 'Home & Living',
    brand: 'Kuro Home',
    sku: 'KH-KT-022',
    image: 'https://images.unsplash.com/photo-1517256064527-09c73fc73e38?auto=format&fit=crop&w=900&q=85',
    stock: 34,
    featured: true,
    rating: 4.7,
    reviewCount: 64,
  },
  {
    name: 'Strata Knit Runner Sneakers',
    description:
      'Featherweight breathable knit runners built on a dual-density responsive midsole for effortless all-day city movement.',
    price: 6299,
    compareAtPrice: 7499,
    category: 'Footwear',
    brand: 'Veloce',
    sku: 'VL-SN-045',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85',
    stock: 42,
    featured: true,
    rating: 4.8,
    reviewCount: 211,
  },
  {
    name: 'Apex Smart Watch Series 4',
    description:
      'Always-on LTPO AMOLED display, dual-band GPS tracking, continuous heart-rate telemetry, and 5ATM swim resistance.',
    price: 19999,
    compareAtPrice: 23999,
    category: 'Electronics',
    brand: 'NovaTech',
    sku: 'NT-SW-008',
    image: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=900&q=85',
    stock: 14,
    featured: true,
    rating: 4.9,
    reviewCount: 178,
  },
  {
    name: 'Linen Overshirt — Stone Sand',
    description:
      'Relaxed-fit heavyweight European flax linen overshirt with corozo nut buttons and dual chest utility pockets.',
    price: 3499,
    compareAtPrice: null,
    category: 'Apparel',
    brand: 'Atelier Nine',
    sku: 'AN-LS-103',
    image: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=900&q=85',
    stock: 25,
    featured: false,
    rating: 4.6,
    reviewCount: 47,
  },
  {
    name: 'Polaroid Instant Analog Camera',
    description:
      'Classic point-and-shoot instant film camera with auto-focus dual lens system, built-in flash, and self-timer mode.',
    price: 11499,
    compareAtPrice: 12999,
    category: 'Electronics',
    brand: 'Optik',
    sku: 'OP-CM-019',
    image: 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=900&q=85',
    stock: 4,
    featured: true,
    rating: 4.7,
    reviewCount: 93,
  },
  {
    name: 'Botanical Glow Serum 30ml',
    description:
      'Concentrated vitamin C and squalane facial oil cold-pressed for deep barrier hydration and natural morning radiance.',
    price: 1899,
    compareAtPrice: 2299,
    category: 'Beauty',
    brand: 'Soléa Skin',
    sku: 'SS-SR-051',
    image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=900&q=85',
    stock: 50,
    featured: false,
    rating: 4.8,
    reviewCount: 132,
  },
  {
    name: 'Heritage Leather Weekender',
    description:
      'Full-grain vegetable-tanned duffel bag sized for cabin carry-on with solid brass zippers and padded laptop sleeve.',
    price: 9799,
    compareAtPrice: 11999,
    category: 'Accessories',
    brand: 'Nomad Goods',
    sku: 'NG-WK-009',
    image: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=85',
    stock: 11,
    featured: false,
    rating: 4.9,
    reviewCount: 74,
  },
  {
    name: 'Nordic Sculpted Desk Lamp',
    description:
      'Architectural matte-black task lamp with stepless warm-to-daylight dimming and weighted marble base.',
    price: 4999,
    compareAtPrice: null,
    category: 'Home & Living',
    brand: 'Kuro Home',
    sku: 'KH-LP-031',
    image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=85',
    stock: 3,
    featured: false,
    rating: 4.6,
    reviewCount: 38,
  },
  {
    name: 'Merino Crewneck Sweater',
    description:
      'Ultra-fine 19.5-micron Australian merino knit offering natural thermoregulation and pill-resistant softness.',
    price: 4599,
    compareAtPrice: 5499,
    category: 'Apparel',
    brand: 'Atelier Nine',
    sku: 'AN-SW-204',
    image: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=900&q=85',
    stock: 22,
    featured: false,
    rating: 4.7,
    reviewCount: 55,
  },
  {
    name: 'Pulse Portable Bluetooth Speaker',
    description:
      '360-degree spatial acoustics inside a rugged IP67 waterproof woven fabric enclosure with 20-hour playtime.',
    price: 5499,
    compareAtPrice: 6499,
    category: 'Audio',
    brand: 'Aether Audio',
    sku: 'AA-SP-012',
    image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=85',
    stock: 31,
    featured: false,
    rating: 4.7,
    reviewCount: 118,
  },
];

const sampleCustomers = [
  {
    name: 'Aarav Mehta',
    email: 'aarav.mehta@example.com',
    password: 'User@123',
    role: 'user',
    phone: '+91 98201 44510',
    address: {
      street: '14 Marine Drive, Apt 8B',
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400020',
      country: 'India',
    },
  },
  {
    name: 'Priya Sharma',
    email: 'priya.sharma@example.com',
    password: 'User@123',
    role: 'user',
    phone: '+91 99104 77821',
    address: {
      street: '204 Indiranagar 12th Main',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560038',
      country: 'India',
    },
  },
  {
    name: 'Rohan Kulkarni',
    email: 'rohan.k@example.com',
    password: 'User@123',
    role: 'user',
    phone: '+91 97652 33190',
    address: {
      street: '72 Koregaon Park Lane 5',
      city: 'Pune',
      state: 'Maharashtra',
      postalCode: '411001',
      country: 'India',
    },
  },
  {
    name: 'Ananya Verma',
    email: 'ananya.verma@example.com',
    password: 'User@123',
    role: 'user',
    phone: '+91 98111 66042',
    address: {
      street: '9 Hauz Khas Enclave',
      city: 'New Delhi',
      state: 'Delhi',
      postalCode: '110016',
      country: 'India',
    },
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    await Promise.all([Order.deleteMany(), Product.deleteMany(), User.deleteMany()]);
    console.log('Cleared existing collections.');

    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminEmail || !adminPassword) {
      throw new Error('Please set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env before seeding.');
    }

    const admin = await User.create({
      name: 'Cartora Admin',
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      phone: '+91 90000 00001',
      address: {
        street: 'HQ Tower, MG Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560001',
        country: 'India',
      },
      lastLoginAt: new Date(),
    });

    const createdCustomers = [];
    for (const c of sampleCustomers) {
      const user = await User.create({ ...c, lastLoginAt: new Date() });
      createdCustomers.push(user);
    }

    const products = await Product.insertMany(
      sampleProducts.map((p) => ({ ...p, createdBy: admin._id }))
    );

    const sampleOrders = [
      {
        orderNumber: 'NV-2026-1001',
        user: createdCustomers[0]._id,
        items: [
          {
            product: products[0]._id,
            name: products[0].name,
            image: products[0].image,
            price: products[0].price,
            quantity: 1,
          },
          {
            product: products[2]._id,
            name: products[2].name,
            image: products[2].image,
            price: products[2].price,
            quantity: 1,
          },
        ],
        shippingAddress: {
          fullName: createdCustomers[0].name,
          phone: createdCustomers[0].phone,
          ...createdCustomers[0].address,
        },
        paymentMethod: 'Card',
        subtotal: products[0].price + products[2].price,
        shippingFee: 0,
        totalAmount: products[0].price + products[2].price,
        status: 'Delivered',
      },
      {
        orderNumber: 'NV-2026-1002',
        user: createdCustomers[1]._id,
        items: [
          {
            product: products[4]._id,
            name: products[4].name,
            image: products[4].image,
            price: products[4].price,
            quantity: 1,
          },
        ],
        shippingAddress: {
          fullName: createdCustomers[1].name,
          phone: createdCustomers[1].phone,
          ...createdCustomers[1].address,
        },
        paymentMethod: 'UPI',
        subtotal: products[4].price,
        shippingFee: 0,
        totalAmount: products[4].price,
        status: 'Shipped',
      },
      {
        orderNumber: 'NV-2026-1003',
        user: createdCustomers[2]._id,
        items: [
          {
            product: products[3]._id,
            name: products[3].name,
            image: products[3].image,
            price: products[3].price,
            quantity: 2,
          },
        ],
        shippingAddress: {
          fullName: createdCustomers[2].name,
          phone: createdCustomers[2].phone,
          ...createdCustomers[2].address,
        },
        paymentMethod: 'COD',
        subtotal: products[3].price * 2,
        shippingFee: 0,
        totalAmount: products[3].price * 2,
        status: 'Pending',
      },
      {
        orderNumber: 'NV-2026-1004',
        user: createdCustomers[0]._id,
        items: [
          {
            product: products[7]._id,
            name: products[7].name,
            image: products[7].image,
            price: products[7].price,
            quantity: 2,
          },
        ],
        shippingAddress: {
          fullName: createdCustomers[0].name,
          phone: createdCustomers[0].phone,
          ...createdCustomers[0].address,
        },
        paymentMethod: 'UPI',
        subtotal: products[7].price * 2,
        shippingFee: 0,
        totalAmount: products[7].price * 2,
        status: 'Processing',
      },
    ];

    await Order.insertMany(sampleOrders);

    console.log('\nSeed completed successfully!');
    console.log(`- Admin account:    ${adminEmail} (password from backend/.env)`);
    console.log(`- Sample customer:  aarav.mehta@example.com / User@123`);
    console.log(`- Seeded ${createdCustomers.length} customers, ${products.length} products, ${sampleOrders.length} orders.`);
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seedDatabase();
