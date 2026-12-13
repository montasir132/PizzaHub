"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, type Variants } from "motion/react";
import { AlertTriangle, ArrowRight, MapPin, PizzaIcon, Sparkles, Store } from "lucide-react";
import { fetchFeaturedPizzas, formatPrice, type Pizza } from "@/lib/menu-api";
import { PizzaImage } from "@/components/menu/PizzaCard";

const reveal: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] } },
};

const cardReveal: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
};

type Status = "loading" | "success" | "error";

/**
 * Homepage section directly below the hero. Data comes from the existing
 * GET /featuredPizzaCollection endpoint (approved + featured only, max 8) —
 * no new API. Cards link to the existing details view at /menu?pizza=<id>.
 */
export default function FeaturedPizzasSection() {
  const [items, setItems] = useState<Pizza[]>([]);
  const [retry, setRetry] = useState(0);
  // Keyed result: while `retry` changes, the derived status below reads
  // "loading" without a synchronous setState inside the effect.
  const [result, setResult] = useState<{ key: number; status: Status; error: string }>({
    key: 0,
    status: "loading",
    error: "",
  });
  const status: Status = result.key === retry ? result.status : "loading";
  const errorMsg = result.error;

  useEffect(() => {
    const ac = new AbortController();
    fetchFeaturedPizzas(ac.signal)
      .then((list) => {
        if (ac.signal.aborted) return;
        setItems(list);
        setResult({ key: retry, status: "success", error: "" });
      })
      .catch((e: Error) => {
        if (e.name === "AbortError" || ac.signal.aborted) return;
        setResult({ key: retry, status: "error", error: e.message });
      });
    return () => ac.abort();
  }, [retry]);

  return (
    <section aria-labelledby="featured-heading" className="relative overflow-hidden bg-background">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        {/* ---------- section intro ---------- */}
        <motion.div
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1 } } }}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.5 }}
          className="mx-auto max-w-2xl text-center"
        >
          <motion.span
            variants={reveal}
            className="inline-flex items-center gap-2 rounded-full bg-pink-light px-4 py-1.5 text-sm font-semibold text-primary"
          >
            <Sparkles className="size-4" aria-hidden="true" />
            Customer Favorites
          </motion.span>
          <motion.h2
            id="featured-heading"
            variants={reveal}
            className="mt-4 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl"
          >
            Featured <span className="text-primary">Pizzas</span>
          </motion.h2>
          <motion.p variants={reveal} className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
            Hand-picked by our vendors and approved by our team — the pizzas everyone is talking
            about, fresh out of the oven.
          </motion.p>
        </motion.div>

        {/* ---------- states ---------- */}
        {status === "loading" && (
          <ul aria-busy="true" aria-label="Loading featured pizzas" className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <li key={i} className="overflow-hidden rounded-2xl border border-border bg-card">
                <div className="aspect-4/3 animate-pulse bg-muted" />
                <div className="flex flex-col gap-3 p-4">
                  <div className="h-3 w-2/3 animate-pulse rounded-full bg-muted" />
                  <div className="h-5 w-4/5 animate-pulse rounded-full bg-muted" />
                  <div className="h-3 w-full animate-pulse rounded-full bg-muted" />
                  <div className="mt-2 flex items-center justify-between">
                    <div className="h-6 w-20 animate-pulse rounded-full bg-muted" />
                    <div className="h-10 w-28 animate-pulse rounded-xl bg-muted" />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        {status === "error" && (
          <div role="alert" className="mt-12 flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-danger/10 text-danger">
              <AlertTriangle className="size-7" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-xl font-extrabold">We couldn&apos;t load the featured pizzas</h3>
            <p className="mt-1 max-w-sm text-muted-foreground">{errorMsg || "Something went wrong. Please try again."}</p>
            <button
              type="button"
              onClick={() => setRetry((n) => n + 1)}
              className="mt-6 inline-flex h-11 items-center rounded-xl bg-primary px-6 text-[15px] font-bold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Try again
            </button>
          </div>
        )}

        {status === "success" && items.length === 0 && (
          <div role="status" className="mt-12 flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-pink-light text-primary-hover">
              <PizzaIcon className="size-7" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-xl font-extrabold">No featured pizzas yet</h3>
            <p className="mt-1 max-w-sm text-muted-foreground">
              Our vendors are still picking their favorites — check back soon, or browse the full menu.
            </p>
            <Link
              href="/menu"
              className="mt-6 inline-flex h-11 items-center rounded-xl bg-primary px-6 text-[15px] font-bold text-white transition-colors hover:bg-primary-hover"
            >
              Browse the menu
            </Link>
          </div>
        )}

        {status === "success" && items.length > 0 && (
          <motion.ul
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
            className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {items.map((pizza) => (
              <FeaturedCard key={pizza.id} pizza={pizza} />
            ))}
          </motion.ul>
        )}
      </div>
    </section>
  );
}

function FeaturedCard({ pizza }: { pizza: Pizza }) {
  // The featured endpoint returns vendorId only (no public vendor-name API),
  // so fall back to the short id chip used elsewhere in the dashboard.
  const vendorLabel = pizza.vendorName || (pizza.vendorId ? `Vendor …${pizza.vendorId.slice(-6)}` : null);

  return (
    <motion.li variants={cardReveal} className="flex">
      <article className="group relative flex w-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-(--shadow)">
        <div className="relative">
          <PizzaImage src={pizza.image} alt={pizza.name} className="aspect-4/3 transition-transform duration-500 group-hover:scale-[1.03]" />
          {pizza.category && (
            <span className="absolute left-3 top-3 rounded-full bg-card/95 px-3 py-1 text-xs font-bold text-primary-hover shadow-sm">
              {pizza.category}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-2 p-4">
          {vendorLabel && (
            <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-foreground">
              <Store className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate">{vendorLabel}</span>
            </p>
          )}
          {pizza.location && (
            <p className="flex items-center gap-1.5 truncate text-sm text-muted-foreground">
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{pizza.location}</span>
            </p>
          )}

          <h3 className="text-lg font-extrabold leading-snug text-foreground">{pizza.name}</h3>
          {pizza.description && (
            <p className="line-clamp-2 text-sm leading-6 text-muted-foreground">{pizza.description}</p>
          )}

          <div className="mt-auto flex items-center justify-between gap-3 pt-3">
            <span className="text-xl font-extrabold text-primary-hover">{formatPrice(pizza.price)}</span>
            <Link
              href={`/menu?pizza=${pizza.id}`}
              aria-label={`View details for ${pizza.name}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-white transition-colors after:absolute after:inset-0 hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              View Details
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </article>
    </motion.li>
  );
}
