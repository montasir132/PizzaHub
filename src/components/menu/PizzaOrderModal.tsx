"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { MapPin, Store } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { fetchPizzaDetails, formatPrice, type Pizza } from "@/lib/menu-api";
import { PizzaImage } from "./PizzaCard";
import { OrderForm } from "./OrderForm";

type State = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; pizza: Pizza };

export function PizzaOrderModal({ pizzaId, open, onClose }: { pizzaId: string | null; open: boolean; onClose: () => void }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const cache = useRef(new Map<string, Pizza>());

  useEffect(() => {
    if (!open || !pizzaId) return;
    const cached = cache.current.get(pizzaId);
    if (cached) return setState({ status: "ready", pizza: cached });

    setState({ status: "loading" });
    const ac = new AbortController();
    fetchPizzaDetails(pizzaId, ac.signal)
      .then((pizza) => { cache.current.set(pizzaId, pizza); setState({ status: "ready", pizza }); })
      .catch((e: Error) => { if (e.name !== "AbortError") setState({ status: "error", message: e.message }); });
    return () => ac.abort();
  }, [open, pizzaId, attempt]);

  const pizza = state.status === "ready" ? state.pizza : null;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[92dvh] gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <div className="grid max-h-[92dvh] overflow-y-auto md:grid-cols-[1fr_1.1fr]">
          {/* image */}
          {pizza ? (
            <PizzaImage src={pizza.image} alt={pizza.name} className="h-52 md:h-full md:min-h-105" />
          ) : (
            <div className="h-52 animate-pulse bg-muted md:h-full md:min-h-105" />
          )}

          {/* content */}
          <div className="p-5 sm:p-7">
            {state.status === "loading" && (
              <div aria-busy="true">
                <DialogTitle className="sr-only">Loading pizza details</DialogTitle>
                <DialogDescription className="sr-only">Fetching the pizza details.</DialogDescription>
                <div className="space-y-3" aria-hidden="true">
                  <div className="h-4 w-24 animate-pulse rounded bg-muted" />
                  <div className="h-7 w-3/4 animate-pulse rounded bg-muted" />
                  <div className="h-5 w-20 animate-pulse rounded bg-muted" />
                  <div className="h-16 w-full animate-pulse rounded bg-muted" />
                  <div className="h-11 w-full animate-pulse rounded-xl bg-muted" />
                  <div className="h-20 w-full animate-pulse rounded-xl bg-muted" />
                </div>
              </div>
            )}

            {state.status === "error" && (
              <div role="alert" className="py-6">
                <DialogTitle className="text-xl font-extrabold">Couldn’t load this pizza</DialogTitle>
                <DialogDescription className="mt-2">{state.message}</DialogDescription>
                <div className="mt-5 flex gap-3">
                  <button type="button" onClick={() => setAttempt((a) => a + 1)} className="h-11 rounded-xl bg-primary px-5 font-bold text-white transition-colors hover:bg-primary-hover">Try again</button>
                  <button type="button" onClick={onClose} className="h-11 rounded-xl border border-border px-5 font-bold transition-colors hover:bg-muted">Close</button>
                </div>
              </div>
            )}

            {pizza && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
                {pizza.category && <span className="inline-block rounded-full bg-pink-light px-3 py-1 text-xs font-bold text-primary-hover">{pizza.category}</span>}
                <DialogTitle className="mt-2 pr-8 text-2xl font-extrabold leading-tight">{pizza.name}</DialogTitle>
                <p className="mt-1 text-2xl font-extrabold text-primary-hover">{formatPrice(pizza.price)}</p>
                <DialogDescription className="mt-3 text-[15px] leading-7">{pizza.description || "No description yet."}</DialogDescription>

                <dl className="mt-4 space-y-1.5 text-sm text-muted-foreground">
                  {pizza.vendorName && <div className="flex items-center gap-2"><Store className="size-4 shrink-0" aria-hidden="true" /><dt className="sr-only">Vendor</dt><dd>{pizza.vendorName}</dd></div>}
                  {pizza.location && <div className="flex items-center gap-2"><MapPin className="size-4 shrink-0" aria-hidden="true" /><dt className="sr-only">Available in</dt><dd>{pizza.location}</dd></div>}
                </dl>

                <hr className="my-5 border-border" />
                <OrderForm pizza={pizza} onSuccess={onClose} />
              </motion.div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}