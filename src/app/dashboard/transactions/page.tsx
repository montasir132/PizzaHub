"use client";

/**
 * Admin "Transactions": read-only list from GET /getTransactions.
 * The server only ever writes transaction records from a future verified
 * payment flow, so an empty list is the expected state today — the page
 * shows real data when records exist and never invents any.
 */

import { useEffect, useState } from "react";
import { ArrowDownLeft, Wallet } from "lucide-react";
import { ApiError } from "@/lib/menu-api";
import { fetchTransactions, type TransactionRow } from "@/lib/dashboard-api";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import DashboardTable from "@/components/dashboard/DashboardTable";
import StatusBadge from "@/components/dashboard/StatusBadge";
import EmptyState from "@/components/dashboard/EmptyState";
import ErrorState from "@/components/dashboard/ErrorState";
import LoadingState from "@/components/dashboard/LoadingState";
import { RoleGuard, useDashboardUser } from "@/components/dashboard/dashboard-user";

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) : "—";

const formatTime = (iso: string | null) =>
  iso ? new Date(iso).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) : "";

const formatMoney = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

function TransactionsContent() {
  const user = useDashboardUser();

  const [rows, setRows] = useState<TransactionRow[]>([]);
  const [statusState, setStatusState] = useState<{ key: string; status: "error" | "ready" }>({ key: "", status: "ready" });
  const [errorMsg, setErrorMsg] = useState("");
  const [retry, setRetry] = useState(0);

  const requestKey = `${user.id}|${retry}`;
  const sectionStatus: "loading" | "error" | "ready" =
    statusState.key === requestKey ? statusState.status : "loading";

  useEffect(() => {
    const ac = new AbortController();
    fetchTransactions()
      .then((list) => {
        if (ac.signal.aborted) return;
        setRows(list);
        setStatusState({ key: requestKey, status: "ready" });
      })
      .catch((e: unknown) => {
        if (ac.signal.aborted || (e as Error).name === "AbortError") return;
        setErrorMsg(e instanceof ApiError ? e.message : "Couldn't load transactions.");
        setStatusState({ key: requestKey, status: "error" });
      });
    return () => ac.abort();
  }, [requestKey]);

  return (
    <>
      <DashboardPageHeader
        title="Transactions"
        description="A read-only ledger of payment records. Records appear once online payments go live."
      />

      {sectionStatus === "loading" ? (
        <LoadingState label="Loading transactions…" />
      ) : sectionStatus === "error" ? (
        <ErrorState title="Couldn't load transactions" message={errorMsg} onRetry={() => setRetry((n) => n + 1)} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No transactions yet"
          description="Payments are not enabled on the platform yet, so there is nothing to show. Real records will appear here automatically — this page never shows sample data."
        />
      ) : (
        <DashboardTable headers={["Transaction", "Vendor", "Amount", "Status", "Date"]} minWidth={720}>
          {rows.map((row) => (
            <tr key={row.id} className="transition-colors hover:bg-muted/40">
              <td className="px-4 py-3">
                <span className="flex items-center gap-2 text-sm font-extrabold text-foreground">
                  <span className="grid size-8 place-items-center rounded-lg bg-pink-light text-primary">
                    <ArrowDownLeft className="size-4" aria-hidden="true" />
                  </span>
                  {row.kind || "Payment"}
                </span>
                <span className="mt-0.5 block pl-10 text-xs text-muted-foreground">#{row.id.slice(-8)}</span>
              </td>
              <td className="px-4 py-3">
                <span className="block text-sm font-bold text-foreground">{row.vendor.name || "Unknown vendor"}</span>
                <span className="block truncate text-xs text-muted-foreground">{row.vendor.email || row.vendorId}</span>
              </td>
              <td className="px-4 py-3 font-bold text-foreground">
                {typeof row.amount === "number" ? formatMoney(row.amount) : "—"}
              </td>
              <td className="px-4 py-3">
                {row.paymentStatus ? <StatusBadge status={row.paymentStatus} /> : <span className="text-sm text-muted-foreground">—</span>}
              </td>
              <td className="px-4 py-3 text-muted-foreground">
                {formatDate(row.createdAt)}
                <span className="block text-xs">{formatTime(row.createdAt)}</span>
              </td>
            </tr>
          ))}
        </DashboardTable>
      )}
    </>
  );
}

export default function TransactionsPage() {
  return (
    <RoleGuard allow={["admin"]}>
      <TransactionsContent />
    </RoleGuard>
  );
}
