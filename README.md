<div align="center">

# 🍕 PizzaHub — Pizza Ordering & Delivery Platform

**Hot & fresh pizza, delivered to your door.**
A role-based, full-stack platform where customers order pizza, vendors run their restaurant, and admins keep everything in check.

[![Live Site](https://img.shields.io/badge/Live%20Site-pizzahub--cyan.vercel.app-E63946?style=for-the-badge&logo=vercel&logoColor=white)](https://pizzahub-cyan.vercel.app)
[![Server](https://img.shields.io/badge/API%20Server-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://pizza-hub-server-tau.vercel.app)

[![Client Repo](https://img.shields.io/badge/Client-GitHub-181717?style=for-the-badge&logo=github)](https://github.com/montasir132/PizzaHub)
[![Server Repo](https://img.shields.io/badge/Server-GitHub-181717?style=for-the-badge&logo=github)](https://github.com/montasir132/PizzaHub-Server)

![PizzaHub Banner](./docs/screenshots/banner.png)

</div>

---

## 🛠️ Tech Stack

<div align="center">

<img src="https://skillicons.dev/icons?i=nextjs,react,ts,js,tailwind,nodejs,express,mongodb,vercel,git,github,vscode,postman&perline=7" alt="Tech icons" />

<br/><br/>

![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-000000?style=for-the-badge&logo=shadcnui&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-0055FF?style=for-the-badge&logo=framer&logoColor=white)

![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)
![Better Auth](https://img.shields.io/badge/Better_Auth-1F1F1F?style=for-the-badge&logo=auth0&logoColor=white)
![Google OAuth](https://img.shields.io/badge/Google_OAuth-4285F4?style=for-the-badge&logo=google&logoColor=white)

![Stripe](https://img.shields.io/badge/Stripe-635BFF?style=for-the-badge&logo=stripe&logoColor=white)
![ImgBB](https://img.shields.io/badge/ImgBB-Image_Hosting-1E90FF?style=for-the-badge&logo=imgur&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

</div>

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui, Framer Motion |
| **Auth** | Better Auth (MongoDB adapter), Google OAuth, JWT with role-based access |
| **Backend** | Node.js, Express.js, MongoDB |
| **Payments** | Stripe Checkout + Webhooks |
| **Image Hosting** | ImgBB |
| **Deployment** | Vercel (client + server) |

## ✨ Key Features

### 👤 Customer
- Browse, search, filter, and sort menu items (no login required)
- View item details and place an order with delivery date, address, and special instructions
- Track order status and cancel **pending** orders
- Customer dashboard with order statistics

### 🍳 Vendor (Restaurant)
- Create/manage restaurant profile
- Add, update, delete menu items (image upload via ImgBB)
- Accept or reject incoming orders (pending orders only, once)
- **Free plan:** up to 3 active items · **Premium plan:** unlimited items, "Premium" badge, featured homepage placement
- Stripe-powered subscription upgrade

### 🛡️ Admin
- Manage users (search, filter by role, block/unblock)
- Review menu items: approve, reject, change status, delete
- Read-only view of platform transactions
- Dashboard overview with charts

### 🔐 Security
- Better Auth + JWT verification middleware on the Express server
- Role-based middleware (Admin / Vendor / Customer) — returns `401` / `403`
- Ownership checks before any update or delete
- Server-side request validation
- Premium activated **only** after a verified Stripe webhook event
- Blocked users cannot access protected features
- Admin accounts cannot be created via public sign-up

### 🎨 UI / UX
- Fully responsive (mobile, tablet, desktop)
- Pizza-themed palette (warm reds, oranges, cream)
- Framer Motion animations on the homepage
- Toast notifications, loading states, empty states, custom 404 page

---

## 🧗 Challenge Requirements — Implementation Notes

### 1. Advanced Search & Sorting
**Endpoint:** `GET /api/menu-items`

| Query Param | Example | Description |
|---|---|---|
| `search` | `?search=margherita` | Case-insensitive match on item name |
| `category` | `?category=Meat Lovers` | Filter by category |
| `location` | `?location=Dhaka` | Filter by restaurant area/city |
| `sort` | `?sort=price_asc` / `price_desc` / `newest` | Sort by price or date |
| `page`, `limit` | `?page=1&limit=12` | Pagination |

**Flow:** the server builds a MongoDB filter that always includes `status: "approved"`, adds a regex filter for `search`, exact matches for `category` / `location`, then applies `.sort({ price: 1 | -1 })` or `{ createdAt: -1 }`.

```http
GET /api/menu-items?search=pizza&category=Classic%20Pizzas&location=Dhaka&sort=price_asc
```

### 2. JWT / Token Verification
**Middleware flow:**

```
Request
  └─► verifyToken
        ├─ read token from Authorization: Bearer <token> (or secure cookie)
        ├─ missing token            → 401 Unauthorized
        ├─ invalid / expired token  → 401 Unauthorized
        └─ valid → attach { id, role } to req.user
  └─► verifyRole("admin" | "vendor" | "customer")
        ├─ role not allowed         → 403 Forbidden
        └─ allowed → next()
  └─► verifyOwnership (for update/delete)
        ├─ resource.vendorId !== req.user.id → 403 Forbidden
        └─ owner → controller
```

User IDs and roles are **never** trusted from the request body — they always come from the verified token.

---

## 🗂️ Database Design (MongoDB)

| Collection | Main Fields |
|---|---|
| `users` (Better Auth) | name, email, image, role, isBlocked, businessName, subscriptionPlan, subscriptionExpiresAt |
| `menuItems` | vendorId, itemName, category, description, price, location, images, status, createdAt |
| `orders` | itemId, vendorId, customerId, deliveryDate, deliveryAddress, message, status, createdAt |
| `transactions` | vendorId, plan, amount, currency, stripeSessionId, stripeSubscriptionId, status, createdAt |

---

## 🔑 Test Access

| Role | Email | Password |
|---|---|---|
| Admin | `admin@gmail.com` | `A12345678a` |
| Vendor | `vendor@gmail.com` | `A12345678a` |

**Stripe test card:** `4242 4242 4242 4242` · any future expiry · any CVC · any ZIP

---

## ⚙️ Installation & Run Locally

### Prerequisites
- Node.js 18+
- MongoDB (Atlas or local)
- Stripe account (test mode) + Stripe CLI
- Google OAuth credentials
- ImgBB API key

### 1. Clone the repositories
```bash
git clone https://github.com/montasir132/PizzaHub.git
git clone https://github.com/montasir132/PizzaHub-Server.git
```

### 2. Run the server
```bash
cd PizzaHub-Server
npm install
cp .env.example .env      # then fill in the values
npm run dev
```

### 3. Run the client
```bash
cd PizzaHub
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```
Open **http://localhost:3000**

### 4. Test Stripe webhooks locally
```bash
stripe listen --forward-to localhost:5000/api/webhook/stripe
```

---

## 🔐 Environment Variables

> Never commit `.env` files. Only variable **names** are listed below.

### Client (`.env.local`)
```env
NEXT_PUBLIC_API_URL=
NEXT_PUBLIC_APP_URL=
NEXT_PUBLIC_IMGBB_API_KEY=
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=
MONGODB_URI=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```

### Server (`.env`)
```env
PORT=
MONGODB_URI=
JWT_SECRET=
CLIENT_URL=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PREMIUM_PRICE_ID=
```

---

## 📦 NPM Packages Used

**Client:** `next`, `react`, `react-dom`, `typescript`, `tailwindcss`, `shadcn/ui` (`@radix-ui/*`, `class-variance-authority`, `clsx`, `tailwind-merge`), `framer-motion`, `better-auth`, `mongodb`, `lucide-react`, `react-hot-toast` / `sonner`, `recharts`, `react-hook-form`

**Server:** `express`, `cors`, `dotenv`, `mongodb`, `jsonwebtoken`, `stripe`, `better-auth`

> ✏️ Adjust these lists to match your actual `package.json` files.

---

## 🚀 Deployment Notes
- Client and server are deployed separately on **Vercel**
- CORS is restricted to the client origin
- Stripe webhook endpoint is registered in the Stripe dashboard for the live server URL
- Google OAuth redirect URIs include the production domain

---

## 👨‍💻 Author

**Montasir** — [GitHub](https://github.com/montasir132)

<div align="center">

Made with ❤️ and 🍕

</div>