import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import connectDB from './config/db.js';
import { uploadsDir } from './middleware/uploadMiddleware.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import customerRoutes from './routes/customerRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import announcementRoutes from './routes/announcementRoutes.js';
import settingRoutes from './routes/settingRoutes.js';

dotenv.config();
connectDB();

const app = express();
app.disable('x-powered-by');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Standard HTTP security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '0');
  next();
});

const allowedOrigins = [
  process.env.CLIENT_URL,
  'https://e-commerce-cartora.vercel.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
].filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return cb(null, true);
      }
      const err = new Error('Not allowed by CORS policy');
      err.statusCode = 403;
      return cb(err);
    },
    credentials: true,
  })
);

// Lightweight in-memory rate limiter for auth endpoints (prevents brute-force)
const authAttempts = new Map();
const authRateLimit = (req, res, next) => {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const maxAttempts = 25;
  const record = authAttempts.get(ip);
  if (!record || now - record.start > windowMs) {
    authAttempts.set(ip, { start: now, count: 1 });
    return next();
  }
  record.count += 1;
  if (record.count > maxAttempts) {
    res.status(429);
    return next(new Error('Too many authentication attempts. Please try again after 15 minutes.'));
  }
  return next();
};

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static folder for uploaded product images
app.use('/uploads', express.static(uploadsDir || path.join(__dirname, 'uploads')));

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'Cartora MERN E-Commerce API',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRateLimit, authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/admin', customerRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/settings', settingRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Cartora API server running on http://localhost:${PORT}`);
});
