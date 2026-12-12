"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { MotionConfig } from "motion/react";
import { ChevronLeft, ChevronRight, SlidersHorizontal } from "lucide-react";
import { authClient } from "@/lib/auth-client"; // your existing Better Auth client (adjust path)
import { fetchPizzas, PAGE_SIZE, SORT_OPTIONS, type MenuResult, type SortKey } from "@/lib/menu-api";
import { MenuGrid } from "./MenuGrid";
import { MenuHeader } from "./MenuHeader";
import { MenuLoading } from "./MenuLoading";
import { PizzaOrderModal } from "./PizzaOrderModal";
import { MenuEmptyState } from "./MenuEmptyState";
import { MenuFilters } from "./MenuFilters";
import { toast } from "./toast";

type Status = "loading" | "success" | "error";
const SORT_KEYS = SORT_OPTIONS.map((o) => o.value);

export function MenuPage() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const { data: session, isPending } = authClient.useSession();

  // ---- URL is the single source of truth for filters, page and the open pizza ----
  const q = sp.get("q") ?? "";
  const category = sp.get("category") ?? "";
  const location = sp.get("location") ?? "";
  const sortParam = sp.get("sort") as SortKey | null;
  const sort: SortKey = sortParam && SORT_KEYS.includes(sortParam) ? sortParam : "newest";
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const pizzaId = sp.get("pizza");

  const setParams = useCallback(
    (patch: Record<string, string | null>, resetPage = false) => {
      const n = new URLSearchParams(sp.toString());
      for (const [k, v] of Object.entries(patch)) (v ? n.set(k, v) : n.delete(k));
      if (resetPage) n.delete("page");
      const s = n.toString();
      router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
    },
    [sp, router, pathname],
  );

  // ---- data ----
  const [result, setResult] = useState<MenuResult | null>(null);
  const [statusState, setStatusState] = useState<{ key: string; status: Status }>({ key: "", status: "loading" });
  const [errorMsg, setErrorMsg] = useState("");
  const [retry, setRetry] = useState(0);
  const [categories, setCategories] = useState<string[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const requestKey = JSON.stringify([q, category, location, sort, page, retry]);
  const status = statusState.key === requestKey ? statusState.status : "loading";

  useEffect(() => {
    const ac = new AbortController();
    fetchPizzas({ q, category, location, sort, page, limit: PAGE_SIZE }, ac.signal)
      .then((r) => {
        setResult(r);
        setStatusState({ key: requestKey, status: "success" });
        // category options come from what we've seen, so no extra API request is needed
        setCategories((prev) => Array.from(new Set([...prev, ...r.items.map((p) => p.category).filter(Boolean)])).sort());
      })
      .catch((e: Error) => {
        if (e.name === "AbortError") return;
        setErrorMsg(e.message);
        setStatusState({ key: requestKey, status: "error" });
      });
    return () => ac.abort();
  }, [q, category, location, sort, page, retry, requestKey]);

  // ---- ordering gate: guests -> sign in, vendors/admins -> blocked, customers -> modal ----
  const role = (session?.user as { role?: string } | undefined)?.role?.toLowerCase();
  const allowed = !isPending && !!session && role === "customer";
  const gated = useRef<string | null>(null);

  useEffect(() => {
    if (!pizzaId || isPending || gated.current === pizzaId) return;
    if (allowed) return;
    gated.current = pizzaId;
    if (!session) {
      toast.info("Sign in to place an order.");
      const back = `${pathname}?${new URLSearchParams({ ...Object.fromEntries(sp), pizza: pizzaId })}`;
      router.push(`/sign-in?next=${encodeURIComponent(back)}`);
    } else {
      toast.info("Only customer accounts can place orders.", { description: "You’re signed in with a different account type." });
      setParams({ pizza: null });
    }
  }, [pizzaId, isPending, allowed, session, pathname, sp, router, setParams]);
  useEffect(() => { if (!pizzaId) gated.current = null; }, [pizzaId]);

  const hasActive = Boolean(q || category || location);
  const total = result?.total ?? (status === "success" ? result?.items.length ?? 0 : null);
  const totalPages = result?.totalPages ?? (result?.total ? Math.ceil(result.total / PAGE_SIZE) : null);
  const hasNext = totalPages ? page < totalPages : (result?.items.length ?? 0) === PAGE_SIZE;
  const from = result?.items.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const to = (page - 1) * PAGE_SIZE + (result?.items.length ?? 0);

  return (
    <MotionConfig reducedMotion="user">
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <MenuHeader total={total} loading={status === "loading" && !result} />

        <div className="mt-10 grid gap-8 lg:grid-cols-[290px_1fr]">
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <button type="button" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen} aria-controls="menu-filters"
              className="mb-4 inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-4 text-[15px] font-bold lg:hidden">
              <SlidersHorizontal className="size-4" aria-hidden="true" /> Filters
            </button>
            <div id="menu-filters" className={`${filtersOpen ? "block" : "hidden"} lg:block`}>
              <MenuFilters
                q={q} location={location} category={category} categories={Array.from(new Set([...categories, ...(category ? [category] : [])])).sort()}
                hasActive={hasActive}
                onChange={(patch) => setParams(patch as Record<string, string | null>, true)}
                onClear={() => setParams({ q: null, category: null, location: null }, true)}
              />
            </div>
          </aside>

          <section aria-label="Pizzas">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-muted-foreground" aria-live="polite">
                {status === "success" && result && result.items.length > 0
                  ? total !== null ? `Showing ${from}–${to} of ${total} pizzas` : `Showing ${from}–${to}`
                  : "\u00A0"}
              </p>
              <div className="flex items-center gap-2">
                <label htmlFor="menu-sort" className="text-sm font-bold">Sort by</label>
                <select id="menu-sort" value={sort} onChange={(e) => setParams({ sort: e.target.value === "newest" ? null : e.target.value }, true)}
                  className="h-11 rounded-xl border border-border bg-card px-3 text-[15px] outline-none focus:border-primary focus:ring-4 focus:ring-primary/15">
                  {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            </div>

            {status === "loading" && !result ? (
              <MenuLoading />
            ) : status === "error" ? (
              <MenuEmptyState variant="error" message={errorMsg} onRetry={() => setRetry((n) => n + 1)} />
            ) : result && result.items.length === 0 ? (
              <MenuEmptyState variant="empty" onClear={hasActive ? () => setParams({ q: null, category: null, location: null }, true) : undefined} />
            ) : (
              result && <MenuGrid items={result.items} dimmed={status === "loading"} onOpen={(id) => setParams({ pizza: id })} />
            )}

            {result && result.items.length > 0 && (page > 1 || hasNext) && (
              <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-3">
                <button type="button" disabled={page <= 1} onClick={() => setParams({ page: page > 2 ? String(page - 1) : null })}
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-4 font-bold transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50">
                  <ChevronLeft className="size-4" aria-hidden="true" /> Previous
                </button>
                <span className="text-sm font-semibold text-muted-foreground">Page {page}{totalPages ? ` of ${totalPages}` : ""}</span>
                <button type="button" disabled={!hasNext} onClick={() => setParams({ page: String(page + 1) })}
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-4 font-bold transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50">
                  Next <ChevronRight className="size-4" aria-hidden="true" />
                </button>
              </nav>
            )}
          </section>
        </div>

        <PizzaOrderModal pizzaId={pizzaId} open={Boolean(pizzaId) && allowed} onClose={() => setParams({ pizza: null })} />
      </main>
    </MotionConfig>
  );
}