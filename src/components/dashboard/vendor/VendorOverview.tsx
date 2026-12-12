"use client";

/** Vendor overview: menu/order stats, subscription status, recent pizzas. */

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, CircleCheck, ClipboardList, CreditCard, Pizza, PlusCircle, Timer } from "lucide-react";
import { ApiError } from "@/lib/menu-api";
import {
  fetchMyPizzas,
  fetchVendorStats,
  type DashboardPizza,
  type VendorStats,
} from "@/lib/dashboard-api";
import DashboardPageHeader from "../DashboardPageHeader";
import DashboardStatCard from "../DashboardStatCard";
import StatusBadge from "../StatusBadge";
import EmptyState from "../EmptyState";
import ErrorState from "../ErrorState";
import LoadingState from "../LoadingState";
import { useDashboardUser } from "../dashboard-user";

type SectionStatus = "loading" | "error" | "ready";

interface TrackedStatus {
  key: string;
  status: Exclude<SectionStatus, "loading">;
}

const formatMoney = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 }).format(n);

export default function VendorOverview() {
  const user = useDashboardUser();

  const [stats, setStats] = useState<VendorStats | null>(null);
  const [statsState, setStatsState] = useState<TrackedStatus>({ key: "", status: "ready" });
  const [statsError, setStatsError] = useState("");
  const [statsRetry, setStatsRetry] = useState(0);
  const statsKey = `${user.id}|${statsRetry}`;
  const statsStatus: SectionStatus = statsState.key === statsKey ? statsState.status : "loading";

  const [pizzas, setPizzas] = useState<DashboardPizza[]>([]);
  const [pizzasState, setPizzasState] = useState<TrackedStatus>({ key: "", status: "ready" });
  const [pizzasError, setPizzasError] = useState("");
  const [pizzasRetry, setPizzasRetry] = useState(0);
  const pizzasKey = `${user.id}|${pizzasRetry}`;
  const pizzasStatus: SectionStatus = pizzasState.key === pizzasKey ? pizzasState.status : "loading";

  useEffect(() => {
    const ac = new AbortController();
    fetchVendorStats(user.id)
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
    fetchMyPizzas(user.id, { limit: 5 })
      .then((r) => {
        if (ac.signal.aborted) return;
        setPizzas(r.items);
        setPizzasState({ key: pizzasKey, status: "ready" });
      })
      .catch((e: unknown) => {
        if (ac.signal.aborted || (e as Error).name === "AbortError") return;
        setPizzasError(e instanceof ApiError ? e.message : "Couldn't load your menu.");
        setPizzasState({ key: pizzasKey, status: "error" });
      });
    return () => ac.abort();
  }, [user.id, pizzasKey]);

  const pendingCount = pizzas.filter((p) => p.status === "pending").length;

  return (
    <>
      <DashboardPageHeader
        title="Vendor Overview"
        description={`Welcome back, ${user.name.split(" ")[0]}. Here's how your pizzeria is doing.`}
        action={
          <Link
            href="/dashboard/add-pizza"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <PlusCircle className="size-4" aria-hidden="true" /> Add Pizza
          </Link>
        }
      />

      {statsStatus === "loading" ? (
        <LoadingState label="Loading your statistics…" />
      ) : statsStatus === "error" ? (
        <ErrorState title="Couldn't load statistics" message={statsError} onRetry={() => setStatsRetry((n) => n + 1)} />
      ) : stats ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <DashboardStatCard label="Menu Items" value={stats.totalPizzas} icon={Pizza} tone="primary" index={0} />
          <DashboardStatCard label="Active Pizzas" value={stats.activePizzas} icon={CircleCheck} tone="success" index={1} />
          <DashboardStatCard label="Pending Orders" value={stats.pendingOrders} icon={Timer} tone="warning" index={2} hint="Waiting for your response" />
          <DashboardStatCard label="Accepted Orders" value={stats.acceptedOrders} icon={ClipboardList} tone="secondary" index={3} />
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* Recent menu items */}
        <section className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-foreground">Recent Menu Items</h2>
            <Link
              href="/dashboard/my-menu"
              className="inline-flex items-center gap-1 text-sm font-bold text-primary transition-colors hover:text-primary-hover"
            >
              Manage menu <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          {pizzasStatus === "loading" ? (
            <div className="mt-4">
              <LoadingState label="Loading your menu…" className="min-h-32 border-0 bg-transparent p-4" />
            </div>
          ) : pizzasStatus === "error" ? (
            <div className="mt-4">
              <ErrorState title="Couldn't load your menu" message={pizzasError} onRetry={() => setPizzasRetry((n) => n + 1)} />
            </div>
          ) : pizzas.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={Pizza}
                title="No menu items yet"
                description="Add your first pizza — it stays pending until an admin approves it."
                action={
                  <Link
                    href="/dashboard/add-pizza"
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-white transition-colors hover:bg-primary-hover"
                  >
                    <PlusCircle className="size-4" aria-hidden="true" /> Add Pizza
                  </Link>
                }
              />
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {pizzas.map((pizza, i) => (
                <motion.li
                  key={pizza.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.05 }}
                  className="flex items-center gap-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold text-foreground">{pizza.itemName}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {pizza.category || "Uncategorized"} · {formatMoney(pizza.price)}
                    </p>
                  </div>
                  <StatusBadge status={pizza.status} />
                </motion.li>
              ))}
            </ul>
          )}
        </section>

        {/* Subscription + pending notice */}
        <div className="space-y-6">
          {stats && stats.subscriptionPlan === "free" && pendingCount > 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="rounded-2xl border border-[#EAB308]/40 bg-[#EAB308]/5 p-5"
            >
              <div className="flex items-center gap-2 text-[#A16207]">
                <Timer className="size-4" aria-hidden="true" />
                <h2 className="text-sm font-extrabold uppercase tracking-wider">{pendingCount} item{pendingCount === 1 ? "" : "s"} awaiting approval</h2>
              </div>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                New submissions stay <strong>Pending</strong> until an admin reviews them. You can track the status on My Menu.
              </p>
            </motion.div>
          ) : null}

          <section className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-extrabold text-foreground">Subscription</h2>
              <StatusBadge status={stats?.subscriptionPlan ?? "free"} />
            </div>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {stats?.subscriptionPlan === "premium"
                ? "Premium: unlimited active menu items."
                : "Free plan: up to 3 active menu items."}
            </p>
            <Link
              href="/dashboard/subscription"
              className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <CreditCard className="size-4 text-primary" aria-hidden="true" /> View plan
            </Link>
          </section>
        </div>
      </div>
    </>
  );
}
