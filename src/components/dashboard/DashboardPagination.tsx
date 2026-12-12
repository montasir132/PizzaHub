"use client";

/** Shared pager for the server-paginated dashboard tables (menu, users, admin). */

import { ChevronLeft, ChevronRight } from "lucide-react";

interface DashboardPaginationProps {
  page: number;
  totalPages: number;
  total?: number;
  /** e.g. "pizzas" → "Showing 11–20 of 43 pizzas". */
  noun?: string;
  disabled?: boolean;
  onPageChange: (page: number) => void;
}

export default function DashboardPagination({
  page,
  totalPages,
  total,
  noun = "results",
  disabled = false,
  onPageChange,
}: DashboardPaginationProps) {
  if (totalPages <= 1 && !total) return null;

  const from = total !== undefined ? (page - 1) * 10 + 1 : null;

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm font-semibold text-muted-foreground" aria-live="polite">
        {total !== undefined && from !== null
          ? `Showing ${Math.min(from, total)}–${Math.min(page * 10, total)} of ${total} ${noun}`
          : `Page ${page} of ${Math.max(totalPages, 1)}`}
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={disabled || page <= 1}
          aria-label="Previous page"
          className="inline-flex h-9 items-center gap-1 rounded-lg border border-border bg-card px-3 text-sm font-bold text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ChevronLeft className="size-4" aria-hidden="true" /> Prev
        </button>
        <span className="rounded-lg bg-muted px-3 py-2 text-sm font-extrabold text-foreground">
          {page} / {Math.max(totalPages, 1)}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={disabled || page >= totalPages}
          aria-label="Next page"
          className="inline-flex h-9 items-center gap-1 rounded-lg border border-border bg-card px-3 text-sm font-bold text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Next <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
