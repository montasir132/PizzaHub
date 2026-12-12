"use client";

/**
 * Admin "Manage Users": GET /getUsers (search + role filter + pagination) and
 * PATCH /blockUser/:id. Both routes sit behind verifyAdmin, so until JWT
 * verification is configured the page shows the API's 401 message in an
 * ErrorState — the UI itself is complete.
 */

import { useCallback, useEffect, useState } from "react";
import { Ban, ShieldCheck, Search, UserRound } from "lucide-react";
import { toast } from "@heroui/react";
import { ApiError } from "@/lib/menu-api";
import { blockUser, fetchUsers, type PageResult, type UserRow } from "@/lib/dashboard-api";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import DashboardTable from "@/components/dashboard/DashboardTable";
import DashboardPagination from "@/components/dashboard/DashboardPagination";
import StatusBadge from "@/components/dashboard/StatusBadge";
import ConfirmDialog from "@/components/dashboard/ConfirmDialog";
import EmptyState from "@/components/dashboard/EmptyState";
import ErrorState from "@/components/dashboard/ErrorState";
import LoadingState from "@/components/dashboard/LoadingState";
import { RoleGuard, useDashboardSearch } from "@/components/dashboard/dashboard-user";

const PAGE_SIZE = 10;

const ROLE_OPTIONS = [
  { value: "", label: "All roles" },
  { value: "customer", label: "Customers" },
  { value: "vendor", label: "Vendors" },
  { value: "admin", label: "Admins" },
];

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) : "—";

function initials(name: string, email: string): string {
  const source = name.trim() || email;
  return source.slice(0, 1).toUpperCase();
}

