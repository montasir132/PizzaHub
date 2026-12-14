/**
 * ALL backend assumptions for the dashboard pages live in this file.
 *
 * Conventions from pizzahub-server/index.js (verified against the source):
 * - Success: `{ message, data, total?, page?, limit?, totalPages? }` (no `success` flag).
 * - Errors: `{ message }` — except the verifyAdmin middleware which uses `{ msg }`.
 * - Identity is passed by the client: `?customerId=` / `?vendorId=` / `?id=`
 *   (the backend has no ownership checks yet — authorization lands later).
 * - Every request in this file sends `Authorization: Bearer <jwt>` via
 *   authedRequest (client-side getTokenFromServer is used only by the profile
 *   page's server-side prefetch). The 7 verifyAdmin routes (getUsers,
 *   adminDashboardStats, getAdminPizzaCollection, reviewPizza,
 *   updatePizzaStatus, adminDeletePizza, blockUser) enforce it; the rest
 *   accept it today and will need it when backend authorization lands.
 * - Pizza status: pending | approved | rejected | inactive.
 *   Order status: pending | accepted | rejected | cancelled.
 */

import { authedRequest, obj, request, resolve, str } from "./menu-api";

/* ------------------------------- env URLs -------------------------------- */

const CUSTOMER_STATS = process.env.NEXT_PUBLIC_CUSTOMER_DASHBOARD_STATS_API_URL ?? "";
const VENDOR_STATS = process.env.NEXT_PUBLIC_VENDOR_DASHBOARD_STATS_API_URL ?? "";
const ADMIN_STATS = process.env.NEXT_PUBLIC_ADMIN_DASHBOARD_STATS_API_URL ?? "";

const GET_MY_ORDERS = process.env.NEXT_PUBLIC_GET_MY_ORDERS_API_URL ?? "";
const GET_ORDER_DETAILS = process.env.NEXT_PUBLIC_GET_ORDER_DETAILS_API_URL ?? "";
const CANCEL_ORDER = process.env.NEXT_PUBLIC_CANCEL_ORDER_API_URL ?? "";
const GET_VENDOR_ORDERS = process.env.NEXT_PUBLIC_GET_VENDOR_ORDERS_API_URL ?? "";
const UPDATE_ORDER_STATUS = process.env.NEXT_PUBLIC_UPDATE_ORDER_STATUS_API_URL ?? "";

const ADD_PIZZA = process.env.NEXT_PUBLIC_ADD_PIZZA_API_URL ?? "";
const GET_MY_PIZZAS = process.env.NEXT_PUBLIC_GET_MY_PIZZAS_API_URL ?? "";
const GET_ADMIN_PIZZAS = process.env.NEXT_PUBLIC_GET_ADMIN_PIZZAS_API_URL ?? "";
const UPDATE_PIZZA = process.env.NEXT_PUBLIC_UPDATE_PIZZA_API_URL ?? "";
const DELETE_PIZZA = process.env.NEXT_PUBLIC_DELETE_PIZZA_API_URL ?? "";
const REVIEW_PIZZA = process.env.NEXT_PUBLIC_REVIEW_PIZZA_API_URL ?? "";
const UPDATE_PIZZA_STATUS = process.env.NEXT_PUBLIC_UPDATE_PIZZA_STATUS_API_URL ?? "";
const ADMIN_DELETE_PIZZA = process.env.NEXT_PUBLIC_ADMIN_DELETE_PIZZA_API_URL ?? "";

const GET_PROFILE = process.env.NEXT_PUBLIC_GET_PROFILE_API_URL ?? "";
const UPDATE_PROFILE = process.env.NEXT_PUBLIC_UPDATE_PROFILE_API_URL ?? "";
const GET_USERS = process.env.NEXT_PUBLIC_GET_USERS_API_URL ?? "";
const BLOCK_USER = process.env.NEXT_PUBLIC_BLOCK_USER_API_URL ?? "";

const GET_SUBSCRIPTION = process.env.NEXT_PUBLIC_GET_SUBSCRIPTION_API_URL ?? "";
const GET_TRANSACTIONS = process.env.NEXT_PUBLIC_GET_TRANSACTIONS_API_URL ?? "";
// Admin approval workflow (subscription payments). Path fallbacks keep the
// endpoints working without extra env keys — resolve() prefixes BASE.
const GET_SUBSCRIPTION_PAYMENTS =
  process.env.NEXT_PUBLIC_GET_SUBSCRIPTION_PAYMENTS_API_URL ?? "getSubscriptionPayments";
