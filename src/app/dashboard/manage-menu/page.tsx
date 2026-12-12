"use client";

/**
 * Admin "Manage Menu": GET /getAdminPizzaCollection with search + status
 * filter + pagination, and the full review workflow — approve / reject
 * pending items, deactivate / reactivate approved ones, and delete with
 * confirm dialogs. All four routes sit behind verifyAdmin (401 until JWT
 * verification is configured).
 */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, Eye, Search, Star, Trash2, X, Power, RotateCcw } from "lucide-react";
import { toast } from "@heroui/react";
import { ApiError } from "@/lib/menu-api";
import {
  adminDeletePizza,
  fetchAdminPizzas,
  fetchProfile,
  reviewPizza,
  updatePizzaStatus,
  type DashboardPizza,
  type PageResult,
  type PizzaStatus,
} from "@/lib/dashboard-api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import DashboardTable from "@/components/dashboard/DashboardTable";
import DashboardPagination from "@/components/dashboard/DashboardPagination";
import StatusBadge from "@/components/dashboard/StatusBadge";
import ConfirmDialog from "@/components/dashboard/ConfirmDialog";
import EmptyState from "@/components/dashboard/EmptyState";
import ErrorState from "@/components/dashboard/ErrorState";
import LoadingState from "@/components/dashboard/LoadingState";
import { RoleGuard, useDashboardSearch } from "@/components/dashboard/dashboard-user";
import { PizzaImage } from "@/components/menu/PizzaCard";

const PAGE_SIZE = 10;

const STATUS_OPTIONS: Array<{ value: "" | PizzaStatus; label: string }> = [
  { value: "", label: "All statuses" },
  { value: "pending", label: "Pending review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "inactive", label: "Inactive" },
];

const formatMoney = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 }).format(n);

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) : "—";

type PendingAction =
  | { kind: "reject"; pizza: DashboardPizza }
  | { kind: "deactivate"; pizza: DashboardPizza }
  | { kind: "delete"; pizza: DashboardPizza };

