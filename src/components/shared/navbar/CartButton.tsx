"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ShoppingCart } from "lucide-react";
import { accountPaths, type UserRole } from "./nav-links";
import { useCart } from "@/components/shared/cart/cart-context";

interface CartButtonProps {
  /**
   * Role from the server-verified Better Auth session (never localStorage).
   * The cart — icon and count — is a customer-only surface: vendors, admins
   * and guests render nothing.
   */
  role: UserRole | null;
  /** Overrides the live count from the shared cart store (mainly for tests). */
  count?: number;
}

export default function CartButton({ role, count }: CartButtonProps) {
  const cart = useCart();
  // Role gate lives here so every navbar gets it; the hook above stays
  // unconditional as React requires.
  if (role !== "customer") return null;
  const value = count ?? cart.count;
  const label =
    value > 0
      ? `Shopping cart, ${value} item${value === 1 ? "" : "s"}`
      : "Shopping cart";

  return (
    <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
      <Link
        href={accountPaths.cart}
        aria-label={label}
        className="relative inline-flex size-9 items-center justify-center rounded-lg text-foreground outline-none transition-colors hover:bg-pink-light hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <ShoppingCart className="size-5" aria-hidden="true" />
        <AnimatePresence initial={false}>
          {value > 0 && (
            <motion.span
              key={value}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 25 }}
              className="absolute -right-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-4 text-primary-foreground"
            >
              {value > 99 ? "99+" : value}
            </motion.span>
          )}
        </AnimatePresence>
      </Link>
    </motion.div>
  );
}