const APPROVE_SUBSCRIPTION_PAYMENT =
  process.env.NEXT_PUBLIC_APPROVE_SUBSCRIPTION_PAYMENT_API_URL ?? "approveSubscriptionPayment";
const REJECT_SUBSCRIPTION_PAYMENT =
  process.env.NEXT_PUBLIC_REJECT_SUBSCRIPTION_PAYMENT_API_URL ?? "rejectSubscriptionPayment";
const REFUND_SUBSCRIPTION_PAYMENT =
  process.env.NEXT_PUBLIC_REFUND_SUBSCRIPTION_PAYMENT_API_URL ?? "refundSubscriptionPayment";
const VERIFY_CHECKOUT = process.env.NEXT_PUBLIC_VERIFY_CHECKOUT_API_URL ?? "verifyCheckout";

/* -------------------------------- types ---------------------------------- */

export type OrderStatus = "pending" | "accepted" | "rejected" | "cancelled";
export type PizzaStatus = "pending" | "approved" | "rejected" | "inactive";

export interface DashboardOrder {
  id: string;
  customerId: string;
  customerName: string;
  menuItemId: string;
  vendorId: string;
  itemName: string;
  /** Unit price copied from the pizza at order time. */
  price: number;
  quantity: number;
  deliveryDate: string | null;
  deliveryAddress: string;
  phone: string;
  note: string | null;
  status: OrderStatus;
  createdAt: string | null;
}

export interface DashboardPizza {
  id: string;
  vendorId: string;
  itemName: string;
  category: string;
  description: string;
  price: number;
  location: string;
  images: string[];
  featured: boolean;
  status: PizzaStatus;
  createdAt: string | null;
  updatedAt: string | null;
  reviewNote?: string | null;
}

export interface DashboardProfile {
  id: string;
  name: string;
  email: string;
  image: string | null;
  phone: string | null;
  address: string | null;
  role: string;
  isBlocked?: boolean;
  createdAt?: string | null;
}

export interface CustomerStats {
  totalOrders: number;
  pendingOrders: number;
  acceptedOrders: number;
  rejectedOrders: number;
}

export interface VendorStats {
  totalPizzas: number;
  activePizzas: number;
  pendingOrders: number;
  acceptedOrders: number;
  subscriptionPlan: "free" | "premium";
}

export interface AdminStats {
  totalUsers: number;
  totalVendors: number;
  totalCustomers: number;
  totalPizzas: number;
  pendingPizzas: number;
  totalTransactions: number;
}

/**
 * Subscription lifecycle as displayed in the vendor dashboard. The backend
 * may return `status` directly; until it does, `fetchSubscription` derives a
 * safe value from plan + expiry (free → inactive, premium → active unless
 * expired) — "cancelled"/"past_due" only ever come from the server.
 */
export type SubscriptionStatus = "active" | "inactive" | "cancelled" | "past_due";
export type ApprovalStatus = "pending" | "approved" | "rejected";

export interface SubscriptionInfo {
  vendorId: string;
  vendorName: string;
  plan: "free" | "premium";
  isPremium: boolean;
  status: SubscriptionStatus;
  /** When the current subscription started — null until the backend provides it. */
  startedAt: string | null;
  expiresAt: string | null;
  maxActiveMenuItems: number | null;
  /** Latest payment record's approval decision (null before any payment). */
  approvalStatus: ApprovalStatus | null;
  /** Stripe payment state of that record: paid | unpaid | no_payment_required. */
  paymentStatus: string | null;
  refundStatus: string | null;
  /** Stripe amount in minor units (cents) + ISO currency, null before payment. */
  paymentAmount: number | null;
  paymentCurrency: string | null;
  paymentAt: string | null;
}

/** One row of the admin "Payment Approvals" list (GET /getSubscriptionPayments). */
export interface SubscriptionPaymentRow {
  id: string;
  vendorId: string | null;
  vendorName: string | null;
  vendorEmail: string | null;
  amountTotal: number | null;
  currency: string | null;
  paymentStatus: string | null;
  approvalStatus: ApprovalStatus;
  subscriptionPlan: string;
  stripeSessionId: string | null;
  stripeSubscriptionId: string | null;
  createdAt: string | null;
  approvedAt: string | null;
  rejectedAt: string | null;
  refundStatus: string | null;
  refundId: string | null;
  refundAmount: number | null;
  refundedAt: string | null;
  subscriptionCancelStatus: string | null;
  rejectReason: string | null;
}

