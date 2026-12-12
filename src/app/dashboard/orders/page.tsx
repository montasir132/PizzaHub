"use client";

/**
 * Vendor "Customer Orders": GET /getVendorOrders (status filter server-side),
 * accept / reject actions restricted to pending orders, details dialog built
 * from the row itself (the endpoint returns full order documents).
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Eye, Search, X } from "lucide-react";
import { toast } from "@heroui/react";
import { ApiError } from "@/lib/menu-api";
import {
  fetchVendorOrders,
  updateOrderStatus,
  type DashboardOrder,
  type OrderStatus,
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
import StatusBadge from "@/components/dashboard/StatusBadge";
import ConfirmDialog from "@/components/dashboard/ConfirmDialog";
import EmptyState from "@/components/dashboard/EmptyState";
import ErrorState from "@/components/dashboard/ErrorState";
import LoadingState from "@/components/dashboard/LoadingState";
import { RoleGuard, useDashboardSearch, useDashboardUser } from "@/components/dashboard/dashboard-user";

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

const formatTime = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
    : "";

const formatMoney = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 }).format(n);

function VendorOrdersContent() {
  const user = useDashboardUser();
  const search = useDashboardSearch("Search orders…");

  const [orders, setOrders] = useState<DashboardOrder[]>([]);
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [statusState, setStatusState] = useState<{ key: string; status: "error" | "ready" }>({ key: "", status: "ready" });
  const [errorMsg, setErrorMsg] = useState("");
  const [retry, setRetry] = useState(0);

  const requestKey = `${user.id}|${status}|${retry}`;
  const sectionStatus: "loading" | "error" | "ready" =
    statusState.key === requestKey ? statusState.status : "loading";

  useEffect(() => {
    const ac = new AbortController();
    fetchVendorOrders(user.id, status)
      .then((list) => {
        if (ac.signal.aborted) return;
        setOrders(list);
        setStatusState({ key: requestKey, status: "ready" });
      })
      .catch((e: unknown) => {
        if (ac.signal.aborted || (e as Error).name === "AbortError") return;
        setErrorMsg(e instanceof ApiError ? e.message : "Couldn't load orders.");
        setStatusState({ key: requestKey, status: "error" });
      });
    return () => ac.abort();
  }, [user.id, status, requestKey]);

  const load = useCallback(() => setRetry((n) => n + 1), []);

  // Orders arrive unpaginated — filter the loaded list client-side.
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.itemName.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.deliveryAddress.toLowerCase().includes(q)
    );
  }, [orders, search]);

  /* ------------------------------ accept/reject --------------------------- */

  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<DashboardOrder | null>(null);

  async function applyStatus(order: DashboardOrder, next: "accepted" | "rejected") {
    if (busyId) return;
    setBusyId(order.id);
    try {
      await updateOrderStatus(order.id, next);
      toast.success(next === "accepted" ? "Order accepted" : "Order rejected", {
        description: `${order.itemName} · ${order.customerName}`,
      });
      setRejectTarget(null);
      load();
    } catch (e) {
      toast.danger(`Couldn't ${next === "accepted" ? "accept" : "reject"} the order`, {
        description: e instanceof ApiError ? e.message : "Please try again.",
      });
    } finally {
      setBusyId(null);
    }
  }

  /* ------------------------------ details -------------------------------- */

  const [viewing, setViewing] = useState<DashboardOrder | null>(null);

  const pendingCount = orders.filter((o) => o.status === "pending").length;

  return (
    <>
      <DashboardPageHeader
        title="Customer Orders"
        description="Accept or reject incoming orders — only pending orders can be actioned."
      />

      {/* Toolbar */}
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
            {pendingCount > 0 && status !== "accepted" && status !== "rejected" && status !== "cancelled"
              ? ` · ${pendingCount} pending`
              : ""}
          </p>
        ) : null}
        {search.trim() && sectionStatus === "ready" && visible.length === 0 ? (
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
            <Search className="size-4" aria-hidden="true" /> No matches for “{search.trim()}”
          </p>
        ) : null}
      </div>

      {sectionStatus === "loading" ? (
        <LoadingState label="Loading orders…" />
      ) : sectionStatus === "error" ? (
        <ErrorState title="Couldn't load orders" message={errorMsg} onRetry={load} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No orders yet"
          description="When a customer orders your pizza, it will show up here."
        />
      ) : visible.length === 0 ? (
        <EmptyState icon={Search} title="No matching orders" description="Try a different search term or status filter." />
      ) : (
        <DashboardTable headers={["Customer", "Pizza", "Total", "Placed", "Status", "Actions"]}>
          {visible.map((order) => (
            <tr key={order.id} className="transition-colors hover:bg-muted/40">
              <td className="px-4 py-3">
                <span className="block text-sm font-extrabold text-foreground">{order.customerName || "Customer"}</span>
                <span className="block text-xs text-muted-foreground">{order.phone}</span>
              </td>
              <td className="px-4 py-3">
                <span className="block text-sm font-bold text-foreground">{order.itemName}</span>
                <span className="block text-xs text-muted-foreground">
                  {order.quantity} × {formatMoney(order.price)}
                </span>
              </td>
              <td className="px-4 py-3 font-bold text-foreground">{formatMoney(order.price * order.quantity)}</td>
              <td className="px-4 py-3 text-muted-foreground">
                {formatDate(order.createdAt)}
                <span className="block text-xs">{formatTime(order.createdAt)}</span>
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={order.status} />
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setViewing(order)}
                    aria-label={`View order for ${order.customerName}`}
                    className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <Eye className="size-4" aria-hidden="true" />
                  </button>
                  {order.status === "pending" ? (
                    <>
                      <button
                        type="button"
                        onClick={() => void applyStatus(order, "accepted")}
                        disabled={busyId !== null}
                        aria-label={`Accept order for ${order.customerName}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-success/40 bg-success/5 px-3 text-xs font-bold text-success transition-colors hover:bg-success/10 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success"
                      >
                        <Check className="size-3.5" aria-hidden="true" /> Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectTarget(order)}
                        disabled={busyId !== null}
                        aria-label={`Reject order for ${order.customerName}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-danger/40 bg-danger/5 px-3 text-xs font-bold text-danger transition-colors hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
                      >
                        <X className="size-3.5" aria-hidden="true" /> Reject
                      </button>
                    </>
                  ) : null}
                </div>
              </td>
            </tr>
          ))}
        </DashboardTable>
      )}

      {/* Reject confirmation */}
      <ConfirmDialog
        open={rejectTarget !== null}
        onOpenChange={(open) => !open && setRejectTarget(null)}
        title="Reject this order?"
        message={`${rejectTarget?.customerName ?? "The customer"}'s order for ${rejectTarget?.itemName ?? "this pizza"} will be rejected. They'll see the new status in their orders.`}
        confirmLabel="Reject order"
        destructive
        busy={busyId === rejectTarget?.id && rejectTarget !== null}
        onConfirm={() => rejectTarget && void applyStatus(rejectTarget, "rejected")}
      />

      {/* Details */}
      <Dialog open={viewing !== null} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Order details</DialogTitle>
            <DialogDescription>
              {viewing ? `${viewing.itemName} · ${viewing.customerName}` : "Loading…"}
            </DialogDescription>
          </DialogHeader>
          {viewing ? (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div>
                <dt className="text-muted-foreground">Status</dt>
                <dd className="mt-1">
                  <StatusBadge status={viewing.status} />
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Quantity</dt>
                <dd className="mt-1 font-bold text-foreground">{viewing.quantity}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Unit price</dt>
                <dd className="mt-1 font-bold text-foreground">{formatMoney(viewing.price)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Total</dt>
                <dd className="mt-1 font-bold text-foreground">{formatMoney(viewing.price * viewing.quantity)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Delivery date</dt>
                <dd className="mt-1 font-bold text-foreground">{formatDate(viewing.deliveryDate)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Placed on</dt>
                <dd className="mt-1 font-bold text-foreground">{formatDate(viewing.createdAt)}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-muted-foreground">Delivery address</dt>
                <dd className="mt-1 font-bold text-foreground">{viewing.deliveryAddress || "—"}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-muted-foreground">Phone</dt>
                <dd className="mt-1 font-bold text-foreground">{viewing.phone || "—"}</dd>
              </div>
              {viewing.note ? (
                <div className="col-span-2">
                  <dt className="text-muted-foreground">Customer note</dt>
                  <dd className="mt-1 font-bold text-foreground">{viewing.note}</dd>
                </div>
              ) : null}
            </dl>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function VendorOrdersPage() {
  return (
    <RoleGuard allow={["vendor"]}>
      <VendorOrdersContent />
    </RoleGuard>
  );
}
