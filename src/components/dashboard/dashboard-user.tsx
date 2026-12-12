"use client";

/**
 * Client-side session context for the dashboard: the normalized user (from
 * the server layout's Better Auth session read), a UX-only role guard, and
 * the navbar search slot. No auth logic lives here — role checks are purely
 * presentational until backend authorization lands.
 */

import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { DashboardUser } from "./dashboard-nav";
import { Spinner } from "./LoadingState";

const DashboardUserContext = createContext<DashboardUser | null>(null);

export function DashboardUserProvider({
  user,
  children,
}: {
  user: DashboardUser;
  children: ReactNode;
}) {
  const value = useMemo(() => user, [user]);
  return (
    <DashboardUserContext.Provider value={value}>{children}</DashboardUserContext.Provider>
  );
}

export function useDashboardUser(): DashboardUser {
  const user = useContext(DashboardUserContext);
  if (!user) {
    throw new Error("useDashboardUser must be used within the dashboard layout");
  }
  return user;
}

/**
 * UX-only role gate: renders a lightweight loading state and sends the user
 * back to their own overview when they open a page meant for another role.
 * This is NOT a security boundary — the backend must enforce authorization.
 */
export function RoleGuard({ allow, children }: { allow: readonly string[]; children: ReactNode }) {
  const user = useDashboardUser();
  const router = useRouter();
  const allowed = allow.includes(user.role);

  useEffect(() => {
    if (!allowed) router.replace("/dashboard");
  }, [allowed, router]);

  if (!allowed) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center" role="status">
        <Spinner label="Redirecting to your dashboard…" />
      </div>
    );
  }
  return <>{children}</>;
}

/* ------------------------- navbar search slot ---------------------------- */

export interface SearchState {
  placeholder: string | null;
  query: string;
}

interface SearchContextValue {
  state: SearchState;
  setPlaceholder: (placeholder: string | null) => void;
  setQuery: (query: string) => void;
}

const SearchContext = createContext<SearchContextValue | null>(null);

const INACTIVE_SEARCH: SearchState = { placeholder: null, query: "" };
const noop = () => {};

export function SearchProvider({
  state,
  setPlaceholder,
  setQuery,
  children,
}: SearchContextValue & { children: ReactNode }) {
  const value = useMemo(() => ({ state, setPlaceholder, setQuery }), [state, setPlaceholder, setQuery]);
  return <SearchContext.Provider value={value}>{children}</SearchContext.Provider>;
}

/** Raw navbar search slot — used by DashboardNavbar to render the input. */
export function useNavbarSearch(): SearchContextValue {
  const ctx = useContext(SearchContext);
  return ctx ?? { state: INACTIVE_SEARCH, setPlaceholder: noop, setQuery: noop };
}

/**
 * Opt the dashboard navbar's search field into a page: while the calling
 * page is mounted the navbar shows an input bound to this query string.
 * Returns "" until the slot is active for this placeholder.
 */
export function useDashboardSearch(placeholder: string): string {
  const ctx = useContext(SearchContext);
  const setPlaceholder = ctx?.setPlaceholder ?? noop;
  const state = ctx?.state ?? INACTIVE_SEARCH;

  useEffect(() => {
    setPlaceholder(placeholder);
    return () => setPlaceholder(null);
  }, [placeholder, setPlaceholder]);

  return state.placeholder === placeholder ? state.query : "";
}
