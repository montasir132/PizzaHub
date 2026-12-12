"use client";

/**
 * Shared dashboard chrome for all three roles: fixed sidebar (desktop) /
 * animated drawer (mobile), sticky top navbar, and the main content column.
 * Owns only UI state (collapse, drawer, navbar search slot) — the signed-in
 * user arrives from the server layout via the session context.
 */

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { Toast } from "@heroui/react";
import { cn } from "cn";
import type { DashboardUser } from "./dashboard-nav";
import { DashboardUserProvider, SearchProvider, type SearchState } from "./dashboard-user";
import DashboardSidebar from "./DashboardSidebar";
import DashboardNavbar from "./DashboardNavbar";

const SIDEBAR_KEY = "pizzahub-sidebar-collapsed";

/* Sidebar collapse is persisted to localStorage — an external system, so it
   is exposed via useSyncExternalStore (SSR renders expanded, hydration sees
   the server snapshot, then React re-renders with the stored value). */
function readCollapsed(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_KEY) === "1";
  } catch {
    return false;
  }
}

const collapsedListeners = new Set<() => void>();
let collapsedValue = typeof window === "undefined" ? false : readCollapsed();

function subscribeCollapsed(callback: () => void): () => void {
  collapsedListeners.add(callback);
  return () => {
    collapsedListeners.delete(callback);
  };
}

const getCollapsed = () => collapsedValue;
const getServerCollapsed = () => false;

function toggleCollapsed(next: boolean) {
  collapsedValue = next;
  try {
    window.localStorage.setItem(SIDEBAR_KEY, next ? "1" : "0");
  } catch {
    // Ignore — collapse still works for this session.
  }
  for (const listener of collapsedListeners) listener();
}

interface DashboardShellProps {
  user: DashboardUser;
  children: ReactNode;
}

export default function DashboardShell({ user, children }: DashboardShellProps) {
  const collapsed = useSyncExternalStore(subscribeCollapsed, getCollapsed, getServerCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState<SearchState>({ placeholder: null, query: "" });

  // Mobile drawer: lock page scroll and allow Escape to close.
  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  const handleToggleSidebar = useCallback(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      toggleCollapsed(!collapsedValue);
    } else {
      setMobileOpen((o) => !o);
    }
  }, []);

  const handleCollapseToggle = useCallback(() => toggleCollapsed(!collapsedValue), []);

  const closeMobile = useCallback(() => setMobileOpen(false), []);

  const setPlaceholder = useCallback((placeholder: string | null) => {
    setSearch((prev) => (prev.placeholder === placeholder ? prev : { placeholder, query: "" }));
  }, []);
  const setQuery = useCallback((query: string) => {
    setSearch((prev) => ({ ...prev, query }));
  }, []);
  const searchValue = useMemo(
    () => ({ state: search, setPlaceholder, setQuery }),
    [search, setPlaceholder, setQuery]
  );

  return (
    <MotionConfig reducedMotion="user">
      <DashboardUserProvider user={user}>
        <SearchProvider {...searchValue}>
          <div className="flex min-h-dvh w-full bg-background">
            <DashboardSidebar
              collapsed={collapsed}
              mobileOpen={mobileOpen}
              onToggleCollapse={handleCollapseToggle}
              onCloseMobile={closeMobile}
              onNavigate={closeMobile}
            />
            <div
              className={cn(
                "flex min-w-0 flex-1 flex-col transition-[padding] duration-300 ease-out",
                collapsed ? "lg:pl-[76px]" : "lg:pl-[264px]"
              )}
            >
              <DashboardNavbar onToggleSidebar={handleToggleSidebar} />
              <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
            </div>
          </div>
          {/* Toast region must stay a leaf sibling (see AuthLayout note). */}
          <Toast.Provider />
        </SearchProvider>
      </DashboardUserProvider>
    </MotionConfig>
  );
}
