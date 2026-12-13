"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { ArrowRight, ChevronLeft, ChevronRight, MapPin, Store } from "lucide-react";
import { formatPrice, type Pizza } from "@/lib/menu-api";
import { PizzaImage } from "@/components/menu/PizzaCard";

/** Gap between cards, in px — mirrors the section's `gap-5` rhythm. */
const GAP = 20;
/** How long each group of cards stays put before autoplay advances (ms). */
const DWELL_MS = 4500;
/** Slide duration in seconds — smooth, subtle, never abrupt. */
const SLIDE_S = 0.7;
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

type Props = { items: Pizza[] };

/**
 * Infinite auto-slider for the homepage Featured Pizzas section.
 *
 * Data comes from the existing GET /featuredPizzaCollection endpoint — this
 * component only renders it. The track holds enough duplicate copies of the
 * list to reach the view that is pixel-identical to view 0 (items `steps*p`
 * onward), so the loop snaps back invisibly: no jump, no flicker, and no two
 * copies of a pizza are ever on screen at once (every slide moves by whole
 *, non-overlapping groups).
 *
 * Cards per view: 1 on mobile (<640px), 2 on tablet (<1024px), 4 on desktop.
 * Autoplay (4.5s per group) pauses on hover, while focused, and while the tab
 * is hidden; `prefers-reduced-motion` disables autoplay and slide animation.
 */
