"use client";

/**
 * Frontend-only cart shared by the public Navbar's CartButton, the public
 * Menu page and the dashboard Cart page. Persists to localStorage — there is
 * no cart backend (by design) and cart items are NOT orders.
 *
 * Storage is user-specific: a signed-in viewer reads and writes
 * `cart_<userId>`, while signed-out browsing keeps the original shared guest
 * key. The viewer comes from the Better Auth session (never from
 * localStorage), so one account's cart is never displayed to another, and
 * signing out only switches keys — it never deletes a user's saved cart.
 *
 * localStorage is an external system, so the store is exposed with
 * `useSyncExternalStore`: SSR and the hydration pass see the empty snapshot,
 * then React re-renders with the stored cart — no setState-in-effect.
 */

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { authClient } from "@/lib/auth-client";

export interface CartItem {
  /** Pizza id (`_id` from the menu API). */
  id: string;
  name: string;
  /** Unit price. */
  price: number;
  image: string | null;
  quantity: number;
  vendorName?: string | null;
}

export type NewCartItem = Omit<CartItem, "quantity">;

interface CartContextValue {
  items: CartItem[];
  /** Total number of items (sum of quantities) — what the badges show. */
  count: number;
  subtotal: number;
  addItem: (item: NewCartItem, quantity?: number) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
}

/** Signed-out browsing keeps the original shared key (guest cart behavior). */
const GUEST_KEY = "pizzahub-cart-v1";
/** Signed-in carts are namespaced by the authenticated user's stable id. */
const storageKeyFor = (userId: string) => `cart_${userId}`;
const EMPTY: CartItem[] = [];

function readStored(key: string): CartItem[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((entry): CartItem | null => {
        const e = entry as Partial<CartItem>;
        if (typeof e?.id !== "string" || !e.id || typeof e?.name !== "string") return null;
        const price = Number(e.price);
        const quantity = Math.floor(Number(e.quantity));
        return {
          id: e.id,
          name: e.name,
          price: Number.isFinite(price) && price >= 0 ? price : 0,
          image: typeof e.image === "string" ? e.image : null,
          quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
          vendorName: typeof e.vendorName === "string" ? e.vendorName : null,
        };
      })
      .filter((x): x is CartItem => x !== null);
  } catch {
    return [];
  }
}

/* ------------------------- module-level store ---------------------------- */

const listeners = new Set<() => void>();
// localStorage key owned by the current viewer: guests share the legacy key,
// signed-in users get `cart_<userId>` so accounts never share a cart.
let activeKey = GUEST_KEY;
// Stays false until the Better Auth session says who is viewing. Until then
// the snapshot is EMPTY, so no cart — especially not a previous user's —
// can flash before the viewer is known (SSR and hydration also see EMPTY).
let viewerKnown = false;
// Seeded from the guest key so a write landing before the session resolves
// merges correctly instead of overwriting; getSnapshot hides it until then.
let items: CartItem[] = typeof window === "undefined" ? EMPTY : readStored(GUEST_KEY);

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

const getSnapshot = () => (viewerKnown ? items : EMPTY);
const getServerSnapshot = () => EMPTY;

function notify() {
  for (const listener of listeners) listener();
}

/** Replace the cart and persist it. */
function commit(next: CartItem[]) {
  items = next;
  try {
    window.localStorage.setItem(activeKey, JSON.stringify(next));
  } catch {
    // Storage full/private mode — cart still works for this session.
  }
  notify();
}

if (typeof window !== "undefined") {
  // Keep tabs in sync (storage events fire in *other* tabs, never the writer).
  window.addEventListener("storage", (e) => {
    if (e.key === activeKey) {
      items = readStored(activeKey);
      notify();
    }
  });
}

function addItem(item: NewCartItem, quantity = 1) {
  if (quantity < 1) return;
  const existing = items.find((i) => i.id === item.id);
  const next = existing
    ? items.map((i) => (i.id === item.id ? { ...i, quantity: i.quantity + quantity } : i))
    : [...items, { ...item, quantity }];
  commit(next);
}

function removeItem(id: string) {
  commit(items.filter((i) => i.id !== id));
}

function updateQuantity(id: string, quantity: number) {
  if (quantity < 1) return;
  commit(items.map((i) => (i.id === id ? { ...i, quantity: Math.floor(quantity) } : i)));
}

function clearCart() {
  commit(EMPTY);
}

/**
 * Point the store at the viewer's own storage key. Called from
 * <CartProvider> with the Better Auth session's user id (null = signed out).
 * It only ever reads: switching accounts never writes to or deletes another
 * key, so each `cart_<id>` survives logout untouched.
 */
function setViewer(userId: string | null) {
  const key = userId ? storageKeyFor(userId) : GUEST_KEY;
  if (viewerKnown && key === activeKey) return;
  viewerKnown = true;
  activeKey = key;
  items = readStored(key);
  notify();
}

/* ------------------------------ provider --------------------------------- */

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const current = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  // Bind the store to the authenticated viewer. The session comes from
  // Better Auth's httpOnly cookie via the existing auth client — the id and
  // role are never read from localStorage. While the session resolves the
  // snapshot stays empty; sign-out only falls back to the guest key and
  // leaves every `cart_<id>` in place for that user's next visit.
  const { data: session, isPending } = authClient.useSession();
  const userId: string | null = session?.user?.id ?? null;

  useEffect(() => {
    if (isPending) return; // viewer unknown → keep the empty snapshot
    setViewer(userId);
  }, [isPending, userId]);

  const value = useMemo<CartContextValue>(() => {
    const count = current.reduce((sum, i) => sum + i.quantity, 0);
    const subtotal = current.reduce((sum, i) => sum + i.price * i.quantity, 0);
    return { items: current, count, subtotal, addItem, removeItem, updateQuantity, clearCart };
  }, [current]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within <CartProvider>");
  return ctx;
}
