"use client";

/** Customer overview: order stats, status summary, recent orders, quick actions. */

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, CircleCheck, CircleX, ClipboardList, Clock, Pizza } from "lucide-react";
import { ApiError } from "@/lib/menu-api";
import { fetchCustomerStats, fetchMyOrders, type CustomerStats, type DashboardOrder } from "@/lib/dashboard-api";
import DashboardPageHeader from "../DashboardPageHeader";
import DashboardStatCard from "../DashboardStatCard";
import StatusBadge from "../StatusBadge";
import EmptyState from "../EmptyState";
import ErrorState from "../ErrorState";
import LoadingState from "../LoadingState";
import { useDashboardUser } from "../dashboard-user";

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) : "—";

const formatMoney = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 }).format(n);

type SectionStatus = "loading" | "error" | "ready";

/** Status derived from the last completed request key (never set "loading" inside an effect). */
interface TrackedStatus {
  key: string;
  status: Exclude<SectionStatus, "loading">;
}

export default function CustomerOverview() {
  const user = useDashboardUser();

  const [stats, setStats] = useState<CustomerStats | null>(null);
  const [statsState, setStatsState] = useState<TrackedStatus>({ key: "", status: "ready" });
  const [statsError, setStatsError] = useState("");
  const [statsRetry, setStatsRetry] = useState(0);
  const statsKey = `${user.id}|${statsRetry}`;
  const statsStatus: SectionStatus = statsState.key === statsKey ? statsState.status : "loading";

  const [orders, setOrders] = useState<DashboardOrder[]>([]);
  const [ordersState, setOrdersState] = useState<TrackedStatus>({ key: "", status: "ready" });
  const [ordersError, setOrdersError] = useState("");
  const [ordersRetry, setOrdersRetry] = useState(0);
  const ordersKey = `${user.id}|${ordersRetry}`;
  const ordersStatus: SectionStatus = ordersState.key === ordersKey ? ordersState.status : "loading";

  useEffect(() => {
    const ac = new AbortController();
    fetchCustomerStats(user.id)
      .then((s) => {
        if (ac.signal.aborted) return;
        setStats(s);
        setStatsState({ key: statsKey, status: "ready" });
      })
      .catch((e: unknown) => {
        if (ac.signal.aborted || (e as Error).name === "AbortError") return;
        setStatsError(e instanceof ApiError ? e.message : "Couldn't load your statistics.");
        setStatsState({ key: statsKey, status: "error" });
      });
    return () => ac.abort();
  }, [user.id, statsKey]);

  useEffect(() => {
    const ac = new AbortController();
    fetchMyOrders(user.id)
      .then((list) => {
        if (ac.signal.aborted) return;
        setOrders(list);
        setOrdersState({ key: ordersKey, status: "ready" });
      })
      .catch((e: unknown) => {
        if (ac.signal.aborted || (e as Error).name === "AbortError") return;
        setOrdersError(e instanceof ApiError ? e.message : "Couldn't load your orders.");
        setOrdersState({ key: ordersKey, status: "error" });
      });
    return () => ac.abort();
  }, [user.id, ordersKey]);

  const recent = orders.slice(0, 5);
  const cancelled = stats ? Math.max(0, stats.totalOrders - stats.pendingOrders - stats.acceptedOrders - stats.rejectedOrders) : 0;
  const summaryTotal = stats?.totalOrders ?? 0;
  const summary = stats
    ? [
        { key: "pending", label: "Pending", count: stats.pendingOrders, bar: "bg-[#EAB308]", dot: "bg-[#EAB308]" },
        { key: "accepted", label: "Accepted", count: stats.acceptedOrders, bar: "bg-success", dot: "bg-success" },
        { key: "rejected", label: "Rejected", count: stats.rejectedOrders, bar: "bg-danger", dot: "bg-danger" },
        { key: "cancelled", label: "Cancelled", count: cancelled, bar: "bg-muted-foreground/40", dot: "bg-muted-foreground/40" },
      ]
    : [];

  return (
    <>
      <DashboardPageHeader
        title="Customer Overview"
        description={`Welcome back, ${user.name.split(" ")[0]}. Here's what's happening with your orders.`}
        action={
          <Link
            href="/menu"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Pizza className="size-4 text-primary" aria-hidden="true" /> Browse Menu
          </Link>
        }
      />

      {/* Statistics */}
      {statsStatus === "loading" ? (
        <LoadingState label="Loading your statistics…" />
      ) : statsStatus === "error" ? (
        <ErrorState title="Couldn't load statistics" message={statsError} onRetry={() => setStatsRetry((n) => n + 1)} />
      ) : stats ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <DashboardStatCard label="Total Orders" value={stats.totalOrders} icon={ClipboardList} tone="primary" index={0} />
          <DashboardStatCard label="Pending Orders" value={stats.pendingOrders} icon={Clock} tone="warning" index={1} />
          <DashboardStatCard label="Accepted Orders" value={stats.acceptedOrders} icon={CircleCheck} tone="success" index={2} />
          <DashboardStatCard label="Rejected Orders" value={stats.rejectedOrders} icon={CircleX} tone="danger" index={3} />
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        {/* Order status summary */}
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-base font-extrabold text-foreground">Order Status Summary</h2>
          {statsStatus !== "ready" || !stats ? (
            <div className="mt-4">
              <LoadingState label="…" className="min-h-24 border-0 bg-transparent p-4" />
            </div>
          ) : summaryTotal === 0 ? (
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              No orders yet — your status breakdown will appear after your first order.
            </p>
          ) : (
            <>
              <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-muted" role="img" aria-label="Order status distribution">
                {summary.map((s) =>
                  s.count > 0 ? (
                    <motion.span
                      key={s.key}
                      initial={{ width: 0 }}
                      animate={{ width: `${(s.count / summaryTotal) * 100}%` }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                      className={s.bar}
                    />
                  ) : null
                )}
              </div>
              <ul className="mt-4 space-y-2.5">
                {summary.map((s) => (
                  <li key={s.key} className="flex items-center gap-2.5 text-sm">
                    <span className={`size-2.5 shrink-0 rounded-full ${s.dot}`} aria-hidden="true" />
                    <span className="font-semibold text-foreground">{s.label}</span>
                    <span className="ml-auto font-extrabold text-foreground">{s.count}</span>
                    <span className="w-10 text-right text-xs text-muted-foreground">
                      {summaryTotal ? Math.round((s.count / summaryTotal) * 100) : 0}%
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        {/* Recent orders */}
        <section className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-foreground">Recent Orders</h2>
            {orders.length > 0 ? (
              <Link
                href="/dashboard/my-orders"
                className="inline-flex items-center gap-1 text-sm font-bold text-primary transition-colors hover:text-primary-hover"
              >
                View all <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            ) : null}
          </div>

          {ordersStatus === "loading" ? (
            <div className="mt-4">
              <LoadingState label="Loading orders…" className="min-h-32 border-0 bg-transparent p-4" />
            </div>
          ) : ordersStatus === "error" ? (
            <div className="mt-4">
              <ErrorState title="Couldn't load orders" message={ordersError} onRetry={() => setOrdersRetry((n) => n + 1)} />
            </div>
          ) : recent.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={Pizza}
                title="No orders yet"
                description="When you order a pizza, it will show up here."
                action={
                  <Link
                    href="/menu"
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-white transition-colors hover:bg-primary-hover"
                  >
                    Browse Menu
                  </Link>
                }
              />
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {recent.map((order) => (
                <li key={order.id} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold text-foreground">{order.itemName}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatDate(order.createdAt)} · {formatMoney(order.price * order.quantity)}
                    </p>
                  </div>
                  <StatusBadge status={order.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