export default function FeaturedCarousel({ items }: Props) {
  const reduceMotion = useReducedMotion();
  const n = items.length;

  // Breakpoint-driven cards per view. 4 is the SSR default so server and
  // client first paint match; the effect below corrects it on mount.
  const [perView, setPerView] = useState(4);
  // Keyed step state: when the data or breakpoint (n:p) changes, `step`
  // derives back to 0 without a setState inside an effect.
  const [stepState, setStepState] = useState({ key: "", step: 0 });
  const [paused, setPaused] = useState(false); // hover / focus inside
  const [tabHidden, setTabHidden] = useState(false);
  const [viewportW, setViewportW] = useState(0);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const x = useMotionValue(0);
  const stepRef = useRef({ key: "", step: 0 });
  const busyRef = useRef(false); // a slide is in flight — ignore extra clicks
  const animRef = useRef<ReturnType<typeof animate> | null>(null);
  const nextRef = useRef<() => void>(() => {});

  const p = Math.min(perView, Math.max(n, 1));
  // The whole list fits one view → nothing to slide; render a plain grid.
  const staticMode = n <= perView;
  // Steps until a slide lands on the view identical to view 0 (n / gcd).
  const steps = staticMode ? 1 : n / gcd(n, p);
  const stepKey = `${n}:${p}`;
  // Zero a stored step from another breakpoint so an A→B→A resize can never
  // resurrect a stale index (guarded — React's documented render-time adjust).
  if (stepState.key !== stepKey && stepState.step !== 0) {
    setStepState({ ...stepState, step: 0 });
  }
  const step = stepState.key === stepKey ? stepState.step : 0;
  const setStep = useCallback((s: number) => setStepState({ key: stepKey, step: s }), [stepKey]);
  // Current logical view, clamped to 0 whenever n/p changed since it was set.
  const readStep = useCallback(
    () => (stepRef.current.key === stepKey ? stepRef.current.step : 0),
    [stepKey]
  );
  const writeStep = useCallback(
    (s: number) => {
      stepRef.current = { key: stepKey, step: s };
    },
    [stepKey]
  );

  // Enough DOM to reach that alignment view: items steps*p .. steps*p+p-1.
  const track = useMemo(() => {
    const total = staticMode ? n : steps * p + p;
    return Array.from({ length: total }, (_, i) => items[i % n]);
  }, [items, n, p, steps, staticMode]);

  const groups = useMemo(() => {
    const out: Pizza[][] = [];
    for (let i = 0; i < track.length; i += p) out.push(track.slice(i, i + p));
    return out;
  }, [track, p]);

  // ----- responsive breakpoint (mobile 1 / tablet 2 / desktop 4) -----
  useEffect(() => {
    const small = window.matchMedia("(max-width: 639px)");
    const medium = window.matchMedia("(max-width: 1023px)");
    const update = () => setPerView(small.matches ? 1 : medium.matches ? 2 : 4);
    update();
    small.addEventListener("change", update);
    medium.addEventListener("change", update);
    return () => {
      small.removeEventListener("change", update);
      medium.removeEventListener("change", update);
    };
  }, []);

  // ----- viewport width, used for slide distances -----
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return; // static mode renders no viewport
    const update = () => setViewportW(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [staticMode]);

  // ----- rewind whenever the data or breakpoint changes -----
  // (refs + motion value only — `step` itself derives back to 0 via stepKey)
  useEffect(() => {
    animRef.current?.stop();
    busyRef.current = false;
    stepRef.current = { key: stepKey, step: 0 };
    x.set(0);
  }, [stepKey, x]);

  // ----- pause autoplay while the tab is hidden -----
  useEffect(() => {
    const onVis = () => setTabHidden(document.visibilityState === "hidden");
    onVis();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => () => animRef.current?.stop(), []);

  // px distance of one full group (perView cards + their gaps).
  const pitch = viewportW + GAP;

  const slideTo = useCallback(
    (target: number, after?: () => void) => {
      animRef.current?.stop();
      if (reduceMotion || viewportW === 0) {
        x.set(target);
        after?.();
        return;
      }
      animRef.current = animate(x, target, { duration: SLIDE_S, ease: EASE, onComplete: after });
    },
    [reduceMotion, viewportW, x]
  );

  const next = useCallback(() => {
    if (busyRef.current || staticMode || steps < 2 || viewportW === 0) return;
    busyRef.current = true;
    const target = readStep() + 1;
    if (target >= steps) {
      // Final group → slide into the copy of view 0, then snap back invisibly.
      slideTo(-target * pitch, () => {
        x.set(0);
        writeStep(0);
        setStep(0);
        busyRef.current = false;
      });
    } else {
      slideTo(-target * pitch, () => {
        writeStep(target);
        setStep(target);
        busyRef.current = false;
      });
    }
  }, [staticMode, steps, viewportW, pitch, slideTo, readStep, writeStep, setStep, x]);

  const prev = useCallback(() => {
    if (busyRef.current || staticMode || steps < 2 || viewportW === 0) return;
    busyRef.current = true;
    const cur = readStep();
    if (cur === 0) {
      // Jump to the view-0 copy at the track's end (identical pixels), then
      // slide backwards one group — reads as a normal "previous" step.
      x.set(-steps * pitch);
      slideTo(-(steps - 1) * pitch, () => {
        writeStep(steps - 1);
        setStep(steps - 1);
        busyRef.current = false;
      });
    } else {
      slideTo(-(cur - 1) * pitch, () => {
        writeStep(cur - 1);
        setStep(cur - 1);
        busyRef.current = false;
      });
    }
  }, [staticMode, steps, viewportW, pitch, slideTo, readStep, writeStep, setStep, x]);

  // Keep the autoplay tick on the latest closure without re-arming the timer.
  useEffect(() => {
    nextRef.current = next;
  }, [next]);

  // ----- autoplay: one group every 4.5s, paused while hovered/focused/hidden -----
  useEffect(() => {
    if (staticMode || reduceMotion || paused || tabHidden || steps < 2) return;
    const id = window.setInterval(() => nextRef.current(), DWELL_MS);
    return () => window.clearInterval(id);
  }, [staticMode, reduceMotion, paused, tabHidden, steps]);

  // ----- static fallback: the list fits one view, so show a plain grid -----
  if (staticMode) {
    return (
      <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {items.map((pizza) => (
          <li key={pizza.id} className="min-w-0">
            <FeaturedCard pizza={pizza} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div
      className="mt-12"
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured pizzas"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        // Resume only when focus left the carousel entirely.
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      <div className="relative">
        <div ref={viewportRef} className="overflow-hidden">
          <motion.div
            style={{ x, gap: GAP }} // gap: spacing between groups = spacing inside them
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="flex"
          >
            {groups.map((group, gi) => (
              <ul
                key={gi}
                aria-roledescription="slide"
                aria-label={`Slide ${gi + 1} of ${groups.length}`}
                // Off-screen slides are inert: screen readers and keyboard
                // users only reach the cards that are actually visible.
                inert={gi !== step}
                className="flex shrink-0 list-none"
                style={{ width: "100%", gap: GAP }}
              >
                {group.map((pizza) => (
                  <li
                    key={pizza.id}
                    className="min-w-0"
                    style={{ flex: `0 0 calc((100% - ${(p - 1) * GAP}px) / ${p})` }}
                  >
                    <FeaturedCard pizza={pizza} />
                  </li>
                ))}
              </ul>
            ))}
          </motion.div>
        </div>

        <button
          type="button"
          onClick={prev}
          aria-label="Show previous featured pizzas"
          className="absolute left-2 top-1/2 z-10 grid size-9 -translate-y-1/2 place-items-center rounded-full border border-border bg-card/95 text-foreground shadow-md transition-colors hover:bg-pink-light hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:size-10"
        >
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={next}
          aria-label="Show next featured pizzas"
          className="absolute right-2 top-1/2 z-10 grid size-9 -translate-y-1/2 place-items-center rounded-full border border-border bg-card/95 text-foreground shadow-md transition-colors hover:bg-pink-light hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:size-10"
        >
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/** One featured pizza card — same shell/styling as the static section used. */
function FeaturedCard({ pizza }: { pizza: Pizza }) {
  // The featured endpoint returns vendorId only (no public vendor-name API),
  // so fall back to the short id chip used elsewhere in the dashboard.
  const vendorLabel = pizza.vendorName || (pizza.vendorId ? `Vendor …${pizza.vendorId.slice(-6)}` : null);

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-(--shadow)">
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
  );
}
