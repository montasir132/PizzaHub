"use client";

import { useEffect, useState } from "react";
import { MapPin, Search, X } from "lucide-react";

type Props = {
  q: string;
  location: string;
  category: string;
  categories: string[];
  hasActive: boolean;
  onChange: (patch: { q?: string; location?: string; category?: string }) => void;
  onClear: () => void;
};

const field =
  "h-11 w-full rounded-xl border border-border bg-card text-[15px] outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15";

/** Text inputs update the URL 400ms after typing stops, so we don't hit the API on every keystroke. */
function useDebouncedField(committed: string, commit: (v: string) => void) {
  const [state, setState] = useState({ committed, value: committed });

  // Adjust state during render when an external value changes (for example, Clear).
  if (state.committed !== committed) {
    setState({ committed, value: committed });
  }

  useEffect(() => {
    if (state.value === committed) return;
    const t = setTimeout(() => commit(state.value.trim()), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.value]);

  return [state.value, (value: string) => setState((current) => ({ ...current, value }))] as const;
}

export function MenuFilters({ q, location, category, categories, hasActive, onChange, onClear }: Props) {
  const [search, setSearch] = useDebouncedField(q, (v) => onChange({ q: v }));
  const [loc, setLoc] = useDebouncedField(location, (v) => onChange({ location: v }));

  return (
    <form role="search" onSubmit={(e) => e.preventDefault()} className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow)]">
      <div>
        <label htmlFor="menu-search" className="mb-1.5 block text-sm font-bold">Search pizza</label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input id="menu-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="e.g. Margherita" className={`${field} pl-10 pr-3`} />
        </div>
      </div>

      <div>
        <label htmlFor="menu-category" className="mb-1.5 block text-sm font-bold">Category</label>
        <select id="menu-category" value={category} onChange={(e) => onChange({ category: e.target.value })} className={`${field} px-3`}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div>
        <label htmlFor="menu-location" className="mb-1.5 block text-sm font-bold">Location</label>
        <div className="relative">
          <MapPin className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input id="menu-location" type="text" value={loc} onChange={(e) => setLoc(e.target.value)} placeholder="e.g. Dhaka" className={`${field} pl-10 pr-3`} />
        </div>
      </div>

      <button type="button" onClick={onClear} disabled={!hasActive}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-card text-[15px] font-bold transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50">
        <X className="size-4" aria-hidden="true" /> Clear Filters
      </button>
    </form>
  );
}