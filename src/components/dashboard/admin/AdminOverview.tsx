"use client";

/**
 * Admin overview: platform-wide statistics from GET /adminDashboardStats.
 * That route sits behind verifyAdmin — until JWT verification is configured,
 * this section renders the API's 401 message in an ErrorState (by design:
 * the UI is built now, backend auth lands later).
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, CircleCheck, Pizza, Store, Timer, Users, Wallet, ClipboardList } from "lucide-react";
import { ApiError } from "@/lib/menu-api";
import { fetchAdminStats, type AdminStats } from "@/lib/dashboard-api";
import DashboardPageHeader from "../DashboardPageHeader";
import DashboardStatCard from "../DashboardStatCard";
import ErrorState from "../ErrorState";
import LoadingState from "../LoadingState";
import { useDashboardUser } from "../dashboard-user";

type SectionStatus = "loading" | "error" | "ready";

interface TrackedStatus {
  key: string;
  status: Exclude<SectionStatus, "loading">;
}

export default function AdminOverview() {
  const user = useDashboardUser();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [statusState, setStatusState] = useState<TrackedStatus>({ key: "", status: "ready" });
  const [errorMsg, setErrorMsg] = useState("");
  const [retry, setRetry] = useState(0);

  const requestKey = `${user.id}|${retry}`;
  const status: SectionStatus = statusState.key === requestKey ? statusState.status : "loading";

  useEffect(() => {
    const ac = new AbortController();
    fetchAdminStats()
      .then((s) => {
        if (ac.signal.aborted) return;
        setStats(s);
        setStatusState({ key: requestKey, status: "ready" });
      })
      .catch((e: unknown) => {
        if (ac.signal.aborted || (e as Error).name === "AbortError") return;
        setErrorMsg(e instanceof ApiError ? e.message : "Couldn't load platform statistics.");
        setStatusState({ key: requestKey, status: "error" });
      });
    return () => ac.abort();
  }, [requestKey]);

  const pendingShare = stats && stats.totalPizzas > 0 ? Math.round((stats.pendingPizzas / stats.totalPizzas) * 100) : 0;

  return (
    <>
      <DashboardPageHeader
        title="Admin Overview"
        description={`Welcome back, ${user.name.split(" ")[0]}. Platform-wide numbers at a glance.`}
        action={
          <Link
            href="/dashboard/manage-menu"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Timer className="size-4" aria-hidden="true" /> Review queue
          </Link>
        }
      />

      {status === "loading" ? (
        <LoadingState label="Loading platform statistics…" />
      ) : status === "error" || !stats ? (
        <ErrorState
          title="Couldn't load statistics"
          message={errorMsg || "The admin statistics endpoint is unavailable."}
          onRetry={() => setRetry((n) => n + 1)}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <DashboardStatCard label="Total Users" value={stats.totalUsers} icon={Users} tone="primary" index={0} />
            <DashboardStatCard label="Vendors" value={stats.totalVendors} icon={Store} tone="secondary" index={1} />
            <DashboardStatCard label="Customers" value={stats.totalCustomers} icon={ClipboardList} tone="muted" index={2} />
            <DashboardStatCard label="Menu Items" value={stats.totalPizzas} icon={Pizza} tone="primary" index={3} />
            <DashboardStatCard label="Pending Reviews" value={stats.pendingPizzas} icon={Timer} tone="warning" index={4} hint={pendingShare > 0 ? `${pendingShare}% of the menu` : "Queue is clear"} />
            <DashboardStatCard label="Transactions" value={stats.totalTransactions} icon={Wallet} tone="success" index={5} />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            {/* Review queue callout */}
            <motion.section
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.1 }}
              className="rounded-2xl border border-border bg-card p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-extrabold text-foreground">Review Queue</h2>
                <Link
                  href="/dashboard/manage-menu"
                  className="inline-flex items-center gap-1 text-sm font-bold text-primary transition-colors hover:text-primary-hover"
                >
                  Manage menu <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
              {stats.pendingPizzas > 0 ? (
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  <strong className="text-foreground">{stats.pendingPizzas} pizza{stats.pendingPizzas === 1 ? "" : "s"}</strong>{" "}
                  are waiting for approval. Approve or reject them from Manage Menu — vendors see the result on their
                  My Menu page.
                </p>
              ) : (
                <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                  <CircleCheck className="size-4 text-success" aria-hidden="true" /> Nothing is waiting for review.
                </div>
              )}
            </motion.section>

            {/* Quick links */}
            <motion.section
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.16 }}
              className="rounded-2xl border border-border bg-card p-5"
            >
              <h2 className="text-base font-extrabold text-foreground">Quick Actions</h2>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <Link
                  href="/dashboard/users"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <Users className="size-4 text-primary" aria-hidden="true" /> Manage Users
                </Link>
                <Link
                  href="/dashboard/transactions"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <Wallet className="size-4 text-primary" aria-hidden="true" /> Transactions
                </Link>
              </div>
            </motion.section>
          </div>
        </>
      )}
    </>
  );
}
