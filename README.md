# NovaStore — MERN Stack E-Commerce Platform

A full-stack e-commerce web application built with **MongoDB, Express.js, React (Vite + Tailwind CSS), and Node.js**.

## Key Features

### Customer Storefront
- Editorial storefront with featured essentials, category browsing, search, sorting, and product detail views
- **User Registration & Login** with JWT authentication and `bcryptjs` password hashing
- Persistent shopping bag (slide-over drawer + full cart page)
- Protected checkout flow with server-side price validation, stock checks, and order confirmation
- Customer profile editor and **My Orders** history

### Admin Console (`/admin`)
- **Overview Dashboard**: live KPIs for revenue, customers, products, orders, and low-stock alerts
- **Add / Edit / Delete Products**: full catalog manager supporting both **image file uploads** (via `multer`) and **image URLs**, with live preview
- **View Customers Directory**: inspect all registered customers with search, sorting (newest, highest spend, most orders), contact details, registration date, lifetime spend, and full per-customer order history
- **Orders Management**: review all customer orders and update fulfillment status (`Pending`, `Processing`, `Shipped`, `Delivered`, `Cancelled`)

## Project Structure

```
E Commerce/
├── backend/        # Express API, Mongoose models, JWT auth, multer uploads, seed script
└── frontend/       # React 18 + Vite + Tailwind CSS v4 + Lucide icons
```

## Quick Start

### 1. Make sure MongoDB is running
Default URI in `backend/.env`:
```env
MONGO_URI=mongodb://127.0.0.1:27017/novastore_ecommerce
```

### 2. Start the Backend API
```powershell
cd backend
npm.cmd install
npm.cmd run seed     # Seeds admin, 4 sample customers, 12 products, 4 orders
npm.cmd run dev      # Starts API at http://localhost:5000
```

### 3. Start the Frontend
```powershell
cd frontend
npm.cmd install
npm.cmd run dev      # Starts app at http://localhost:5173
```

## Seeded Demo Accounts

| Role     | Email                      | Password    |
|----------|----------------------------|-------------|
| Admin    | `admin@novastore.com`      | `Admin@123` |
| Customer | `aarav.mehta@example.com`  | `User@123`  |

## Main API Endpoints

| Method | Endpoint                        | Access  | Description                        |
|--------|---------------------------------|---------|------------------------------------|
| POST   | `/api/auth/register`            | Public  | Register a new customer            |
| POST   | `/api/auth/login`               | Public  | Login (user or admin)              |
| GET    | `/api/auth/me`                  | Private | Get current user profile           |
| PUT    | `/api/auth/profile`             | Private | Update profile / password          |
| GET    | `/api/products`                 | Public  | List/filter/sort/search products   |
| GET    | `/api/products/:id`             | Public  | Single product detail              |
| POST   | `/api/products`                 | Admin   | Add new product (JSON or multipart)|
| PUT    | `/api/products/:id`             | Admin   | Update product                     |
| DELETE | `/api/products/:id`             | Admin   | Delete product                     |
| GET    | `/api/admin/stats`              | Admin   | Dashboard KPIs & recent activity   |
| GET    | `/api/admin/customers`          | Admin   | List registered customers + spend  |
| GET    | `/api/admin/customers/:id`      | Admin   | Customer details + order history   |
| POST   | `/api/orders`                   | Private | Place an order                     |
| GET    | `/api/orders/mine`              | Private | Logged-in user's orders            |
| GET    | `/api/orders`                   | Admin   | List all orders                    |
| PATCH  | `/api/orders/:id/status`        | Admin   | Update order status                |
