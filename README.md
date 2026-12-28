# Cartora — Full-Stack MERN E-Commerce Platform

A production-ready full-stack e-commerce web application built with **MongoDB Atlas, Express.js, React 18 (Vite 6 + Tailwind CSS v4), and Node.js**, featuring **Cloudinary** media hosting and **Razorpay** online payments.

- **Live Storefront (Vercel):** https://e-commerce-cartora.vercel.app
- **Repository:** https://github.com/vivek36035/E-Commerce-Cartora

---

## Key Features

### Customer Storefront
- **Seasonal Festival Hero Engine:** Admin-controlled animated themes (**Simple**, **Christmas**, **Diwali**, **Ganesh Chaturthi**, **Holi**) with watermark-free looping videos, ambient canvas animations (auto-paused off-screen), festival wishes copy, synced Hot Deal pop-out & copyable coupon code.
- **Rotating Hot Deals Spotlight & Infinite Marquee:** Automatically showcases top-discount (`compareAtPrice > price`) and featured products.
- **Flipkart-Style Collapsible Filters (`/shop`):** Live faceted **Size / Variant (strictly in-stock)**, **Brand**, **Price (₹)** presets + custom range, and **In Stock Only** filters with flexible search.
- **Product Detail Page (`/products/:id`):** Multi-image auto-scrolling gallery with `<` / `>` arrows & hover pause, **per-variant stock status** (`In Stock` / `Only a few left` / `Only X left` / `Out of Stock`), expandable **Price History** sparkline chart (`Lowest Price Recorded`), specs table, and wishlist toggle.
- **Verified Customer Reviews & Real Clips (`/looks`):**
  - 1 editable review per customer per delivered product with **Verified Purchase** badge and name-only public privacy.
  - 5★–1★ breakdown bar chart, filter/sort pills, helpful vote toggle, separate **Photos** & **Videos** galleries, fullscreen lightbox, and **live in-browser camera photo/video recording** (`CameraModal`).
  - Dedicated **`Real Clips`** discovery feed (`/looks`) aggregating real buyer videos & photos with clickable *Shop This Item* cards.
- **Today's Budget Coach (Navbar):** Daily spending limit stored per user (`YYYY-MM-DD`, auto-resets on a new day) with a center-of-screen **`Budget Limit Reached!`** popup blocking items that exceed today's budget.
- **Isolated Cart, Wishlist & Checkout:**
  - Per-user cart (variant-safe `_id + selectedSize`) and wishlist (`localStorage`).
  - Slide-over Cart Drawer with live **Free Delivery Meter** + full Cart page.
  - Checkout with strict **10-digit mobile validation**, coupon application, saved addresses (with GPS location), post-`Place Order` **Payment Method modal** (`COD`, `Online Payment / Razorpay UPI`, `Card`), and printable invoices.
- **Customer Profile & Notifications (`/profile`, `/notifications`):** 7 profile tabs (*Edit Profile*, *Returns & Orders*, *Favourites*, *Saved Addresses*, *Bank Details*, *UPI IDs*, *Subscriptions*) plus live order updates & admin announcements bell.

