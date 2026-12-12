import type { ReactNode } from "react";
import { cn } from "cn";

interface DashboardTableProps {
  /** Column headers (keep in order with the cells you render). */
  headers: ReactNode[];
  children: ReactNode;
  /** Minimum table width — enables horizontal scroll on narrow screens. */
  minWidth?: number | string;
  className?: string;
}

/**
 * Shared table shell (card + scroll container + styled header row) used by
 * every dashboard list. Rows stay page-specific — just pass <tr> children.
 */
export default function DashboardTable({ headers, children, minWidth = 680, className }: DashboardTableProps) {
  return (
    <div className={cn("overflow-x-auto rounded-2xl border border-border bg-card", className)}>
      <table className="w-full text-left text-sm" style={{ minWidth }}>
        <thead>
          <tr className="border-b border-border bg-muted/50">
            {headers.map((header, i) => (
              <th
                key={i}
                scope="col"
                className="px-4 py-3 text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </div>
  );
}
