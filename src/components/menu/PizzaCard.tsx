"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { MapPin, PizzaIcon, ShoppingCart, Store } from "lucide-react";
import { toast } from "@heroui/react";
import { formatPrice, type Pizza } from "@/lib/menu-api";
import { useCart } from "@/components/shared/cart/cart-context";

export function PizzaImage({ src, alt, className = "" }: { src: string | null; alt: string; className?: string }) {
  const [state, setState] = useState<"loading" | "ready" | "failed">(src ? "loading" : "failed");
  return (
    <div className={`relative overflow-hidden bg-pink-light ${className}`}>
      {state === "failed" ? (
        <div className="grid h-full w-full place-items-center"><PizzaIcon className="size-1/3 opacity-60" /></div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src!} alt={alt} loading="lazy" onLoad={() => setState("ready")} onError={() => setState("failed")}
          className={`h-full w-full object-cover transition-all duration-500 ${state === "ready" ? "scale-100 opacity-100" : "scale-105 opacity-0"}`} />
      )}
    </div>
  );
}

export function PizzaCard({ pizza, index, onOpen }: { pizza: Pizza; index: number; onOpen: (id: string) => void }) {
  const { addItem } = useCart();

  function addToCart(e: React.MouseEvent) {
    // Keep the card-wide "Order Now" overlay (after:absolute after:inset-0)
    // from swallowing this click — the button sits above it via z-10.
    e.stopPropagation();
    addItem({ id: pizza.id, name: pizza.name, price: pizza.price, image: pizza.image, vendorName: pizza.vendorName ?? null });
    toast.success("Added to cart", { description: `${pizza.name} is in your cart.` });
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut", delay: Math.min(index, 8) * 0.04 }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-300 focus-within:ring-4 focus-within:ring-primary/20 hover:-translate-y-1 hover:border-primary/40 hover:shadow-(--shadow)"
    >
      <div className="relative">
        <PizzaImage src={pizza.image} alt={pizza.name} className="aspect-4/3 transition-transform duration-500 group-hover:scale-[1.03]" />
        {pizza.category && (
          <span className="absolute left-3 top-3 rounded-full bg-card/95 px-3 py-1 text-xs font-bold text-primary-hover shadow-sm">{pizza.category}</span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        {(pizza.location || pizza.vendorName) && (
          <p className="flex items-center gap-1.5 truncate text-sm text-muted-foreground">
            {pizza.vendorName ? <Store className="size-3.5 shrink-0" aria-hidden="true" /> : <MapPin className="size-3.5 shrink-0" aria-hidden="true" />}
            <span className="truncate">{[pizza.vendorName, pizza.location].filter(Boolean).join(" · ")}</span>
          </p>
        )}
        <h3 className="text-lg font-extrabold leading-snug text-foreground">{pizza.name}</h3>
        {pizza.description && <p className="line-clamp-2 text-sm leading-6 text-muted-foreground">{pizza.description}</p>}

        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          <span className="text-xl font-extrabold text-primary-hover">{formatPrice(pizza.price)}</span>
          <div className="flex items-center gap-2">
            {/* Positioned + z-10 so it paints above the Order Now overlay below
                (which spans the whole card because Order Now stays static) */}
            <button type="button" onClick={addToCart} aria-label={`Add ${pizza.name} to cart`}
              className="relative z-10 inline-flex size-10 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-all hover:border-primary/40 hover:bg-pink-light hover:text-primary active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20">
              <ShoppingCart className="size-4" aria-hidden="true" />
            </button>
            {/* after:absolute after:inset-0 makes the whole card the click target (button must stay static) */}
            <button type="button" onClick={() => onOpen(pizza.id)} aria-label={`Order ${pizza.name}`}
              className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-bold text-white transition-colors after:absolute after:inset-0 group-hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 focus-visible:ring-offset-2">
              Order Now
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}