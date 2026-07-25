# Roselle Algérie — Backend (Phase 2)

Node.js + Express + MongoDB backend covering:

- Authentication (register, login, logout, email verification, forgot/reset password, admin login)
- Product management (CRUD, images via Cloudinary, sizes, colors, discounts, stock, New/Featured/Sold Out flags)
- Categories (CRUD)
- Cart (add, update quantity, remove, clear, subtotal)
- Wishlist (add, remove, view)
- Security: bcrypt hashing, JWT auth, rate limiting, mongo-sanitize (NoSQL injection), helmet (headers/XSS), CORS lockdown, account lockout after failed logins

Not included yet (Phase 3 / 4, per the roadmap): orders, payments, delivery tracking, inventory low-stock alerts, reviews, coupons, analytics, notifications. Ask when you're ready and I'll build those on top of this.

## 1. Setup

```bash
cd backend
npm install
cp .env.example .env
```

Fill in `.env`:
- `MONGO_URI` — get this from MongoDB Atlas (free tier is fine)
- `JWT_SECRET` — any long random string
- `CLIENT_URL` — your frontend's URL (e.g. `http://localhost:5500` for Live Server)
- `EMAIL_*` — SMTP creds so verification/reset emails can send (Gmail App Password works)
- `CLOUDINARY_*` — free account at cloudinary.com, used for product image uploads
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` — a default admin account is auto-created on first run

## 2. Run

```bash
npm run dev
```

Server starts on `http://localhost:5000`. Health check: `GET /api/health`.

## 3. API Reference

### Auth — `/api/auth`
| Method | Endpoint | Body | Notes |
|---|---|---|---|
| POST | `/register` | name, email, password, phone | Sends verification email |
| GET | `/verify-email?token=` | — | Confirms account |
| POST | `/login` | email, password | Sets httpOnly cookie + returns JWT |
| POST | `/admin/login` | email, password | Admin-role accounts only |
| POST | `/logout` | — | Clears cookie |
| POST | `/forgot-password` | email | Sends reset link |
| POST | `/reset-password` | token, password | Sets new password |
| GET | `/me` | — (auth required) | Current user profile |

### Products — `/api/products`
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/` | public | Query params: `search, category, color, size, minPrice, maxPrice, isNew, isFeatured, sort, page, limit` |
| GET | `/:slug` | public | Single product, increments view count |
| POST | `/` | admin | multipart/form-data, field `images` (up to 6) |
| PUT | `/:id` | admin | Same as above, partial update |
| DELETE | `/:id` | admin | Deletes product + its Cloudinary images |
| POST | `/:id/remove-image` | admin | Body: `{ publicId }` |

### Categories — `/api/categories`
| Method | Endpoint | Auth |
|---|---|---|
| GET | `/` | public |
| POST | `/` | admin |
| PUT | `/:id` | admin |
| DELETE | `/:id` | admin |

### Cart — `/api/cart` (all require login)
| Method | Endpoint | Body |
|---|---|---|
| GET | `/` | — |
| POST | `/` | productId, quantity, size, color |
| PUT | `/:itemId` | quantity |
| DELETE | `/:itemId` | — |
| DELETE | `/` | — (clears cart) |

### Wishlist — `/api/wishlist` (all require login)
| Method | Endpoint | Body |
|---|---|---|
| GET | `/` | — |
| POST | `/` | productId |
| DELETE | `/:productId` | — |

## 4. Connecting your frontend

From your existing `script.js`, calls look like:

```js
const res = await fetch("http://localhost:5000/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, password })
});
const data = await res.json();
```

`credentials: "include"` is required so the httpOnly auth cookie is sent/stored.

## 5. Next steps (Phase 3)

When ready: Order model + checkout flow, stock auto-decrement on purchase, Cash on Delivery + card payment integration, delivery tracking fields, and an admin dashboard summary endpoint (today's sales, pending orders, revenue).
