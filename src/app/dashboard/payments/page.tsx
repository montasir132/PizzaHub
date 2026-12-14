"use client";

/**
 * Admin "Payment Approvals": GET /getSubscriptionPayments lists the real
 * Stripe subscription payment records; POST /approveSubscriptionPayment,
 * POST /rejectSubscriptionPayment (cancels the Stripe subscription + revokes
 * premium) and POST /refundSubscriptionPayment (separate full refund) are the
 * ONLY ways any of that state changes — the UI never mutates approval or
 * premium locally, it refetches after the backend confirms each action.
 */

import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, Ban, CreditCard, Eye, RotateCcw } from "lucide-react";
import { toast } from "@heroui/react";
import { ApiError } from "@/lib/menu-api";
import {
  approveSubscriptionPayment,
  fetchSubscriptionPayments,
  refundSubscriptionPayment,
  rejectSubscriptionPayment,
  type ApprovalStatus,
  type SubscriptionPaymentRow,
} from "@/lib/dashboard-api";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import DashboardTable from "@/components/dashboard/DashboardTable";
import StatusBadge from "@/components/dashboard/StatusBadge";
import ConfirmDialog from "@/components/dashboard/ConfirmDialog";
import EmptyState from "@/components/dashboard/EmptyState";
import ErrorState from "@/components/dashboard/ErrorState";
import LoadingState from "@/components/dashboard/LoadingState";
import { RoleGuard } from "@/components/dashboard/dashboard-user";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const FILTER_OPTIONS: { value: "" | ApprovalStatus; label: string }[] = [
  { value: "", label: "All payments" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

const formatMoney = (amount: number | null, currency: string | null) =>
  amount === null
    ? "—"
    : new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: (currency ?? "USD").toUpperCase(),
      }).format(amount / 100);

const formatDateTime = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

const vendorLabel = (row: SubscriptionPaymentRow) => row.vendorName || row.vendorEmail || "Unknown vendor";

type PendingAction = { type: "approve" | "reject" | "refund"; row: SubscriptionPaymentRow };