export interface TransactionRow {
  id: string;
  vendorId: string;
  vendor: { id: string; name?: string; email?: string };
  createdAt: string | null;
  /** Only displayed when the server actually returns them (no invented data). */
  amount?: number;
  paymentStatus?: string;
  kind?: string;
}

export interface UserRow {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  isBlocked: boolean;
  createdAt: string | null;
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/* ------------------------------ normalization ----------------------------- */

const num = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const bool = (v: unknown): boolean => v === true;
const strOrNull = (v: unknown): string | null => {
  const s = str(v);
  return s || null;
};

function normalizeOrder(raw: unknown): DashboardOrder {
  const r = obj(raw);
  return {
    id: str(r._id ?? r.id),
    customerId: str(r.customerId),
    customerName: str(r.customerName),
    menuItemId: str(r.menuItemId),
    vendorId: str(r.vendorId),
    itemName: str(r.itemName),
    price: num(r.price),
    quantity: Math.max(1, Math.floor(num(r.quantity)) || 1),
    deliveryDate: strOrNull(r.deliveryDate),
    deliveryAddress: str(r.deliveryAddress),
    phone: str(r.phone),
    note: strOrNull(r.note),
    status: str(r.status).toLowerCase() as OrderStatus,
    createdAt: strOrNull(r.createdAt),
  };
}

function normalizePizza(raw: unknown): DashboardPizza {
  const r = obj(raw);
  const images = Array.isArray(r.images) ? r.images.filter((i): i is string => typeof i === "string") : [];
  return {
    id: str(r._id ?? r.id),
    vendorId: str(r.vendorId),
    itemName: str(r.itemName),
    category: str(r.category),
    description: str(r.description),
    price: num(r.price),
    location: str(r.location),
    images,
    featured: bool(r.featured),
    status: str(r.status).toLowerCase() as PizzaStatus,
    createdAt: strOrNull(r.createdAt),
    updatedAt: strOrNull(r.updatedAt),
    reviewNote: strOrNull(r.reviewNote),
  };
}

function normalizeProfile(raw: unknown): DashboardProfile {
  const r = obj(raw);
  return {
    id: str(r.id ?? r._id),
    name: str(r.name),
    email: str(r.email),
    image: strOrNull(r.image),
    phone: strOrNull(r.phone),
    address: strOrNull(r.address),
    role: str(r.role),
    isBlocked: bool(r.isBlocked),
    createdAt: strOrNull(r.createdAt),
  };
}

function normalizeUser(raw: unknown): UserRow {
  const p = normalizeProfile(raw);
  return {
    ...p,
    role: p.role.trim(),
    isBlocked: p.isBlocked ?? false,
    createdAt: p.createdAt ?? null,
  };
}

function normalizeTransaction(raw: unknown): TransactionRow {
  const r = obj(raw);
  const vendor = obj(r.vendor);
  return {
    id: str(r._id ?? r.id),
    vendorId: str(r.vendorId),
    vendor: { id: str(vendor.id ?? r.vendorId), name: strOrNull(vendor.name) ?? undefined, email: strOrNull(vendor.email) ?? undefined },
    createdAt: strOrNull(r.createdAt),
    amount: typeof r.amount === "number" ? r.amount : undefined,
    paymentStatus: strOrNull(r.paymentStatus ?? r.status) ?? undefined,
    kind: strOrNull(r.kind ?? r.type ?? r.description) ?? undefined,
  };
}

function normalizePage<T>(json: unknown, map: (raw: unknown) => T): PageResult<T> {
  const j = obj(json);
  const list = Array.isArray(j.data) ? j.data : [];
  return {
    items: list.map(map),
    total: num(j.total) || list.length,
    page: num(j.page) || 1,
    limit: num(j.limit) || list.length || 10,
    totalPages: num(j.totalPages) || 1,
  };
}

/* -------------------------------- helpers -------------------------------- */

/** Build a query string, skipping empty values. */
function qs(params: Record<string, string | number | null | undefined>): string {
  const p = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === "") continue;
    p.set(key, String(value));
  }
  const s = p.toString();
  return s ? `?${s}` : "";
}

