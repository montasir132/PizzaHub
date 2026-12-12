"use client";

/**
 * Frontend-only cart shared by the public Navbar's CartButton, the public
 * Menu page and the dashboard Cart page. Persists to localStorage — there is
 * no cart backend (by design) and cart items are NOT orders.
 *
 * localStorage is an external system, so the store is exposed with
 * `useSyncExternalStore`: SSR and the hydration pass see the empty snapshot,
 * then React re-renders with the stored cart — no setState-in-effect.
 */

import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";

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

const STORAGE_KEY = "pizzahub-cart-v1";
const EMPTY: CartItem[] = [];

function readStored(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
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
// Read once when the browser bundle loads (before hydration); the server
// always sees EMPTY so SSR markup matches the hydration pass.
let items: CartItem[] = typeof window === "undefined" ? EMPTY : readStored();

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

const getSnapshot = () => items;
const getServerSnapshot = () => EMPTY;

function notify() {
  for (const listener of listeners) listener();
}

/** Replace the cart and persist it. */
function commit(next: CartItem[]) {
  items = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage full/private mode — cart still works for this session.
  }
  notify();
}

if (typeof window !== "undefined") {
  // Keep tabs in sync (storage events fire in *other* tabs, never the writer).
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      items = readStored();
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

/* ------------------------------ provider --------------------------------- */

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const current = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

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
