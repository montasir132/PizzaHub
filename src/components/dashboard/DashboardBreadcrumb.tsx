"use client";

/** Breadcrumb built from the current role's nav map; mobile shows only the current page. */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { DASHBOARD_NAV } from "./dashboard-nav";
import { useDashboardUser } from "./dashboard-user";

const titleCase = (segment: string) =>
  segment.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export default function DashboardBreadcrumb() {
  const pathname = usePathname();
  const user = useDashboardUser();

  const labels = new Map<string, string>();
  for (const item of DASHBOARD_NAV[user.role]) labels.set(item.href, item.label);

  const segments = pathname.split("/").filter(Boolean);
  const crumbs = segments.map((segment, i) => {
    const href = `/${segments.slice(0, i + 1).join("/")}`;
    const isRoot = i === 0;
    return {
      href,
      label: isRoot ? "Dashboard" : labels.get(href) ?? titleCase(segment),
      isLast: i === segments.length - 1,
    };
  });
  if (crumbs.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="hidden min-w-0 items-center gap-1.5 sm:flex">
        {crumbs.map((crumb, i) => (
          <li key={crumb.href} className="flex min-w-0 items-center gap-1.5">
            {i > 0 ? (
              <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/60" aria-hidden="true" />
            ) : null}
            {crumb.isLast ? (
              <span aria-current="page" className="truncate text-sm font-extrabold text-foreground">
                {crumb.label}
              </span>
            ) : (
              <Link
                href={crumb.href}
                className="truncate text-sm font-semibold text-muted-foreground transition-colors hover:text-primary-hover"
              >
                {crumb.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
      <p className="truncate text-sm font-extrabold text-foreground sm:hidden" aria-hidden="true">
        {crumbs[crumbs.length - 1].label}
      </p>
    </nav>
  );
}
