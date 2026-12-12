"use client";

/**
 * Customer cart: localStorage-backed (no cart backend by design), synchronized
 * with the Navbar badges through the shared cart store. Cart items are NOT
 * orders — they only live in this browser until an ordering flow uses them.
 */

import Link from "next/link";
import { Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { toast } from "@heroui/react";
import { useCart, type CartItem } from "@/components/shared/cart/cart-context";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import EmptyState from "@/components/dashboard/EmptyState";
import { RoleGuard } from "@/components/dashboard/dashboard-user";
import { PizzaImage } from "@/components/menu/PizzaCard";

const formatMoney = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 }).format(n);

function CartRow({ item }: { item: CartItem }) {
  const { updateQuantity, removeItem } = useCart();

  function remove() {
    removeItem(item.id);
    toast.info("Removed from cart", { description: `${item.name} was removed.` });
  }

  return (
    <li className="flex flex-wrap items-center gap-4 px-4 py-4 sm:flex-nowrap">
      <PizzaImage src={item.image} alt={item.name} className="size-16 shrink-0 rounded-xl" />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-extrabold text-foreground">{item.name}</p>
        {item.vendorName ? <p className="truncate text-xs text-muted-foreground">{item.vendorName}</p> : null}
        <p className="mt-1 text-sm font-bold text-primary-hover">{formatMoney(item.price)} each</p>
      </div>

      {/* Quantity stepper */}
      <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1">
        <button
          type="button"
          onClick={() => updateQuantity(item.id, item.quantity - 1)}
          disabled={item.quantity <= 1}
          aria-label={`Decrease quantity of ${item.name}`}
          className="inline-flex size-8 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-pink-light hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Minus className="size-4" aria-hidden="true" />
        </button>
        <span className="w-8 text-center text-sm font-extrabold text-foreground" aria-live="polite">
          {item.quantity}
        </span>
        <button
          type="button"
          onClick={() => updateQuantity(item.id, item.quantity + 1)}
          aria-label={`Increase quantity of ${item.name}`}
          className="inline-flex size-8 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-pink-light hover:text-primary"
        >
          <Plus className="size-4" aria-hidden="true" />
        </button>
      </div>

      <p className="w-24 text-right text-sm font-extrabold text-foreground">
        {formatMoney(item.price * item.quantity)}
      </p>

      <button
        type="button"
        onClick={remove}
        aria-label={`Remove ${item.name} from cart`}
        className="inline-flex size-9 items-center justify-center rounded-lg text-danger transition-colors hover:bg-danger/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
      >
        <Trash2 className="size-4" aria-hidden="true" />
      </button>
    </li>
  );
}

function CartContent() {
  const { items, count, subtotal, clearCart } = useCart();

  function clear() {
    clearCart();
    toast.info("Cart cleared");
  }

  return (
    <>
      <DashboardPageHeader
        title="My Cart"
        description="Review the pizzas you've saved. Cart items are stored in this browser."
        action={
          items.length > 0 ? (
            <button
              type="button"
              onClick={clear}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Trash2 className="size-4" aria-hidden="true" /> Clear cart
            </button>
          ) : undefined
        }
      />

      {items.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="Your cart is empty"
          description="Browse the menu and add pizzas to see them here."
          action={
            <Link
              href="/menu"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-white transition-colors hover:bg-primary-hover"
            >
              Browse Menu
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border bg-muted/50 px-4 py-3">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-muted-foreground">
                Cart items ({count})
              </h2>
            </div>
            <ul className="divide-y divide-border">
              {items.map((item) => (
                <CartRow key={item.id} item={item} />
              ))}
            </ul>
          </div>

          {/* Order summary */}
          <aside className="h-fit rounded-2xl border border-border bg-card p-5">
            <h2 className="text-base font-extrabold text-foreground">Order Summary</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">Items</dt>
                <dd className="font-bold text-foreground">{count}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd className="font-bold text-foreground">{formatMoney(subtotal)}</dd>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-3 text-base">
                <dt className="font-extrabold text-foreground">Total</dt>
                <dd className="font-extrabold text-primary-hover">{formatMoney(subtotal)}</dd>
              </div>
            </dl>
            <p className="mt-4 rounded-xl bg-muted/70 p-3 text-xs leading-5 text-muted-foreground">
              This cart is a saved list — checkout is not available yet. Use “Order Now” on the menu to place a real order.
            </p>
          </aside>
        </div>
      )}
    </>
  );
}

export default function CartPage() {
  return (
    <RoleGuard allow={["customer"]}>
      <CartContent />
    </RoleGuard>
  );
}