const withId = (tpl: string, id: string) =>
  /:id|\{id\}/.test(tpl) ? tpl.replace(/:id|\{id\}/g, encodeURIComponent(id)) : `${tpl.replace(/\/$/, "")}/${encodeURIComponent(id)}`;

function jsonInit(method: string, body: unknown): RequestInit {
  return { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}

/* ------------------------------- dashboard ------------------------------- */

export async function fetchCustomerStats(customerId: string): Promise<CustomerStats> {
  const j = obj(await authedRequest(`${resolve(CUSTOMER_STATS)}${qs({ customerId })}`));
  const d = obj(j.data);
  return {
    totalOrders: num(d.totalOrders),
    pendingOrders: num(d.pendingOrders),
    acceptedOrders: num(d.acceptedOrders),
    rejectedOrders: num(d.rejectedOrders),
  };
}

export async function fetchVendorStats(vendorId: string): Promise<VendorStats> {
  const j = obj(await authedRequest(`${resolve(VENDOR_STATS)}${qs({ vendorId })}`));
  const d = obj(j.data);
  return {
    totalPizzas: num(d.totalPizzas),
    activePizzas: num(d.activePizzas),
    pendingOrders: num(d.pendingOrders),
    acceptedOrders: num(d.acceptedOrders),
    subscriptionPlan: str(d.subscriptionPlan).toLowerCase() === "premium" ? "premium" : "free",
  };
}

export async function fetchAdminStats(): Promise<AdminStats> {
  const j = obj(await authedRequest(resolve(ADMIN_STATS)));
  const d = obj(j.data);
  return {
    totalUsers: num(d.totalUsers),
    totalVendors: num(d.totalVendors),
    totalCustomers: num(d.totalCustomers),
    totalPizzas: num(d.totalPizzas),
    pendingPizzas: num(d.pendingPizzas),
    totalTransactions: num(d.totalTransactions),
  };
}

/* --------------------------------- orders -------------------------------- */

export async function fetchMyOrders(customerId: string, status?: OrderStatus | ""): Promise<DashboardOrder[]> {
  const j = obj(await authedRequest(`${resolve(GET_MY_ORDERS)}${qs({ customerId, status })}`));
  return Array.isArray(j.data) ? j.data.map(normalizeOrder) : [];
}

export async function fetchOrderDetails(id: string): Promise<DashboardOrder> {
  const j = obj(await authedRequest(resolve(withId(GET_ORDER_DETAILS, id))));
  return normalizeOrder(j.data);
}

export async function cancelOrder(id: string): Promise<void> {
  await authedRequest(resolve(withId(CANCEL_ORDER, id)), { method: "PATCH" });
}

export async function fetchVendorOrders(vendorId: string, status?: OrderStatus | ""): Promise<DashboardOrder[]> {
  const j = obj(await authedRequest(`${resolve(GET_VENDOR_ORDERS)}${qs({ vendorId, status })}`));
  return Array.isArray(j.data) ? j.data.map(normalizeOrder) : [];
}

export async function updateOrderStatus(id: string, status: "accepted" | "rejected"): Promise<void> {
  await authedRequest(resolve(withId(UPDATE_ORDER_STATUS, id)), jsonInit("PATCH", { status }));
}

/* -------------------------- menu (vendor / admin) ------------------------ */

export interface PizzaQuery {
  status?: PizzaStatus | "";
  search?: string;
  page?: number;
  limit?: number;
}

export async function fetchMyPizzas(vendorId: string, query: PizzaQuery = {}): Promise<PageResult<DashboardPizza>> {
  const j = await authedRequest(`${resolve(GET_MY_PIZZAS)}${qs({ vendorId, ...query })}`);
  return normalizePage(j, normalizePizza);
}

export async function fetchAdminPizzas(query: PizzaQuery = {}): Promise<PageResult<DashboardPizza>> {
  const j = await authedRequest(`${resolve(GET_ADMIN_PIZZAS)}${qs({ ...query })}`);
  return normalizePage(j, normalizePizza);
}

export interface AddPizzaInput {
  vendorId: string;
  itemName: string;
  category: string;
  description: string;
  price: number;
  location: string;
  images: string[];
  featured?: boolean;
}

/** New pizzas are always created with `status: "pending"` (server-enforced). */
export async function addPizza(input: AddPizzaInput): Promise<DashboardPizza> {
  const j = obj(await authedRequest(resolve(ADD_PIZZA), jsonInit("POST", input)));
  return normalizePizza(j.data);
}

export async function updatePizza(id: string, patch: Partial<Omit<AddPizzaInput, "vendorId">>): Promise<void> {
  await authedRequest(resolve(withId(UPDATE_PIZZA, id)), jsonInit("PATCH", patch));
}

export async function deletePizza(id: string): Promise<void> {
  await authedRequest(resolve(withId(DELETE_PIZZA, id)), { method: "DELETE" });
}

/** Admin approval workflow step 1: approve/reject a submitted pizza. */
export async function reviewPizza(id: string, status: "approved" | "rejected", note?: string): Promise<void> {
  await authedRequest(resolve(withId(REVIEW_PIZZA, id)), jsonInit("PATCH", { status, ...(note ? { note } : {}) }));
}

/** Admin workflow step 2: deactivate an approved pizza or reactivate an inactive one. */
export async function updatePizzaStatus(id: string, status: "approved" | "inactive", featured?: boolean): Promise<void> {
  await authedRequest(resolve(withId(UPDATE_PIZZA_STATUS, id)), jsonInit("PATCH", { status, ...(typeof featured === "boolean" ? { featured } : {}) }));
}

export async function adminDeletePizza(id: string): Promise<void> {
  await authedRequest(resolve(withId(ADMIN_DELETE_PIZZA, id)), { method: "DELETE" });
}

/* -------------------------------- profile -------------------------------- */

/**
 * `opts.token` is for Server Components: they pass a JWT from
 * getTokenFromServer. Client callers omit it and receive the client-side
 * token automatically via authedRequest.
 */
export async function fetchProfile(id: string, opts: { token?: string } = {}): Promise<DashboardProfile> {
  const url = `${resolve(GET_PROFILE)}${qs({ id })}`;
  const j = obj(
    opts.token
      ? await request(url, { headers: { Authorization: `Bearer ${opts.token}` } })
      : await authedRequest(url)
  );
  return normalizeProfile(j.data);
}

export interface UpdateProfileInput {
  id: string;
  name?: string;
  image?: string;
  phone?: string;
  address?: string;
}

/** The server rejects role/email/isBlocked/subscription fields with 403. */
export async function updateProfile(input: UpdateProfileInput): Promise<void> {
  await authedRequest(resolve(UPDATE_PROFILE), jsonInit("PATCH", input));
}

/* --------------------------------- users --------------------------------- */

export interface UsersQuery {
  search?: string;
  role?: string;
  page?: number;
  limit?: number;
}

export async function fetchUsers(query: UsersQuery = {}): Promise<PageResult<UserRow>> {
  const j = await authedRequest(`${resolve(GET_USERS)}${qs({ ...query })}`);
  return normalizePage(j, normalizeUser);
}

export async function blockUser(id: string, isBlocked: boolean): Promise<void> {
  await authedRequest(resolve(withId(BLOCK_USER, id)), jsonInit("PATCH", { isBlocked }));
}

/* --------------------------- subscription / billing ---------------------- */

export async function fetchSubscription(vendorId: string): Promise<SubscriptionInfo> {
  const j = obj(await authedRequest(`${resolve(GET_SUBSCRIPTION)}${qs({ vendorId })}`));
  const d = obj(j.data);
  const plan = str(d.plan).toLowerCase() === "premium" ? "premium" : "free";
  const expiresAt = strOrNull(d.expiresAt);
  // Server-provided status wins; otherwise derive one that can never claim
  // "active" for a free or expired plan.
  const rawStatus = str(d.status).trim().toLowerCase().replace(/[\s-]+/g, "_");
  const knownStatuses: SubscriptionStatus[] = ["active", "inactive", "cancelled", "past_due"];
  const notExpired = !expiresAt || new Date(expiresAt).getTime() > Date.now();
  const status: SubscriptionStatus = knownStatuses.includes(rawStatus as SubscriptionStatus)
    ? (rawStatus as SubscriptionStatus)
    : plan === "premium"
      ? notExpired
        ? "active"
        : "inactive"
      : "inactive";
  const approvalStatusRaw = str(d.approvalStatus).toLowerCase();
  const approvalStatus: ApprovalStatus | null =
    approvalStatusRaw === "pending" || approvalStatusRaw === "approved" || approvalStatusRaw === "rejected"
      ? approvalStatusRaw
      : null;
  return {
    vendorId: str(d.vendorId ?? vendorId),
    vendorName: str(d.vendorName),
    plan,
    isPremium: bool(d.isPremium) || plan === "premium",
    status,
    startedAt: strOrNull(d.startedAt ?? d.startDate),
    expiresAt,
    maxActiveMenuItems: d.maxActiveMenuItems === null || d.maxActiveMenuItems === undefined ? null : num(d.maxActiveMenuItems),
    approvalStatus,
    paymentStatus: strOrNull(d.paymentStatus),
    refundStatus: strOrNull(d.refundStatus),
    paymentAmount: d.paymentAmount === null || d.paymentAmount === undefined ? null : num(d.paymentAmount),
    paymentCurrency: strOrNull(d.paymentCurrency),
    paymentAt: strOrNull(d.paymentAt),
  };
}

export async function fetchTransactions(): Promise<TransactionRow[]> {
  const j = obj(await authedRequest(resolve(GET_TRANSACTIONS)));
  return Array.isArray(j.data) ? j.data.map(normalizeTransaction) : [];
}

/* --------------------- admin subscription payments ----------------------- */

function normalizeSubscriptionPayment(raw: unknown): SubscriptionPaymentRow {
  const r = obj(raw);
  const approvalRaw = str(r.approvalStatus).toLowerCase();
  return {
    id: str(r._id ?? r.id),
    vendorId: strOrNull(r.vendorId),
    vendorName: strOrNull(r.vendorName),
    vendorEmail: strOrNull(r.vendorEmail ?? r.customerEmail),
    amountTotal: r.amountTotal === null || r.amountTotal === undefined ? null : num(r.amountTotal),
    currency: strOrNull(r.currency),
    paymentStatus: strOrNull(r.paymentStatus),
    approvalStatus:
      approvalRaw === "approved" || approvalRaw === "rejected" ? approvalRaw : "pending",
    subscriptionPlan: str(r.subscriptionPlan) || "premium",
    stripeSessionId: strOrNull(r.stripeSessionId),
    stripeSubscriptionId: strOrNull(r.stripeSubscriptionId),
    createdAt: strOrNull(r.createdAt),
    approvedAt: strOrNull(r.approvedAt),
    rejectedAt: strOrNull(r.rejectedAt),
    refundStatus: strOrNull(r.refundStatus),
    refundId: strOrNull(r.refundId),
    refundAmount: r.refundAmount === null || r.refundAmount === undefined ? null : num(r.refundAmount),
    refundedAt: strOrNull(r.refundedAt),
    subscriptionCancelStatus: strOrNull(r.subscriptionCancelStatus),
    rejectReason: strOrNull(r.rejectReason),
  };
}

/** Admin list of subscription payment records (real data only — never invented). */
export async function fetchSubscriptionPayments(
  approvalStatus?: ApprovalStatus | ""
): Promise<SubscriptionPaymentRow[]> {
  const j = obj(
    await authedRequest(`${resolve(GET_SUBSCRIPTION_PAYMENTS)}${qs({ approvalStatus: approvalStatus ?? "" })}`)
  );
  return Array.isArray(j.data) ? j.data.map(normalizeSubscriptionPayment) : [];
}

/** Admin approves a pending payment → the backend activates premium. */
export async function approveSubscriptionPayment(transactionId: string): Promise<void> {
  await authedRequest(
    resolve(APPROVE_SUBSCRIPTION_PAYMENT),
    jsonInit("POST", { transactionId })
  );
}

/**
 * Admin rejects a pending payment → the backend cancels the Stripe
 * subscription and revokes premium immediately.
 */
export async function rejectSubscriptionPayment(transactionId: string, reason?: string): Promise<void> {
  await authedRequest(
    resolve(REJECT_SUBSCRIPTION_PAYMENT),
    jsonInit("POST", { transactionId, ...(reason ? { reason } : {}) })
  );
}

/** Admin issues a full Stripe refund (separate from the approval decision). */
export async function refundSubscriptionPayment(transactionId: string): Promise<void> {
  await authedRequest(
    resolve(REFUND_SUBSCRIPTION_PAYMENT),
    jsonInit("POST", { transactionId })
  );
}

/**
 * Asks the backend to verify a completed Checkout session and record the
 * payment as pending admin approval. Idempotent server-side — safe to call
 * even when the Stripe webhook already recorded the same session.
 */
export async function verifyCheckout(sessionId: string): Promise<void> {
  await authedRequest(resolve(VERIFY_CHECKOUT), jsonInit("POST", { session_id: sessionId }));
}
