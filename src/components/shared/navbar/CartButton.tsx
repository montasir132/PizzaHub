"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ShoppingCart } from "lucide-react";
import { accountPaths } from "./nav-links";

interface CartButtonProps {
  /** Placeholder until real cart state exists; renders a badge when > 0. */
  count?: number;
}

export default function CartButton({ count = 0 }: CartButtonProps) {
  const label =
    count > 0
      ? `Shopping cart, ${count} item${count === 1 ? "" : "s"}`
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
          {count > 0 && (
            <motion.span
              key={count}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 25 }}
              className="absolute -right-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-4 text-primary-foreground"
            >
              {count > 99 ? "99+" : count}
            </motion.span>
          )}
        </AnimatePresence>
      </Link>
    </motion.div>
  );
}
