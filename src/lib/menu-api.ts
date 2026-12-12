/**
 * ALL backend assumptions for the Menu page live in this one file.
 * If your API differs (param names, response shape, order body), change it here only.
 */

// ---------- types ----------
export type Pizza = {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  image: string | null;
  location: string;
  vendorName: string | null;
  createdAt: string | null;
};
export type SortKey = "newest" | "price_asc" | "price_desc";
export type MenuQuery = { q: string; category: string; location: string; sort: SortKey; page: number; limit: number };
export type MenuResult = { items: Pizza[]; total: number | null; totalPages: number | null };
export type OrderInput = { itemId: string; deliveryDate: string; deliveryAddress: string; message?: string };

export const PAGE_SIZE = 12;
export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
];

// Query-string names sent to GET_PIZZAS. Adjust to what your backend reads.
const QUERY_KEYS = { q: "search", category: "category", location: "location", sort: "sort", page: "page", limit: "limit" } as const;
// Values sent for `sort`. Adjust if your backend expects e.g. "price" / "-price".
const SORT_VALUES: Record<SortKey, string> = { newest: "newest", price_asc: "price_asc", price_desc: "price_desc" };

// Display only. Change if prices are not in US dollars.
const CURRENCY = "USD";
export const formatPrice = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: CURRENCY, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n);

// ---------- http ----------
export class ApiError extends Error {
  constructor(message: string, public status = 0) { super(message); }
}

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
const GET_PIZZAS = process.env.NEXT_PUBLIC_GET_PIZZAS_API_URL ?? "";
const GET_DETAILS = process.env.NEXT_PUBLIC_GET_PIZZA_DETAILS_API_URL ?? "";
const CREATE_ORDER = process.env.NEXT_PUBLIC_CREATE_ORDER_API_URL ?? "";

/** Env value may be a full URL or a path relative to NEXT_PUBLIC_API_BASE_URL. */
export const resolve = (p: string) => (/^https?:\/\//i.test(p) ? p : `${BASE.replace(/\/$/, "")}/${p.replace(/^\//, "")}`);
const withId = (tpl: string, id: string) =>
  /:id|\{id\}/.test(tpl) ? tpl.replace(/:id|\{id\}/g, encodeURIComponent(id)) : `${tpl.replace(/\/$/, "")}/${encodeURIComponent(id)}`;

export const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
export const obj = (v: unknown): Record<string, unknown> => (isObj(v) ? v : {});
export const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");

export async function request(url: string, init?: RequestInit): Promise<unknown> {
  let res: Response;
  try {
    // credentials: "include" sends the Better Auth session cookie.
    // If your Express API wants a Bearer token instead, add an Authorization header here.
    res = await fetch(url, { credentials: "include", headers: { Accept: "application/json", ...(init?.headers ?? {}) }, ...init });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ApiError("Network error. Check your connection and try again.");
  }
  const json: unknown = await res.json().catch(() => null);
  if (!res.ok || obj(json).success === false) {
    // `msg` is what the server's verifyAdmin middleware returns; `message`/`error` everywhere else.
    const m = obj(json).message ?? obj(json).error ?? obj(json).msg;
    throw new ApiError(typeof m === "string" && m ? m : `Request failed (${res.status}).`, res.status);
  }
  return json;
}

// ---------- normalising ----------
/** Menu is public: only approved + active items. The backend should filter too. */
const isPublic = (r: Record<string, unknown>) => {
  const status = str(r.status).toLowerCase();
  return (!status || status === "approved") && r.isActive !== false;
};

export function normalizePizza(raw: unknown): Pizza | null {
  const r = obj(raw);
  const id = str(r._id ?? r.id);
  if (!id || !isPublic(r)) return null;
  const vendor = obj(r.vendor ?? r.vendorId ?? r.owner);
  const cat = r.category;
  const price = Number(r.price);
  return {
    id,
    name: str(r.name ?? r.title),
    category: isObj(cat) ? str(cat.name) : str(cat),
    description: str(r.description),
    price: Number.isFinite(price) ? price : 0,
    image: str(r.image ?? r.imageUrl ?? r.photo ?? (Array.isArray(r.images) ? r.images[0] : "")) || null,
    location: str(r.location ?? r.availableLocation ?? vendor.location ?? vendor.address),
    vendorName: str(r.vendorName ?? r.restaurantName ?? vendor.restaurantName ?? vendor.businessName ?? vendor.name) || null,
    createdAt: str(r.createdAt) || null,
  };
}

// ---------- calls ----------
export async function fetchPizzas(query: MenuQuery, signal: AbortSignal): Promise<MenuResult> {
  const p = new URLSearchParams();
  if (query.q) p.set(QUERY_KEYS.q, query.q);
  if (query.category) p.set(QUERY_KEYS.category, query.category);
  if (query.location) p.set(QUERY_KEYS.location, query.location);
  p.set(QUERY_KEYS.sort, SORT_VALUES[query.sort]);
  p.set(QUERY_KEYS.page, String(query.page));
  p.set(QUERY_KEYS.limit, String(query.limit));
  const base = resolve(GET_PIZZAS);
  const json = await request(`${base}${base.includes("?") ? "&" : "?"}${p}`, { signal });

  const j = obj(json);
  const data = obj(j.data);
  const list = (Array.isArray(json) ? json : [j.data, j.pizzas, j.items, j.results, data.pizzas, data.items, data.results].find(Array.isArray) ?? []) as unknown[];
  const meta = { ...obj(j.meta), ...obj(j.pagination), ...obj(data.meta) };
  const total = Number(meta.total ?? meta.totalItems ?? meta.count ?? j.total);
  const pages = Number(meta.totalPages ?? meta.pages);
  return {
    items: list.map(normalizePizza).filter((x): x is Pizza => x !== null),
    total: Number.isFinite(total) ? total : null,
    totalPages: Number.isFinite(pages) && pages > 0 ? pages : null,
  };
}

export async function fetchPizzaDetails(id: string, signal: AbortSignal): Promise<Pizza> {
  const json = await request(resolve(withId(GET_DETAILS, id)), { signal });
  const j = obj(json);
  const pizza = normalizePizza(j.data ?? j.pizza ?? j.item ?? json);
  if (!pizza) throw new ApiError("This pizza isn’t available right now.", 404);
  return pizza;
}

/** customerId / vendorId are NOT sent: the backend derives them from the verified session. */
export async function createOrder(input: OrderInput): Promise<void> {
  await request(resolve(CREATE_ORDER), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      itemId: input.itemId,
      deliveryDate: input.deliveryDate,
      deliveryAddress: input.deliveryAddress,
      ...(input.message ? { message: input.message } : {}),
    }),
  });
}