function PaymentApprovalsContent() {
  const [filter, setFilter] = useState<"" | ApprovalStatus>("");
  const [retry, setRetry] = useState(0);

  const [rows, setRows] = useState<SubscriptionPaymentRow[]>([]);
  const [statusState, setStatusState] = useState<{ key: string; status: "error" | "ready" }>({ key: "", status: "ready" });
  const [errorMsg, setErrorMsg] = useState("");

  const requestKey = `${filter}|${retry}`;
  const sectionStatus: "loading" | "error" | "ready" =
    statusState.key === requestKey ? statusState.status : "loading";

  const load = useCallback(() => setRetry((n) => n + 1), []);

  useEffect(() => {
    const ac = new AbortController();
    fetchSubscriptionPayments(filter)
      .then((r) => {
        if (ac.signal.aborted) return;
        setRows(r);
        setStatusState({ key: requestKey, status: "ready" });
      })
      .catch((e: unknown) => {
        if (ac.signal.aborted || (e as Error).name === "AbortError") return;
        setErrorMsg(e instanceof ApiError ? e.message : "Couldn't load subscription payments.");
        setStatusState({ key: requestKey, status: "error" });
      });
    return () => ac.abort();
  }, [requestKey, filter]);

  /* ------------------------------ actions ------------------------------- */

  const [action, setAction] = useState<PendingAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [details, setDetails] = useState<SubscriptionPaymentRow | null>(null);

  /**
   * Runs the backend action, then refetches — the table only changes after
   * the server confirms. On failure it still refetches, because a 409 means
   * another admin already decided the payment.
   */
  async function runAction() {
    if (!action || busy) return;
    setBusy(true);
    const { type, row } = action;
    try {
      if (type === "approve") {
        await approveSubscriptionPayment(row.id);
        toast.success("Payment approved", {
          description: `Premium is now active for ${vendorLabel(row)}.`,
        });
      } else if (type === "reject") {
        await rejectSubscriptionPayment(row.id);
        toast.success("Payment rejected", {
          description: `The Stripe subscription was cancelled and premium revoked for ${vendorLabel(row)}.`,
        });
      } else {
        await refundSubscriptionPayment(row.id);
        toast.success("Refund issued", {
          description: `A full refund was created in Stripe for ${vendorLabel(row)}.`,
        });
      }
      setAction(null);
    } catch (e) {
      toast.danger(
        type === "approve" ? "Couldn't approve payment" : type === "reject" ? "Couldn't reject payment" : "Couldn't refund payment",
        { description: e instanceof ApiError ? e.message : "Please try again." }
      );
    } finally {
      setBusy(false);
      load(); // resync with the server either way
    }
  }

  /* ------------------------------- render ------------------------------- */

  const pendingCount = rows.filter((r) => r.approvalStatus === "pending").length;
  const hasFilter = filter !== "";

  return (
    <>
      <DashboardPageHeader
        title="Payment Approvals"
        description="Review vendor subscription payments — approve to activate Premium, reject to cancel the subscription, refund to return the charge."
      />

      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="relative">
          <span className="sr-only">Filter payments by approval status</span>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as "" | ApprovalStatus)}
            className="h-10 rounded-xl border border-border bg-card px-3 text-sm font-semibold text-foreground outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15"
          >
            {FILTER_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        {sectionStatus === "ready" ? (
          <p className="text-sm font-semibold text-muted-foreground" aria-live="polite">
            {rows.length} payment{rows.length === 1 ? "" : "s"}
            {pendingCount > 0 ? <span className="text-[#A16207]"> · {pendingCount} awaiting approval</span> : null}
          </p>
        ) : null}
      </div>

      {sectionStatus === "loading" ? (
        <LoadingState label="Loading payments…" />
      ) : sectionStatus === "error" ? (
        <ErrorState title="Couldn't load payments" message={errorMsg} onRetry={load} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title={hasFilter ? "No matching payments" : "No subscription payments yet"}
          description={
            hasFilter
              ? "Try a different approval-status filter."
              : "Verified Stripe checkout payments will appear here for approval."
          }
        />
      ) : (
        <DashboardTable
          headers={["Vendor", "Amount", "Payment Date", "Plan", "Payment Status", "Approval Status", "Actions"]}
          minWidth={960}
        >
          {rows.map((row) => {
            const refunding = row.refundStatus === "pending";
            const refunded = row.refundStatus === "succeeded";
            const canRefund = row.paymentStatus === "paid" && !refunded && !refunding;
            return (
              <tr key={row.id} className="transition-colors hover:bg-muted/40">
                <td className="px-4 py-3">
                  <span className="block truncate text-sm font-extrabold text-foreground">{vendorLabel(row)}</span>
                  <span className="block truncate text-xs text-muted-foreground">{row.vendorEmail ?? "—"}</span>
                </td>
                <td className="px-4 py-3 text-sm font-bold text-foreground">
                  {formatMoney(row.amountTotal, row.currency)}
                  <span className="ml-1 text-xs font-semibold uppercase text-muted-foreground">
                    {row.currency ?? ""}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-muted-foreground">{formatDateTime(row.createdAt)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={row.subscriptionPlan || "premium"} className="capitalize" />
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={row.paymentStatus ?? "unknown"} className="capitalize" />
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={row.approvalStatus} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDetails(row)}
                      aria-label={`View payment details for ${vendorLabel(row)}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <Eye className="size-3.5" aria-hidden="true" /> Details
                    </button>

                    {row.approvalStatus === "pending" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setAction({ type: "approve", row })}
                          aria-label={`Approve payment for ${vendorLabel(row)}`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-success/40 bg-success/5 px-3 text-xs font-bold text-success transition-colors hover:bg-success/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success"
                        >
                          <BadgeCheck className="size-3.5" aria-hidden="true" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => setAction({ type: "reject", row })}
                          aria-label={`Reject payment for ${vendorLabel(row)}`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-danger/40 bg-danger/5 px-3 text-xs font-bold text-danger transition-colors hover:bg-danger/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
                        >
                          <Ban className="size-3.5" aria-hidden="true" /> Reject
                        </button>
                      </>
                    ) : canRefund ? (
                      <button
                        type="button"
                        onClick={() => setAction({ type: "refund", row })}
                        aria-label={`Refund payment for ${vendorLabel(row)}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#EAB308]/50 bg-[#EAB308]/10 px-3 text-xs font-bold text-[#A16207] transition-colors hover:bg-[#EAB308]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A16207]"
                      >
                        <RotateCcw className="size-3.5" aria-hidden="true" /> Refund
                      </button>
                    ) : refunded ? (
                      <span className="text-xs font-bold text-[#A16207]">Refunded</span>
                    ) : refunding ? (
                      <span className="text-xs font-semibold text-muted-foreground">Refund in progress…</span>
                    ) : null}
                  </div>
                </td>
              </tr>
            );
          })}
        </DashboardTable>
      )}

      {/* --------------------------- confirm dialogs --------------------------- */}
      <ConfirmDialog
        open={action?.type === "approve"}
        onOpenChange={(open) => !open && !busy && setAction(null)}
        title="Approve this payment?"
        message={`Approving activates Premium for ${action ? vendorLabel(action.row) : ""} immediately. The payment is re-verified with Stripe first.`}
        confirmLabel="Approve"
        busy={busy}
        onConfirm={() => void runAction()}
      />

      <ConfirmDialog
        open={action?.type === "reject"}
        onOpenChange={(open) => !open && !busy && setAction(null)}
        title="Reject this payment?"
        message={`Rejecting cancels ${action ? vendorLabel(action.row) : "the vendor"}'s Stripe subscription (no more recurring charges), revokes Premium immediately and cannot be undone — a later approval requires a fresh checkout. No refund is issued automatically.`}
        confirmLabel="Reject & cancel"
        destructive
        busy={busy}
        onConfirm={() => void runAction()}
      />

      <ConfirmDialog
        open={action?.type === "refund"}
        onOpenChange={(open) => !open && !busy && setAction(null)}
        title="Issue a full refund?"
        message={`A full refund of ${action ? formatMoney(action.row.amountTotal, action.row.currency) : ""} will be created in Stripe for ${action ? vendorLabel(action.row) : ""}. This is separate from the approval decision and cannot be undone.`}
        confirmLabel="Refund"
        destructive
        busy={busy}
        onConfirm={() => void runAction()}
      />

      {/* ----------------------------- details ------------------------------- */}
      <Dialog open={details !== null} onOpenChange={(open) => !open && setDetails(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Payment details</DialogTitle>
            <DialogDescription>
              {details ? `${vendorLabel(details)} · ${formatDateTime(details.createdAt)}` : ""}
            </DialogDescription>
          </DialogHeader>

          {details ? (
            <dl className="grid gap-3 sm:grid-cols-2">
              <Detail label="Vendor Name" value={details.vendorName ?? "—"} />
              <Detail label="Vendor Email" value={details.vendorEmail ?? "—"} />
              <Detail label="Payment Amount" value={formatMoney(details.amountTotal, details.currency)} />
              <Detail label="Currency" value={(details.currency ?? "—").toUpperCase()} />
              <Detail label="Payment Date" value={formatDateTime(details.createdAt)} />
              <Detail label="Subscription Plan" value={details.subscriptionPlan || "premium"} />
              <Detail label="Payment Status" value={details.paymentStatus ?? "—"} />
              <Detail label="Approval Status" value={details.approvalStatus} />
              <div className="sm:col-span-2">
                <Detail label="Stripe Session ID" value={details.stripeSessionId ?? "—"} mono />
              </div>
              <div className="sm:col-span-2">
                <Detail label="Stripe Subscription ID" value={details.stripeSubscriptionId ?? "—"} mono />
              </div>
              {details.approvedAt ? <Detail label="Approved At" value={formatDateTime(details.approvedAt)} /> : null}
              {details.rejectedAt ? <Detail label="Rejected At" value={formatDateTime(details.rejectedAt)} /> : null}
              {details.rejectReason ? (
                <div className="sm:col-span-2">
                  <Detail label="Reject Reason" value={details.rejectReason} />
                </div>
              ) : null}
              {details.subscriptionCancelStatus ? (
                <Detail label="Stripe Subscription" value={details.subscriptionCancelStatus} />
              ) : null}
              {details.refundStatus ? (
                <Detail
                  label="Refund"
                  value={`${details.refundStatus}${details.refundId ? ` · ${details.refundId}` : ""}`}
                />
              ) : null}
              {details.refundedAt ? <Detail label="Refunded At" value={formatDateTime(details.refundedAt)} /> : null}
            </dl>
          ) : null}

          <DialogFooter>
            <button
              type="button"
              onClick={() => setDetails(null)}
              className="inline-flex h-10 items-center rounded-xl border border-border bg-card px-4 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Close
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Detail({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd
        className={`mt-1 break-words text-sm font-bold text-foreground ${mono ? "font-mono text-xs" : ""}`}
        title={value}
      >
        {value}
      </dd>
    </div>
  );
}

export default function PaymentApprovalsPage() {
  return (
    <RoleGuard allow={["admin"]}>
      <PaymentApprovalsContent />
    </RoleGuard>
  );
}
