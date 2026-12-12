"use client";

/**
 * Vendor "My Menu": server-side search + status filter + pagination over
 * GET /getMyPizzaCollection, with view / edit / delete row actions.
 */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Pencil, PlusCircle, Search, Trash2, Eye } from "lucide-react";
import { toast } from "@heroui/react";
import { ApiError } from "@/lib/menu-api";
import {
  deletePizza,
  fetchMyPizzas,
  updatePizza,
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
import PizzaForm from "@/components/dashboard/PizzaForm";
import EmptyState from "@/components/dashboard/EmptyState";
import ErrorState from "@/components/dashboard/ErrorState";
import LoadingState from "@/components/dashboard/LoadingState";
import { RoleGuard, useDashboardSearch, useDashboardUser } from "@/components/dashboard/dashboard-user";
import { PizzaImage } from "@/components/menu/PizzaCard";

const PAGE_SIZE = 10;

const STATUS_OPTIONS: Array<{ value: "" | PizzaStatus; label: string }> = [
  { value: "", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "inactive", label: "Inactive" },
];

const formatMoney = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 }).format(n);

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) : "—";

function MyMenuContent() {
  const user = useDashboardUser();
  const search = useDashboardSearch("Search my menu…");

  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filters, setFilters] = useState<{ status: "" | PizzaStatus; page: number }>({ status: "", page: 1 });
  const [retry, setRetry] = useState(0);

  // Debounce the navbar search, resetting to page 1 (async callback — no
  // synchronous setState in the effect body).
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

  const requestKey = `${user.id}|${debouncedSearch}|${filters.status}|${filters.page}|${retry}`;
  const sectionStatus: "loading" | "error" | "ready" =
    statusState.key === requestKey ? statusState.status : "loading";

  useEffect(() => {
    const ac = new AbortController();
    fetchMyPizzas(user.id, {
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
        setErrorMsg(e instanceof ApiError ? e.message : "Couldn't load your menu.");
        setStatusState({ key: requestKey, status: "error" });
      });
    return () => ac.abort();
  }, [user.id, debouncedSearch, filters.status, filters.page, requestKey]);

  const load = useCallback(() => setRetry((n) => n + 1), []);

  /* ------------------------------- view ---------------------------------- */

  const [viewing, setViewing] = useState<DashboardPizza | null>(null);

  /* ------------------------------- edit ---------------------------------- */

  const [editing, setEditing] = useState<DashboardPizza | null>(null);
  const [saving, setSaving] = useState(false);

  /* ------------------------------- delete -------------------------------- */

  const [deleting, setDeleting] = useState<DashboardPizza | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  async function confirmDelete() {
    if (!deleting || deleteBusy) return;
    setDeleteBusy(true);
    try {
      await deletePizza(deleting.id);
      toast.success("Pizza deleted", { description: `${deleting.itemName} was removed from your menu.` });
      setDeleting(null);
      load();
    } catch (e) {
      toast.danger("Couldn't delete the pizza", {
        description: e instanceof ApiError ? e.message : "Please try again.",
      });
    } finally {
      setDeleteBusy(false);
    }
  }

  const items = result?.items ?? [];
  const hasFilters = Boolean(debouncedSearch || filters.status);

  return (
    <>
      <DashboardPageHeader
        title="My Menu"
        description="Search, review and manage every pizza you've submitted."
        action={
          <Link
            href="/dashboard/add-pizza"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <PlusCircle className="size-4" aria-hidden="true" /> Add Pizza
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
        <LoadingState label="Loading your menu…" />
      ) : sectionStatus === "error" ? (
        <ErrorState title="Couldn't load your menu" message={errorMsg} onRetry={load} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={hasFilters ? Search : undefined}
          title={hasFilters ? "No matching pizzas" : "Your menu is empty"}
          description={
            hasFilters
              ? "Try a different search term or status filter."
              : "Add your first pizza — it stays pending until an admin approves it."
          }
          action={
            hasFilters ? undefined : (
              <Link
                href="/dashboard/add-pizza"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-white transition-colors hover:bg-primary-hover"
              >
                <PlusCircle className="size-4" aria-hidden="true" /> Add Pizza
              </Link>
            )
          }
        />
      ) : (
        <>
          <DashboardTable headers={["Pizza", "Price", "Status", "Submitted", "Actions"]}>
            {items.map((pizza) => (
              <tr key={pizza.id} className="transition-colors hover:bg-muted/40">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <PizzaImage
                      src={pizza.images[0] ?? null}
                      alt={pizza.itemName}
                      className="size-10 shrink-0 rounded-lg"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-extrabold text-foreground">{pizza.itemName}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {pizza.category || "Uncategorized"}
                        {pizza.featured ? " · Featured" : ""}
                      </span>
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 font-bold text-foreground">{formatMoney(pizza.price)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={pizza.status} />
                  {pizza.status === "rejected" && pizza.reviewNote ? (
                    <span className="mt-1 block max-w-48 truncate text-xs text-danger" title={pizza.reviewNote}>
                      {pizza.reviewNote}
                    </span>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{formatDate(pizza.createdAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setViewing(pizza)}
                      aria-label={`View ${pizza.itemName}`}
                      className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <Eye className="size-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(pizza)}
                      aria-label={`Edit ${pizza.itemName}`}
                      className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <Pencil className="size-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(pizza)}
                      aria-label={`Delete ${pizza.itemName}`}
                      className="inline-flex size-9 items-center justify-center rounded-lg border border-danger/40 bg-danger/5 text-danger transition-colors hover:bg-danger/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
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
            noun="pizzas"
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
              <PizzaImage
                src={viewing.images[0] ?? null}
                alt={viewing.itemName}
                className="aspect-4/3 w-full rounded-xl"
              />
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={viewing.status} />
                {viewing.featured ? <StatusBadge status="premium" className="border-primary/40 bg-pink-light text-primary" /> : null}
              </div>
              <p className="text-sm leading-6 text-muted-foreground">{viewing.description}</p>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-muted-foreground">Location</dt>
                  <dd className="mt-0.5 font-bold text-foreground">{viewing.location || "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Submitted</dt>
                  <dd className="mt-0.5 font-bold text-foreground">{formatDate(viewing.createdAt)}</dd>
                </div>
                {viewing.status === "rejected" && viewing.reviewNote ? (
                  <div className="col-span-2">
                    <dt className="text-muted-foreground">Admin note</dt>
                    <dd className="mt-0.5 font-bold text-danger">{viewing.reviewNote}</dd>
                  </div>
                ) : null}
              </dl>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Edit */}
      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit {editing?.itemName}</DialogTitle>
            <DialogDescription>
              Status can only be changed by an admin — edits keep the current approval state.
            </DialogDescription>
          </DialogHeader>
          {editing ? (
            <PizzaForm
              key={editing.id}
              initial={{
                itemName: editing.itemName,
                category: editing.category,
                description: editing.description,
                price: editing.price,
                location: editing.location,
                images: editing.images,
                featured: editing.featured,
              }}
              submitting={saving}
              submitLabel="Save changes"
              onSubmit={async (values) => {
                if (saving) return;
                setSaving(true);
                try {
                  await updatePizza(editing.id, values);
                  toast.success("Pizza updated", { description: `${values.itemName} was saved.` });
                  setEditing(null);
                  load();
                } catch (e) {
                  toast.danger("Couldn't update the pizza", {
                    description: e instanceof ApiError ? e.message : "Please try again.",
                  });
                } finally {
                  setSaving(false);
                }
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this pizza?"
        message={`${deleting?.itemName ?? "This pizza"} will be removed from your menu permanently. This can't be undone.`}
        confirmLabel="Delete"
        destructive
        busy={deleteBusy}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}

export default function MyMenuPage() {
  return (
    <RoleGuard allow={["vendor"]}>
      <MyMenuContent />
    </RoleGuard>
  );
}