### Admin Console (`/admin`)
- **Dedicated Admin Login (`/admin/login`)** protected by JWT + role middleware.
- **Overview Dashboard & Analytics (`/admin`, `/admin/analytics`):** Live KPIs, trading-style SVG revenue chart, and **grouped expandable low-stock notification bell** showing exact remaining quantity for each low/out-of-stock variant.
- **Product Manager (`/admin/products`):** Multi-image upload (Cloudinary) or URL with live preview, inline **`+ Add` Category**, 2-step **Variant Type (`+ Add Type`) + Per-Variant Quantity** builder (auto-locks & calculates total stock), and per-variant stock chips in the products table.
- **Category Manager (`/admin/categories`):** Unified alphabetical list of custom and built-in categories with delete actions.
- **Orders Manager (`/admin/orders`):** Filter/inspect orders, printable invoice, status transitions (`Pending` → `Processing` → `Shipped` → `Delivered` / `Cancelled`) with automatic stock restoration on cancel (including per-variant restock) and transition guards.
- **Customers Directory (`/admin/customers`):** Search, sort, filter (`All / Active / Blocked`), view order history, and block/unblock accounts with reason (enforced on login and active JWTs).
- **Announcements (`/admin/announcements`):** Publish store-wide announcements straight to customers' notification bells.
- **Offers & Delivery Settings (`/admin/settings`):** Live `freeShippingThreshold`, `shippingFee`, Coupon Code CRUD (0–100% cap), **Festival Animation & Offer** controls with **`Currently Used`** badges, auto-syncing festival coupons on save, and auto-deactivating them when switched back to Simple mode.

---

