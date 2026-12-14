<div align="center">

# 🍕 PizzaHub: Pizza Ordering & Delivery Platform

**Hot and fresh pizza, delivered to your door.**

A full-stack, role-based platform where customers order pizza, vendors run their menus and orders, and admins keep the platform in check.

[![Live Site](https://img.shields.io/badge/Live%20Site-PizzaHub-E63946?style=for-the-badge&logo=vercel&logoColor=white)](https://pizzahub-cyan.vercel.app)
[![API Server](https://img.shields.io/badge/API%20Server-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://pizza-hub-server-tau.vercel.app)

[![Frontend Repository](https://img.shields.io/badge/Frontend-GitHub-181717?style=for-the-badge&logo=github)](https://github.com/montasir132/PizzaHub)
[![Backend Repository](https://img.shields.io/badge/Backend-GitHub-181717?style=for-the-badge&logo=github)](https://github.com/montasir132/PizzaHub-Server)

![PizzaHub Banner](./docs/screenshots/banner.png)

</div>

---

## 📌 Overview

PizzaHub connects three kinds of users on one platform:

- **Customers** browse the public menu and place orders.
- **Vendors** manage their own pizza listings and the orders they receive.
- **Admins** review listings, manage users and watch platform activity.

The frontend and backend live in separate repositories and are deployed separately on Vercel.

## 🛠️ Tech Stack

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-000000?style=for-the-badge&logo=shadcnui&logoColor=white)
![Motion](https://img.shields.io/badge/Motion-0055FF?style=for-the-badge&logo=framer&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Better Auth](https://img.shields.io/badge/Better_Auth-1F1F1F?style=for-the-badge&logo=auth0&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)
![Google OAuth](https://img.shields.io/badge/Google_OAuth-4285F4?style=for-the-badge&logo=google&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

</div>

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js (App Router), React, TypeScript, Tailwind CSS, HeroUI, shadcn/ui, Motion, lucide-react |
| **Authentication** | Better Auth (MongoDB adapter), Google OAuth, Better Auth JWT plugin |
| **Backend** | Node.js, Express, MongoDB native driver |
| **API security** | JWT verification with `jose` and the Better Auth JWKS endpoint, role checks, ownership checks |
| **Image hosting** | ImgBB (when image upload is enabled) |
| **Deployment** | Vercel (frontend and backend) |

> **Payments:** Stripe is not part of the current backend. The vendor Subscription page shows plan information only. See [Subscription](#-vendor-subscription).

## ✨ Features

### 👤 Customer
- Browse the public menu without signing in.
- Search by name, filter by category and location, sort by price or date, and page through results.
- Open a pizza from the menu to see its details and order it in a modal, without leaving the menu page.
- Order with a delivery date, delivery address and an optional message. Only customer accounts can order.
- View your own orders and cancel an order while it is still `pending`.
- Customer dashboard with order statistics.

### 🍳 Vendor
- Add, edit and delete your own pizza listings. New listings start as `pending` until an admin approves them.
- See incoming orders for your own listings and accept or reject `pending` orders.
- Vendor dashboard with listing and order statistics.
- **Free plan:** up to **3 active (approved) listings**. The backend enforces this limit.
- **Premium plan:** no listing limit.

### 🛡️ Admin
- View users with search, role filter and pagination, and block or unblock accounts.
- Review listings: approve, reject, set `inactive`, reactivate, mark featured, or delete.
- View transactions (read-only) and platform statistics.

### 🔐 Authentication and security
- Email and password sign-in through Better Auth, plus Google OAuth.
- The frontend sends a JWT in the `Authorization: Bearer <token>` header. The Express server verifies it with the Better Auth JWKS endpoint.
- After verification, the server loads the account from MongoDB and uses the stored `role` and `isBlocked` values, not the ones in the token.
- Blocked accounts get `403` on every protected route.
- Role checks return `403`. Missing or invalid tokens return `401`.
- User IDs always come from the verified token. `vendorId`, `customerId` and `role` in a request are never trusted.
- Ownership is checked before updates and deletes. Vendors only touch their own listings and the orders for them. Customers only see and cancel their own orders.
- Profile updates reject `role`, `isBlocked`, `email` and subscription fields.
- Order accept, reject and cancel run as a single database update guarded by `status: "pending"`, so two requests cannot both succeed.

## 🧭 Order Workflow

1. A customer opens the menu, picks a pizza and fills in delivery details in the order modal.
2. The backend checks that the pizza is `approved`, the vendor is not blocked, and the customer is not ordering their own pizza.
3. The order is saved as `pending`. The vendor and the pizza details are taken from the database, not from the request.
4. The vendor accepts or rejects it, or the customer cancels it.
5. The customer sees the updated status in their dashboard.

Order statuses: `pending`, `accepted`, `rejected`, `cancelled`.
Listing statuses: `pending`, `approved`, `rejected`, `inactive`.

Rules enforced by the backend:
- Only `approved` listings from non-blocked vendors can be ordered.
- A customer cannot have two active (`pending` or `accepted`) orders for the same pizza on the same delivery date.
- Only `pending` orders can be accepted, rejected or cancelled.
- The delivery date cannot be in the past.

## 🔎 Menu Search, Filter and Sort

`GET /getPizzaCollection` only returns `approved` listings.

| Query parameter | Example | Behavior |
|---|---|---|
| `search` | `?search=margherita` | Case-insensitive match on the pizza name |
| `category` | `?category=Classic` | Case-insensitive "contains" match |
| `location` | `?location=Dhaka` | Case-insensitive "contains" match |
| `sort` | `?sort=price_asc` | `newest` (default), `oldest`, `price_asc`, `price_desc`, `name` |
| `page`, `limit` | `?page=1&limit=12` | Pagination. Default limit 10, maximum 100 |

Response shape:

```json
{
  "message": "Pizzas fetched successfully",
  "data": [],
  "total": 0,
  "page": 1,
  "limit": 12,
  "totalPages": 1
}
```

User input is escaped before it is used in a regular expression, and query values must be plain strings.

## 🌐 API Reference

Protected routes need `Authorization: Bearer <token>`.

### Public

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` , `/api/health` | Welcome and health check |
| GET | `/getPizzaCollection` | Public menu (approved only) |
| GET | `/featuredPizzaCollection` | Featured pizzas |
| GET | `/getPizzaDetailsCollection/:id` | One approved pizza |

### Customer

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/createOrder` | Place an order (customer role only) |
| GET | `/getMyOrders` | Own orders, optional `?status=` |
| PATCH | `/cancelOrder/:id` | Cancel an own `pending` order |
| GET | `/customerDashboardStats` | Order statistics |

### Vendor

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/addPizzaCollection` | Create a listing (starts `pending`) |
| GET | `/getMyPizzaCollection` | Own listings, `?status=`, `?search=`, pagination |
| PATCH | `/updatePizzaCollection/:id` | Edit own listing (name, category, description, location, price, images) |
| DELETE | `/deletePizzaCollection/:id` | Delete own listing |
| GET | `/getVendorOrders` | Orders for own listings |
| PATCH | `/updateOrderStatus/:id` | Accept or reject a `pending` order |
| GET | `/vendorDashboardStats` | Listing and order statistics |
| GET | `/getSubscription` | Plan information |

### Any signed-in user

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/getOrderDetails/:id` | Order details (its customer, its vendor, or an admin) |
| GET | `/getProfile` | Own profile |
| PATCH | `/updateProfile` | Update name, image, phone, address |

### Admin

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/getAdminPizzaCollection` | All listings, `?status=`, `?search=`, pagination |
| PATCH | `/reviewPizzaCollection/:id` | Approve or reject a listing |
| PATCH | `/updatePizzaStatusCollection/:id` | Set `approved` or `inactive`, and the featured flag |
| DELETE | `/adminDeletePizzaCollection/:id` | Delete any listing |
| GET | `/getUsers` | Users with search, role filter, pagination |
| PATCH | `/blockUser/:id` | Block or unblock a user |
| GET | `/adminDashboardStats` | Platform statistics |
| GET | `/getTransactions` | Transactions (read-only). Vendors only see their own |

## 🔐 Request Authentication Flow

```text
Incoming request
      |
      v
Read  Authorization: Bearer <token>
      |
      +-- missing / invalid / expired token --> 401
      |
      v
Verify signature with the Better Auth JWKS
      |
      v
Load the account from MongoDB
      |
      +-- account missing ---------------------> 401
      +-- account blocked ---------------------> 403
      |
      v
Check the required role
      |
      +-- role not allowed --------------------> 403
      |
      v
Check ownership (updates, deletes, order actions)
      |
      +-- not the owner -----------------------> 403
      |
      v
Validate the request and run the operation
```

## 🗄️ Database

Database name: `PizzaHub`. Collection names are used as they are in the code.

| Collection | Purpose | Main fields |
|---|---|---|
| `user` | Better Auth users and profile data | `name`, `email`, `image`, `role`, `isBlocked`, `phone`, `address`, `subscriptionPlan`, `subscriptionExpiresAt` |
| `addPizzaCollection` | Pizza listings | `vendorId`, `itemName`, `category`, `description`, `price`, `location`, `images`, `featured`, `status`, `reviewNote`, `reviewedAt`, `createdAt`, `updatedAt` |
| `orders` | Customer orders | `customerId`, `customerName`, `menuItemId`, `vendorId`, `itemName`, `price`, `quantity`, `deliveryDate`, `deliveryAddress`, `phone`, `note`, `status`, `createdAt`, `updatedAt`, `cancelledAt` |
| `transactions` | Payment records (read-only for now) | `vendorId`, amount, currency, status, `createdAt` |

The server creates indexes on `status`, `vendorId`, `customerId` and `createdAt` at startup.

## 💳 Vendor Subscription

- `GET /getSubscription` returns the vendor's plan (`free` or `premium`), the expiry date and the listing limit.
- Premium is read from `subscriptionPlan` and `subscriptionExpiresAt` on the user document. An expired Premium date counts as Free.
- The 3-listing limit for Free vendors is enforced when a listing is added.
- **Stripe checkout, webhooks and payment verification are not implemented yet.** The Subscription page is information only, and the payment action is shown as "Coming soon". Premium access must only ever be granted after a verified server-side payment event, never because a browser reached a success page.

## ⚙️ Getting Started

### Prerequisites
- Node.js 18 or newer
- npm
- MongoDB Atlas or a local MongoDB
- Google OAuth credentials
- ImgBB API key, if image upload is enabled

### 1. Clone

```bash
git clone https://github.com/montasir132/PizzaHub.git
git clone https://github.com/montasir132/PizzaHub-Server.git
```

### 2. Backend

```bash
cd PizzaHub-Server
npm install
```

Create `.env`:

```env
PORT=8000
MONGODB_URI=
CLIENT_URL=http://localhost:3000
```

```bash
npm run dev
```

If there is no `dev` script, use the start script from `package.json`.

### 3. Frontend

```bash
cd PizzaHub
npm install
```

Create `.env.local` (see [Environment Variables](#-environment-variables)), then:

```bash
npm run dev
```

Open <http://localhost:3000>.

## 🔑 Environment Variables

Never commit `.env` or `.env.local`. Never put a secret in a `NEXT_PUBLIC_` variable, because those are visible in the browser.

### Backend

| Variable | Purpose |
|---|---|
| `PORT` | Local server port (default 8000) |
| `MONGODB_URI` | MongoDB connection string |
| `CLIENT_URL` | Frontend origin(s) allowed by CORS. Separate several with commas. The **first** one must be the Next.js app that runs Better Auth, because the server reads `/api/auth/jwks` from it |

### Frontend: Better Auth

| Variable | Purpose |
|---|---|
| `BETTER_AUTH_URL` | Base URL of the app |
| `BETTER_AUTH_SECRET` | Better Auth secret |
| `MONGODB_URI` | Connection string for the Better Auth adapter |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth |
| `NEXT_PUBLIC_IMGBB_API_KEY` | ImgBB key, if the browser uploads images directly |

### Frontend: API

`NEXT_PUBLIC_API_BASE_URL` is the backend URL. Each endpoint variable holds a path (or a full URL). For routes with an `:id`, the id is added to the end automatically.

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000

# Menu
NEXT_PUBLIC_GET_PIZZAS_API_URL=/getPizzaCollection
NEXT_PUBLIC_GET_PIZZA_DETAILS_API_URL=/getPizzaDetailsCollection
NEXT_PUBLIC_FEATURED_PIZZAS_API_URL=/featuredPizzaCollection
NEXT_PUBLIC_ADD_PIZZA_API_URL=/addPizzaCollection
NEXT_PUBLIC_UPDATE_PIZZA_API_URL=/updatePizzaCollection
NEXT_PUBLIC_DELETE_PIZZA_API_URL=/deletePizzaCollection
NEXT_PUBLIC_GET_MY_PIZZAS_API_URL=/getMyPizzaCollection
NEXT_PUBLIC_GET_ADMIN_PIZZAS_API_URL=/getAdminPizzaCollection
NEXT_PUBLIC_REVIEW_PIZZA_API_URL=/reviewPizzaCollection
NEXT_PUBLIC_UPDATE_PIZZA_STATUS_API_URL=/updatePizzaStatusCollection
NEXT_PUBLIC_ADMIN_DELETE_PIZZA_API_URL=/adminDeletePizzaCollection

# Orders
NEXT_PUBLIC_CREATE_ORDER_API_URL=/createOrder
NEXT_PUBLIC_GET_MY_ORDERS_API_URL=/getMyOrders
NEXT_PUBLIC_GET_ORDER_DETAILS_API_URL=/getOrderDetails
NEXT_PUBLIC_GET_VENDOR_ORDERS_API_URL=/getVendorOrders
NEXT_PUBLIC_UPDATE_ORDER_STATUS_API_URL=/updateOrderStatus
NEXT_PUBLIC_CANCEL_ORDER_API_URL=/cancelOrder

# Users
NEXT_PUBLIC_GET_USERS_API_URL=/getUsers
NEXT_PUBLIC_GET_PROFILE_API_URL=/getProfile
NEXT_PUBLIC_UPDATE_PROFILE_API_URL=/updateProfile
NEXT_PUBLIC_BLOCK_USER_API_URL=/blockUser

# Dashboards and other
NEXT_PUBLIC_CUSTOMER_DASHBOARD_STATS_API_URL=/customerDashboardStats
NEXT_PUBLIC_VENDOR_DASHBOARD_STATS_API_URL=/vendorDashboardStats
NEXT_PUBLIC_ADMIN_DASHBOARD_STATS_API_URL=/adminDashboardStats
NEXT_PUBLIC_GET_SUBSCRIPTION_API_URL=/getSubscription
NEXT_PUBLIC_GET_TRANSACTIONS_API_URL=/getTransactions
```

`NEXT_PUBLIC_` values are baked in when the frontend is built, so redeploy after changing them.

## 🚀 Deployment

| Service | URL |
|---|---|
| Frontend | https://pizzahub-cyan.vercel.app |
| Backend | https://pizza-hub-server-tau.vercel.app |

Checklist:

- Backend `CLIENT_URL` is the exact frontend origin: `https://pizzahub-cyan.vercel.app` (no trailing slash, `https://` included).
- Frontend `NEXT_PUBLIC_API_BASE_URL` is the deployed backend URL, not localhost.
- Frontend `BETTER_AUTH_URL` is the production frontend URL.
- The Google OAuth callback is registered exactly as `https://pizzahub-cyan.vercel.app/api/auth/callback/google`.
- MongoDB Atlas Network Access allows the Vercel servers (usually `0.0.0.0/0`).
- Redeploy each project after changing its environment variables.
- The backend exports the Express app (`export default app`) and skips `listen()` on Vercel. It needs a `vercel.json` like this:

```json
{
  "version": 2,
  "builds": [{ "src": "index.js", "use": "@vercel/node" }],
  "routes": [{ "src": "/(.*)", "dest": "index.js" }]
}
```

If the browser reports a CORS error, test the preflight directly. A missing `access-control-allow-origin` header with a `5xx` or `404` status means the server did not start, not that CORS is misconfigured. Check the Vercel Runtime Logs.

```bash
curl -i -X OPTIONS https://pizza-hub-server-tau.vercel.app/getPizzaCollection \
  -H "Origin: https://pizzahub-cyan.vercel.app" \
  -H "Access-Control-Request-Method: GET" \
  -H "Access-Control-Request-Headers: authorization"
```

## 🧪 Verification Checklist

- [ ] The public menu shows only approved listings, and search, filters, sorting and pagination work.
- [ ] Email sign-up and sign-in work. Google sign-in works on the production domain.
- [ ] Public sign-up **cannot** create an admin account.
- [ ] A customer can order, see their own orders and cancel only `pending` ones.
- [ ] A vendor or admin cannot place a customer order.
- [ ] A vendor only manages their own listings and only sees orders for them.
- [ ] Admin-only routes return `403` for other roles and `401` without a token.
- [ ] A blocked user gets `403` on protected routes.
- [ ] A Free vendor cannot have more than 3 approved listings.
- [ ] New listings start as `pending` and stay hidden from the public menu until approved.
- [ ] Vercel Runtime Logs show no MongoDB connection or authentication errors.

## 🧰 Scripts

Check each repository's `package.json`, since scripts can differ.

```bash
npm install
npm run dev
npm run build
npm run start
```

## 👨‍💻 Author

**Montasir Alam**

- GitHub: [@montasir132](https://github.com/montasir132)
- LinkedIn: [dev-montasiralam](https://www.linkedin.com/in/dev-montasiralam/)

<div align="center">

Made with ❤️ and 🍕

</div>