function ManageMenuContent() {
  const search = useDashboardSearch("Search menu…");

  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filters, setFilters] = useState<{ status: "" | PizzaStatus; page: number }>({ status: "", page: 1 });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setFilters((f) => ({ ...f, page: 1 }));
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const [result, setResult] = useState<PageResult<DashboardPizza> | null>(null);
  const [statusState, setStatusState] = useState<{ key: string; status: "error" | "ready" }>({ key: "", status: "ready" });
  const [errorMsg, setErrorMsg] = useState("");

  const requestKey = `${debouncedSearch}|${filters.status}|${filters.page}|${retry}`;
  const sectionStatus: "loading" | "error" | "ready" =
    statusState.key === requestKey ? statusState.status : "loading";

  useEffect(() => {
    const ac = new AbortController();
    fetchAdminPizzas({
      search: debouncedSearch || undefined,
      status: filters.status || undefined,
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
        setErrorMsg(e instanceof ApiError ? e.message : "Couldn't load the menu collection.");
        setStatusState({ key: requestKey, status: "error" });
      });
    return () => ac.abort();
  }, [requestKey, debouncedSearch, filters.status, filters.page]);

  const load = useCallback(() => setRetry((n) => n + 1), []);

  /* ------------------------------ row actions ---------------------------- */

  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [viewing, setViewing] = useState<DashboardPizza | null>(null);

  async function runAction(fn: () => Promise<void>, successTitle: string, successDesc: string) {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
      toast.success(successTitle, { description: successDesc });
      setPendingAction(null);
      load();
    } catch (e) {
      toast.danger("Action failed", { description: e instanceof ApiError ? e.message : "Please try again." });
    } finally {
      setBusy(false);
    }
  }

  const items = result?.items ?? [];
  const hasFilters = Boolean(debouncedSearch || filters.status);

  // Vendor display names come from the public profile endpoint (once per id).
  const [vendorNames, setVendorNames] = useState<Record<string, string>>({});
  useEffect(() => {
    const ids = [...new Set(items.map((p) => p.vendorId))].filter((id) => id && !(id in vendorNames));
    if (ids.length === 0) return;
    const ac = new AbortController();
    Promise.all(
      ids.map((id) =>
        fetchProfile(id)
          .then((p) => [id, p.name] as const)
          .catch(() => [id, ""] as const)
      )
    ).then((entries) => {
      if (!ac.signal.aborted) setVendorNames((prev) => ({ ...prev, ...Object.fromEntries(entries) }));
    });
    return () => ac.abort();
    // vendorNames intentionally omitted — effect runs when the item list changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  return (
    <>
      <DashboardPageHeader
        title="Manage Menu"
        description="Approve or reject submissions, toggle availability and remove items."
        action={
          <Link
            href="/dashboard"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Overview
          </Link>
        }
      />

      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="relative">
          <span className="sr-only">Filter menu by status</span>
          <select
            value={filters.status}
            onChange={(e) => setFilters({ status: e.target.value as "" | PizzaStatus, page: 1 })}
            className="h-10 rounded-xl border border-border bg-card px-3 text-sm font-semibold text-foreground outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15"
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        {sectionStatus === "ready" && result ? (
          <p className="text-sm font-semibold text-muted-foreground" aria-live="polite">
            {result.total} item{result.total === 1 ? "" : "s"}
          </p>
        ) : null}
        {hasFilters && sectionStatus === "ready" && items.length === 0 ? (
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
            <Search className="size-4" aria-hidden="true" /> No matches
          </p>
        ) : null}
      </div>

      {sectionStatus === "loading" ? (
        <LoadingState label="Loading menu collection…" />
      ) : sectionStatus === "error" ? (
        <ErrorState title="Couldn't load the menu" message={errorMsg} onRetry={load} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={hasFilters ? Search : undefined}
          title={hasFilters ? "No matching pizzas" : "No pizzas yet"}
          description={hasFilters ? "Try a different search term or status filter." : "Vendor submissions will appear here."}
        />
      ) : (
        <>
          <DashboardTable headers={["Pizza", "Vendor", "Price", "Status", "Submitted", "Actions"]} minWidth={860}>
            {items.map((pizza) => (
              <tr key={pizza.id} className="transition-colors hover:bg-muted/40">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <PizzaImage src={pizza.images[0] ?? null} alt={pizza.itemName} className="size-10 shrink-0 rounded-lg" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-extrabold text-foreground">{pizza.itemName}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {pizza.category || "Uncategorized"}
                        {pizza.featured ? " · Featured" : ""}
                      </span>
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {pizza.vendorId ? (
                    <span title={pizza.vendorId} className="block truncate">
                      {vendorNames[pizza.vendorId] || `Vendor …${pizza.vendorId.slice(-6)}`}
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-4 py-3 font-bold text-foreground">{formatMoney(pizza.price)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={pizza.status} />
                  {pizza.status === "rejected" && pizza.reviewNote ? (
                    <span className="mt-1 block max-w-40 truncate text-xs text-danger" title={pizza.reviewNote}>
                      {pizza.reviewNote}
                    </span>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{formatDate(pizza.createdAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setViewing(pizza)}
                      aria-label={`View ${pizza.itemName}`}
                      className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <Eye className="size-4" aria-hidden="true" />
                    </button>

                    {/* Pending: approve / reject */}
                    {pizza.status === "pending" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void runAction(() => reviewPizza(pizza.id, "approved"), "Pizza approved", `${pizza.itemName} is live on the menu.`)}
                          disabled={busy}
                          aria-label={`Approve ${pizza.itemName}`}
                          className="inline-flex h-9 items-center gap-1 rounded-lg border border-success/40 bg-success/5 px-2.5 text-xs font-bold text-success transition-colors hover:bg-success/10 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success"
                        >
                          <Check className="size-3.5" aria-hidden="true" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingAction({ kind: "reject", pizza })}
                          disabled={busy}
                          aria-label={`Reject ${pizza.itemName}`}
                          className="inline-flex h-9 items-center gap-1 rounded-lg border border-danger/40 bg-danger/5 px-2.5 text-xs font-bold text-danger transition-colors hover:bg-danger/10 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
                        >
                          <X className="size-3.5" aria-hidden="true" /> Reject
                        </button>
                      </>
                    ) : null}

                    {/* Approved: deactivate + feature toggle */}
                    {pizza.status === "approved" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setPendingAction({ kind: "deactivate", pizza })}
                          disabled={busy}
                          aria-label={`Deactivate ${pizza.itemName}`}
                          className="inline-flex h-9 items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-xs font-bold text-foreground transition-colors hover:bg-muted disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                          <Power className="size-3.5" aria-hidden="true" /> Deactivate
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void runAction(
                              () => updatePizzaStatus(pizza.id, "approved", !pizza.featured),
                              pizza.featured ? "Removed from featured" : "Marked as featured",
                              `${pizza.itemName} updated.`
                            )
                          }
                          disabled={busy}
                          aria-label={`${pizza.featured ? "Unfeature" : "Feature"} ${pizza.itemName}`}
                          className={`inline-flex size-9 items-center justify-center rounded-lg border transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                            pizza.featured
                              ? "border-secondary/40 bg-secondary/10 text-secondary"
                              : "border-border bg-card text-muted-foreground hover:bg-muted"
                          }`}
                        >
                          <Star className={`size-4 ${pizza.featured ? "fill-current" : ""}`} aria-hidden="true" />
                        </button>
                      </>
                    ) : null}

                    {/* Inactive: reactivate */}
                    {pizza.status === "inactive" ? (
                      <button
                        type="button"
                        onClick={() =>
                          void runAction(() => updatePizzaStatus(pizza.id, "approved"), "Pizza reactivated", `${pizza.itemName} is visible again.`)
                        }
                        disabled={busy}
                        aria-label={`Reactivate ${pizza.itemName}`}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-success/40 bg-success/5 px-2.5 text-xs font-bold text-success transition-colors hover:bg-success/10 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success"
                      >
                        <RotateCcw className="size-3.5" aria-hidden="true" /> Reactivate
                      </button>
                    ) : null}

                    {/* Rejected: re-approve */}
                    {pizza.status === "rejected" ? (
                      <button
                        type="button"
                        onClick={() => void runAction(() => reviewPizza(pizza.id, "approved"), "Pizza approved", `${pizza.itemName} is live on the menu.`)}
                        disabled={busy}
                        aria-label={`Approve ${pizza.itemName}`}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-success/40 bg-success/5 px-2.5 text-xs font-bold text-success transition-colors hover:bg-success/10 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success"
                      >
                        <Check className="size-3.5" aria-hidden="true" /> Approve
                      </button>
                    ) : null}

                    {/* Any status: delete */}
                    <button
                      type="button"
                      onClick={() => setPendingAction({ kind: "delete", pizza })}
                      disabled={busy}
                      aria-label={`Delete ${pizza.itemName}`}
                      className="inline-flex size-9 items-center justify-center rounded-lg border border-danger/40 bg-danger/5 text-danger transition-colors hover:bg-danger/10 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </DashboardTable>

          <DashboardPagination
            page={result?.page ?? filters.page}
            totalPages={result?.totalPages ?? 1}
            total={result?.total}
            noun="items"
            onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))}
          />
        </>
      )}

      {/* View details */}
      <Dialog open={viewing !== null} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{viewing?.itemName ?? "Pizza details"}</DialogTitle>
            <DialogDescription>
              {viewing?.category || "Uncategorized"} · {viewing ? formatMoney(viewing.price) : ""}
            </DialogDescription>
          </DialogHeader>
          {viewing ? (
            <div className="space-y-4">
              <PizzaImage src={viewing.images[0] ?? null} alt={viewing.itemName} className="aspect-4/3 w-full rounded-xl" />
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={viewing.status} />
                {viewing.featured ? <span className="inline-flex items-center gap-1 text-xs font-bold text-secondary"><Star className="size-3.5 fill-current" aria-hidden="true" /> Featured</span> : null}
              </div>
              <p className="text-sm leading-6 text-muted-foreground">{viewing.description}</p>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-muted-foreground">Vendor id</dt>
                  <dd className="mt-0.5 truncate font-bold text-foreground" title={viewing.vendorId}>{viewing.vendorId || "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Location</dt>
                  <dd className="mt-0.5 font-bold text-foreground">{viewing.location || "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Submitted</dt>
                  <dd className="mt-0.5 font-bold text-foreground">{formatDate(viewing.createdAt)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Updated</dt>
                  <dd className="mt-0.5 font-bold text-foreground">{formatDate(viewing.updatedAt)}</dd>
                </div>
                {viewing.reviewNote ? (
                  <div className="col-span-2">
                    <dt className="text-muted-foreground">Review note</dt>
                    <dd className="mt-0.5 font-bold text-foreground">{viewing.reviewNote}</dd>
                  </div>
                ) : null}
              </dl>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Confirmations */}
      <ConfirmDialog
        open={pendingAction?.kind === "reject"}
        onOpenChange={(open) => !open && setPendingAction(null)}
        title="Reject this pizza?"
        message={`${pendingAction?.kind === "reject" ? pendingAction.pizza.itemName : ""} will be rejected. The vendor sees the rejection on their My Menu page.`}
        confirmLabel="Reject"
        destructive
        busy={busy}
        onConfirm={() =>
          pendingAction?.kind === "reject" &&
          void runAction(
            () => reviewPizza(pendingAction.pizza.id, "rejected"),
            "Pizza rejected",
            `${pendingAction.pizza.itemName} was rejected.`
          )
        }
      />
      <ConfirmDialog
        open={pendingAction?.kind === "deactivate"}
        onOpenChange={(open) => !open && setPendingAction(null)}
        title="Deactivate this pizza?"
        message={`${pendingAction?.kind === "deactivate" ? pendingAction.pizza.itemName : ""} will be hidden from the public menu. You can reactivate it any time.`}
        confirmLabel="Deactivate"
        busy={busy}
        onConfirm={() =>
          pendingAction?.kind === "deactivate" &&
          void runAction(
            () => updatePizzaStatus(pendingAction.pizza.id, "inactive"),
            "Pizza deactivated",
            `${pendingAction.pizza.itemName} is now hidden.`
          )
        }
      />
      <ConfirmDialog
        open={pendingAction?.kind === "delete"}
        onOpenChange={(open) => !open && setPendingAction(null)}
        title="Delete this pizza?"
        message={`${pendingAction?.kind === "delete" ? pendingAction.pizza.itemName : ""} will be removed permanently. This can't be undone.`}
        confirmLabel="Delete"
        destructive
        busy={busy}
        onConfirm={() =>
          pendingAction?.kind === "delete" &&
          void runAction(
            () => adminDeletePizza(pendingAction.pizza.id),
            "Pizza deleted",
            `${pendingAction.pizza.itemName} was removed.`
          )
        }
      />
    </>
  );
}

export default function ManageMenuPage() {
  return (
    <RoleGuard allow={["admin"]}>
      <ManageMenuContent />
    </RoleGuard>
  );
}