## Security & Performance Highlights
- **Strict CORS allowlist**, HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`), and `X-Powered-By` disabled.
- **In-memory rate limiting** on `/api/auth/*` (`25` attempts / `15 min` / IP → `429`).
- **Server-side Razorpay integrity:** Order amounts computed from live MongoDB prices/coupons/shipping; HMAC signature verified via `crypto.timingSafeEqual` on both `/verify-payment` and `POST /api/orders`.
- **Atomic inventory protection:** Conditional `findOneAndUpdate` (`stock: { $gte: qty }`) prevents overselling both total and per-variant stock, with automatic rollback on failure.
- **Standardized REST HTTP status codes** (`400`, `401`, `403`, `404`, `409`, `413`, `429`, `503`, `500`).
- **Zero-lag scrolling & code-splitting:** `React.lazy` routes (~40% smaller initial JS bundle), `React.memo` product cards, `content-visibility: auto`, zero `backdrop-blur` filters, off-screen canvas & `<video>` auto-pause via `IntersectionObserver`, and shared single `/api/settings` fetch.

---

## Project Structure

```
E Commerce/
├── backend/
│   ├── config/          # MongoDB Atlas & Cloudinary helpers
│   ├── controllers/     # Auth, Category, Customer, Order, Product
│   ├── middleware/      # JWT auth/admin/blocked checks, multer uploads, error handler
│   ├── models/          # User, Product, Order, Category, Coupon, Announcement, Setting
│   ├── routes/          # Express route modules (+ payments, announcements, settings)
│   ├── seed.js          # Database seed script (reads admin creds from .env)
│   └── server.js        # Express entry point
└── frontend/
    ├── public/          # Watermark-free festival hero videos & fallback image
    └── src/
        ├── api/         # Axios instance (VITE_API_URL + JWT interceptor)
        ├── components/  # Navbar, CartDrawer, FestivalOverlay, ProductCard, Modals, Charts
        ├── context/     # Auth, Cart (+ Today's Budget), Wishlist, Toast
        ├── pages/       # Storefront + lazy-loaded Admin Console pages
        └── utils/       # Formatting, categories & status helpers
```

---

## Local Setup

### 1. Configure `backend/.env`
Copy `backend/.env.example` to `backend/.env` and fill in your values (never commit `.env`):

```env
PORT=5000
NODE_ENV=development
MONGO_URI=your_mongodb_atlas_uri
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
ADMIN_EMAIL=your_admin_email
ADMIN_PASSWORD=your_admin_password
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
```

### 2. Start Backend API
```powershell
cd backend
npm.cmd install
npm.cmd run seed     # Optional: seeds admin, sample customers, products & orders
npm.cmd run dev      # http://localhost:5000
```

### 3. Start Frontend
```powershell
cd frontend
npm.cmd install
npm.cmd run dev      # http://localhost:5173
```

*(For production builds, set `VITE_API_URL` in Vercel to your Render backend URL.)*

---

## Main API Endpoints

| Method | Endpoint                                   | Access        | Description                                          |
|--------|--------------------------------------------|---------------|------------------------------------------------------|
| POST   | `/api/auth/register`                       | Public        | Register a new customer                              |
| POST   | `/api/auth/login`                          | Public        | Customer/user login                                  |
| POST   | `/api/auth/admin-login`                    | Public        | Admin-only login                                     |
| GET    | `/api/auth/me`                             | Private       | Current user profile                                 |
| PUT    | `/api/auth/profile`                        | Private       | Update profile / password                            |
| GET    | `/api/products`                            | Public        | List, search, filter (`brand`, in-stock `size`, price), sort + facets |
| GET    | `/api/products/categories`                 | Public        | Distinct product categories with counts              |
| GET    | `/api/products/media-feed`                 | Public        | Real customer review videos & photos feed (`/looks`) |
| GET    | `/api/products/:id`                        | Public        | Product detail (+ price history & sanitized reviews) |
| GET    | `/api/products/:id/can-review`             | Private       | Check delivered-order review eligibility             |
| POST   | `/api/products/:id/reviews`                | Private       | Submit review with photos/videos                     |
| PUT    | `/api/products/:id/reviews/:reviewId`      | Private       | Edit own review & media                              |
| DELETE | `/api/products/:id/reviews/:reviewId`      | Owner / Admin | Delete review (+ Cloudinary cleanup)                 |
| POST   | `/api/products/:id/reviews/:reviewId/helpful` | Private    | Toggle helpful vote                                  |
| POST   | `/api/products`                            | Admin         | Create product (multi-image & `variantStock`)        |
| PUT    | `/api/products/:id`                        | Admin         | Update product (+ records `priceHistory`)            |
| DELETE | `/api/products/:id`                        | Admin         | Delete product                                       |
| GET    | `/api/categories`                          | Public        | List custom categories                               |
| POST   | `/api/categories`                          | Admin         | Create custom category                               |
| DELETE | `/api/categories/:id`                      | Admin         | Delete custom category                               |
| POST   | `/api/orders`                              | Private       | Place order (atomic stock + Razorpay verification)   |
| GET    | `/api/orders/mine`                         | Private       | Logged-in customer's orders                          |
| GET    | `/api/orders`                              | Admin         | List all orders                                      |
| PATCH  | `/api/orders/:id/status`                   | Admin         | Update order status (+ restock on `Cancelled`)       |
| POST   | `/api/payments/create-order`               | Private       | Create Razorpay order (server-computed amount)       |
| POST   | `/api/payments/verify-payment`             | Private       | Verify Razorpay HMAC signature                       |
| GET    | `/api/settings`                            | Public        | Live delivery & festival animation settings          |
| PUT    | `/api/settings`                            | Admin         | Update delivery & festival settings                  |
| GET    | `/api/settings/coupons`                    | Admin         | List coupons                                         |
| POST   | `/api/settings/coupons`                    | Admin         | Create coupon (0–100% cap)                           |
| PATCH  | `/api/settings/coupons/:id`                | Admin         | Toggle coupon active/inactive                        |
| DELETE | `/api/settings/coupons/:id`                | Admin         | Delete coupon                                        |
| POST   | `/api/settings/coupons/apply`              | Public        | Validate & compute coupon discount                   |
| GET    | `/api/announcements`                       | Public        | Latest announcements                                 |
| POST   | `/api/announcements`                       | Admin         | Publish announcement                                 |
| DELETE | `/api/announcements/:id`                   | Admin         | Delete announcement                                  |
| GET    | `/api/admin/stats`                         | Admin         | Dashboard KPIs & recent activity                     |
| GET    | `/api/admin/customers`                     | Admin         | List customers with order counts & spend             |
| GET    | `/api/admin/customers/:id`                 | Admin         | Single customer details & orders                     |
| PATCH  | `/api/admin/customers/:id/block`           | Admin         | Block / unblock customer account                     |