function ManageUsersContent() {
  const search = useDashboardSearch("Search users…");

  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filters, setFilters] = useState<{ role: string; page: number }>({ role: "", page: 1 });
  const [retry, setRetry] = useState(0);

  // Debounce the navbar search, resetting to page 1 (async callback only).
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setFilters((f) => ({ ...f, page: 1 }));
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const [result, setResult] = useState<PageResult<UserRow> | null>(null);
  const [statusState, setStatusState] = useState<{ key: string; status: "error" | "ready" }>({ key: "", status: "ready" });
  const [errorMsg, setErrorMsg] = useState("");

  const requestKey = `${debouncedSearch}|${filters.role}|${filters.page}|${retry}`;
  const sectionStatus: "loading" | "error" | "ready" =
    statusState.key === requestKey ? statusState.status : "loading";

  useEffect(() => {
    const ac = new AbortController();
    fetchUsers({
      search: debouncedSearch || undefined,
      role: filters.role || undefined,
      page: filters.page,
      limit: PAGE_SIZE,
    })
      .then((r) => {
        if (ac.signal.aborted) return;
        setResult(r);
        setStatusState({ key: requestKey, status: "ready" });
      })
      .catch((e: unknown) => {
        if (ac.signal.aborted || (e as Error).name === "AbortError") return;
        setErrorMsg(e instanceof ApiError ? e.message : "Couldn't load users.");
        setStatusState({ key: requestKey, status: "error" });
      });
    return () => ac.abort();
  }, [requestKey, debouncedSearch, filters.role, filters.page]);

  const load = useCallback(() => setRetry((n) => n + 1), []);

  /* --------------------------- block / unblock --------------------------- */

  const [target, setTarget] = useState<UserRow | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirmToggle() {
    if (!target || busy) return;
    const next = !target.isBlocked;
    setBusy(true);
    try {
      await blockUser(target.id, next);
      toast.success(next ? "User blocked" : "User unblocked", { description: `${target.name || target.email} is now ${next ? "blocked" : "active"}.` });
      setTarget(null);
      load();
    } catch (e) {
      toast.danger(next ? "Couldn't block the user" : "Couldn't unblock the user", {
        description: e instanceof ApiError ? e.message : "Please try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  const items = result?.items ?? [];
  const hasFilters = Boolean(debouncedSearch || filters.role);

  return (
    <>
      <DashboardPageHeader
        title="Manage Users"
        description="Search every account, filter by role and block or unblock users."
      />

      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="relative">
          <span className="sr-only">Filter users by role</span>
          <select
            value={filters.role}
            onChange={(e) => setFilters({ role: e.target.value, page: 1 })}
            className="h-10 rounded-xl border border-border bg-card px-3 text-sm font-semibold text-foreground outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15"
          >
            {ROLE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        {sectionStatus === "ready" && result ? (
          <p className="text-sm font-semibold text-muted-foreground" aria-live="polite">
            {result.total} user{result.total === 1 ? "" : "s"}
          </p>
        ) : null}
        {hasFilters && sectionStatus === "ready" && items.length === 0 ? (
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
            <Search className="size-4" aria-hidden="true" /> No matches
          </p>
        ) : null}
      </div>

      {sectionStatus === "loading" ? (
        <LoadingState label="Loading users…" />
      ) : sectionStatus === "error" ? (
        <ErrorState title="Couldn't load users" message={errorMsg} onRetry={load} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={hasFilters ? Search : UserRound}
          title={hasFilters ? "No matching users" : "No users yet"}
          description={hasFilters ? "Try a different search term or role filter." : "Registered accounts will appear here."}
        />
      ) : (
        <>
          <DashboardTable headers={["User", "Role", "Status", "Joined", "Actions"]}>
            {items.map((u) => (
              <tr key={u.id} className="transition-colors hover:bg-muted/40">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="grid size-10 shrink-0 place-items-center rounded-full bg-pink-light text-sm font-extrabold text-primary"
                    >
                      {initials(u.name, u.email)}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-extrabold text-foreground">{u.name || "—"}</span>
                      <span className="block truncate text-xs text-muted-foreground">{u.email}</span>
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={u.role} className="capitalize" />
                </td>
                <td className="px-4 py-3">
                  {u.isBlocked ? <StatusBadge status="blocked" /> : <StatusBadge status="active" />}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{formatDate(u.createdAt)}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setTarget(u)}
                    aria-label={`${u.isBlocked ? "Unblock" : "Block"} ${u.name || u.email}`}
                    className={
                      u.isBlocked
                        ? "inline-flex h-9 items-center gap-1.5 rounded-lg border border-success/40 bg-success/5 px-3 text-xs font-bold text-success transition-colors hover:bg-success/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success"
                        : "inline-flex h-9 items-center gap-1.5 rounded-lg border border-danger/40 bg-danger/5 px-3 text-xs font-bold text-danger transition-colors hover:bg-danger/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
                    }
                  >
                    {u.isBlocked ? (
                      <>
                        <ShieldCheck className="size-3.5" aria-hidden="true" /> Unblock
                      </>
                    ) : (
                      <>
                        <Ban className="size-3.5" aria-hidden="true" /> Block
                      </>
                    )}
                  </button>
                </td>
              </tr>
            ))}
          </DashboardTable>

          <DashboardPagination
            page={result?.page ?? filters.page}
            totalPages={result?.totalPages ?? 1}
            total={result?.total}
            noun="users"
            onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))}
          />
        </>
      )}

      <ConfirmDialog
        open={target !== null}
        onOpenChange={(open) => !open && setTarget(null)}
        title={target?.isBlocked ? "Unblock this user?" : "Block this user?"}
        message={
          target?.isBlocked
            ? `${target.name || target.email} will be able to sign in again.`
            : `${target?.name || target?.email || "This user"} will be signed out and prevented from signing in.`
        }
        confirmLabel={target?.isBlocked ? "Unblock" : "Block"}
        destructive={!target?.isBlocked}
        busy={busy}
        onConfirm={() => void confirmToggle()}
      />
    </>
  );
}

export default function ManageUsersPage() {
  return (
    <RoleGuard allow={["admin"]}>
      <ManageUsersContent />
    </RoleGuard>
  );
}
