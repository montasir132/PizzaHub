"use client";

/**
 * Customer "My Orders": pizza image, name, qty, price, delivery date, status,
 * details dialog (GET /getOrderDetails) and cancel for pending orders only.
 * The navbar search slot filters this list client-side.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Ban, Eye, Pizza, Search } from "lucide-react";
import { toast } from "@heroui/react";
import { ApiError, fetchPizzaDetails } from "@/lib/menu-api";
import {
  cancelOrder,
  fetchMyOrders,
  fetchOrderDetails,
  type DashboardOrder,
  type OrderStatus,
} from "@/lib/dashboard-api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import DashboardTable from "@/components/dashboard/DashboardTable";
import StatusBadge from "@/components/dashboard/StatusBadge";
import ConfirmDialog from "@/components/dashboard/ConfirmDialog";
import EmptyState from "@/components/dashboard/EmptyState";
import ErrorState from "@/components/dashboard/ErrorState";
import LoadingState from "@/components/dashboard/LoadingState";
import { RoleGuard, useDashboardSearch, useDashboardUser } from "@/components/dashboard/dashboard-user";
import { PizzaImage } from "@/components/menu/PizzaCard";

const STATUS_OPTIONS: Array<{ value: "" | OrderStatus; label: string }> = [
  { value: "", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "accepted", label: "Accepted" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
];

const formatDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })
    : "—";

const formatMoney = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 }).format(n);

function MyOrdersContent() {
  const user = useDashboardUser();
  const search = useDashboardSearch("Search my orders…");

  const [orders, setOrders] = useState<DashboardOrder[]>([]);
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [statusState, setStatusState] = useState<{ key: string; status: "error" | "ready" }>({ key: "", status: "ready" });
  const [errorMsg, setErrorMsg] = useState("");
  const [retry, setRetry] = useState(0);

  // "loading" is derived while the tracked status belongs to an older request
  // (never setState synchronously inside the effect).
  const requestKey = `${user.id}|${status}|${retry}`;
  const sectionStatus: "loading" | "error" | "ready" =
    statusState.key === requestKey ? statusState.status : "loading";

  // Pizza images live on the pizza document, not the order — fetch them once
  // per unique menu item (failures cache as null so we never refetch).
  const [imageMap, setImageMap] = useState<Record<string, string | null>>({});

  const load = useCallback(() => setRetry((n) => n + 1), []);

  useEffect(() => {
    const ac = new AbortController();
    fetchMyOrders(user.id, status)
      .then((list) => {
        if (ac.signal.aborted) return;
        setOrders(list);
        setStatusState({ key: requestKey, status: "ready" });
      })
      .catch((e: unknown) => {
        if (ac.signal.aborted || (e as Error).name === "AbortError") return;
        setErrorMsg(e instanceof ApiError ? e.message : "Couldn't load your orders.");
        setStatusState({ key: requestKey, status: "error" });
      });
    return () => ac.abort();
  }, [user.id, status, requestKey]);

  useEffect(() => {
    const ids = [...new Set(orders.map((o) => o.menuItemId))].filter((id) => id && !(id in imageMap));
    if (ids.length === 0) return;
    const ac = new AbortController();
    Promise.all(
      ids.map((id) =>
        fetchPizzaDetails(id, ac.signal)
          .then((p) => [id, p.image] as const)
          .catch(() => [id, null] as const)
      )
    ).then((entries) => {
      if (!ac.signal.aborted) setImageMap((prev) => ({ ...prev, ...Object.fromEntries(entries) }));
    });
    return () => ac.abort();
    // imageMap intentionally omitted: effect runs when the order list changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter((o) => o.itemName.toLowerCase().includes(q));
  }, [orders, search]);

  /* ------------------------------ cancel flow ----------------------------- */

  const [cancelTarget, setCancelTarget] = useState<DashboardOrder | null>(null);
  const [cancelling, setCancelling] = useState(false);

  async function confirmCancel() {
    if (!cancelTarget || cancelling) return;
    setCancelling(true);
    try {
      await cancelOrder(cancelTarget.id);
      toast.success("Order cancelled", { description: `${cancelTarget.itemName} was cancelled.` });
      setCancelTarget(null);
      load();
    } catch (e) {
      toast.danger("Couldn't cancel the order", {
        description: e instanceof ApiError ? e.message : "Please try again.",
      });
    } finally {
      setCancelling(false);
    }
  }

  /* ----------------------------- details dialog --------------------------- */

  const [viewing, setViewing] = useState<DashboardOrder | null>(null);
  const [detailsState, setDetailsState] = useState<{
    key: string;
    order: DashboardOrder | null;
    error: string;
  }>({ key: "", order: null, error: "" });

  const viewingId = viewing?.id ?? "";
  // Stale-key → derived "loading": never setState synchronously in the effect.
  const details = detailsState.key === viewingId ? detailsState.order : null;
  const detailsError = detailsState.key === viewingId ? detailsState.error : "";

  useEffect(() => {
    if (!viewingId) return;
    const ac = new AbortController();
    fetchOrderDetails(viewingId)
      .then((order) => {
        if (!ac.signal.aborted) setDetailsState({ key: viewingId, order, error: "" });
      })
      .catch((e: unknown) => {
        if (ac.signal.aborted || (e as Error).name === "AbortError") return;
        setDetailsState({
          key: viewingId,
          order: null,
          error: e instanceof ApiError ? e.message : "Couldn't load order details.",
        });
      });
    return () => ac.abort();
  }, [viewingId]);

  const detail = details ?? viewing;

  return (
    <>
      <DashboardPageHeader
        title="My Orders"
        description="Track your orders and cancel any that are still pending."
        action={
          <Link
            href="/menu"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Pizza className="size-4" aria-hidden="true" /> Order More
          </Link>
        }
      />

      {/* Toolbar: status filter + result count */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="relative">
          <span className="sr-only">Filter orders by status</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as OrderStatus | "")}
            className="h-10 rounded-xl border border-border bg-card px-3 text-sm font-semibold text-foreground outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15"
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        {sectionStatus === "ready" ? (
          <p className="text-sm font-semibold text-muted-foreground" aria-live="polite">
            {visible.length} order{visible.length === 1 ? "" : "s"}
          </p>
        ) : null}
        {search.trim() && visible.length === 0 ? (
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
            <Search className="size-4" aria-hidden="true" /> No matches for “{search.trim()}”
          </p>
        ) : null}
      </div>

      {sectionStatus === "loading" ? (
        <LoadingState label="Loading your orders…" />
      ) : sectionStatus === "error" ? (
        <ErrorState title="Couldn't load your orders" message={errorMsg} onRetry={load} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Pizza}
          title="No orders yet"
          description="You haven't placed any orders. Pick a pizza from the menu to get started."
          action={
            <Link
              href="/menu"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-white transition-colors hover:bg-primary-hover"
            >
              Browse Menu
            </Link>
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState icon={Search} title="No matching orders" description="Try a different search term or status filter." />
      ) : (
        <DashboardTable headers={["Pizza", "Quantity", "Price", "Delivery date", "Status", "Actions"]}>
          {visible.map((order) => (
            <tr key={order.id} className="transition-colors hover:bg-muted/40">
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <PizzaImage
                    src={imageMap[order.menuItemId] ?? null}
                    alt={order.itemName}
                    className="size-10 shrink-0 rounded-lg"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-extrabold text-foreground">{order.itemName}</span>
                    <span className="block text-xs text-muted-foreground">{formatMoney(order.price)} each</span>
                  </span>
                </div>
              </td>
              <td className="px-4 py-3 font-bold text-foreground">{order.quantity}</td>
              <td className="px-4 py-3 font-bold text-foreground">{formatMoney(order.price * order.quantity)}</td>
              <td className="px-4 py-3 text-muted-foreground">{formatDate(order.deliveryDate)}</td>
              <td className="px-4 py-3">
                <StatusBadge status={order.status} />
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setViewing(order)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <Eye className="size-3.5" aria-hidden="true" /> View
                  </button>
                  {order.status === "pending" ? (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(order)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-danger/40 bg-danger/5 px-3 text-xs font-bold text-danger transition-colors hover:bg-danger/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
                    >
                      <Ban className="size-3.5" aria-hidden="true" /> Cancel
                    </button>
                  ) : null}
                </div>
              </td>
            </tr>
          ))}
        </DashboardTable>
      )}

      {/* Cancel confirmation */}
      <ConfirmDialog
        open={cancelTarget !== null}
        onOpenChange={(open) => !open && setCancelTarget(null)}
        title="Cancel this order?"
        message={`${cancelTarget?.itemName ?? "This order"} will be cancelled permanently. This can't be undone.`}
        confirmLabel="Cancel order"
        destructive
        busy={cancelling}
        onConfirm={() => void confirmCancel()}
      />

      {/* Order details */}
      <Dialog open={viewing !== null} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Order details</DialogTitle>
            <DialogDescription>{detail?.itemName ?? "Loading…"}</DialogDescription>
          </DialogHeader>

          {detailsError ? (
            <p className="text-sm text-danger">{detailsError}</p>
          ) : !detail ? (
            <div className="py-6">
              <LoadingState label="Loading details…" className="min-h-24 border-0 bg-transparent p-4" />
            </div>
          ) : (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div>
                <dt className="text-muted-foreground">Status</dt>
                <dd className="mt-1">
                  <StatusBadge status={detail.status} />
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Quantity</dt>
                <dd className="mt-1 font-bold text-foreground">{detail.quantity}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Unit price</dt>
                <dd className="mt-1 font-bold text-foreground">{formatMoney(detail.price)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Total</dt>
                <dd className="mt-1 font-bold text-foreground">{formatMoney(detail.price * detail.quantity)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Delivery date</dt>
                <dd className="mt-1 font-bold text-foreground">{formatDate(detail.deliveryDate)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Ordered on</dt>
                <dd className="mt-1 font-bold text-foreground">{formatDate(detail.createdAt)}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-muted-foreground">Delivery address</dt>
                <dd className="mt-1 font-bold text-foreground">{detail.deliveryAddress || "—"}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-muted-foreground">Phone</dt>
                <dd className="mt-1 font-bold text-foreground">{detail.phone || "—"}</dd>
              </div>
              {detail.note ? (
                <div className="col-span-2">
                  <dt className="text-muted-foreground">Note</dt>
                  <dd className="mt-1 font-bold text-foreground">{detail.note}</dd>
                </div>
              ) : null}
            </dl>
          )}

          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function MyOrdersPage() {
  return (
    <RoleGuard allow={["customer"]}>
      <MyOrdersContent />
    </RoleGuard>
  );
}
