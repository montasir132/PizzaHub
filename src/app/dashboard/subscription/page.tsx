"use client";

/**
 * Vendor subscription: read-only plan info from GET /getSubscription.
 * Payment is intentionally UI-only ("Coming Soon") — there is no Stripe,
 * no webhook and no fake payment flow anywhere in this build.
 */

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { BadgeCheck, Check, Clock, Lock, Sparkles, Zap } from "lucide-react";
import { ApiError } from "@/lib/menu-api";
import { fetchSubscription, type SubscriptionInfo } from "@/lib/dashboard-api";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import StatusBadge from "@/components/dashboard/StatusBadge";
import ErrorState from "@/components/dashboard/ErrorState";
import LoadingState from "@/components/dashboard/LoadingState";
import { RoleGuard, useDashboardUser } from "@/components/dashboard/dashboard-user";

const FREE_FEATURES = [
  "Up to 3 active menu items",
  "Appear on the public menu",
  "Accept customer orders",
  "Standard review queue",
];

const PREMIUM_FEATURES = [
  "Unlimited active menu items",
  "Featured pizza placements",
  "Priority review queue",
  "Dedicated support",
];

const formatExpiry = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : null;

function SubscriptionContent() {
  const user = useDashboardUser();

  const [sub, setSub] = useState<SubscriptionInfo | null>(null);
  const [statusState, setStatusState] = useState<{ key: string; status: "error" | "ready" }>({ key: "", status: "ready" });
  const [errorMsg, setErrorMsg] = useState("");
  const [retry, setRetry] = useState(0);

  const requestKey = `${user.id}|${retry}`;
  const sectionStatus: "loading" | "error" | "ready" =
    statusState.key === requestKey ? statusState.status : "loading";

  useEffect(() => {
    const ac = new AbortController();
    fetchSubscription(user.id)
      .then((s) => {
        if (ac.signal.aborted) return;
        setSub(s);
        setStatusState({ key: requestKey, status: "ready" });
      })
      .catch((e: unknown) => {
        if (ac.signal.aborted || (e as Error).name === "AbortError") return;
        setErrorMsg(e instanceof ApiError ? e.message : "Couldn't load your subscription.");
        setStatusState({ key: requestKey, status: "error" });
      });
    return () => ac.abort();
  }, [user.id, requestKey]);

  if (sectionStatus === "loading") return <LoadingState label="Loading your subscription…" />;
  if (sectionStatus === "error" || !sub) {
    return (
      <ErrorState
        title="Couldn't load your subscription"
        message={errorMsg}
        onRetry={() => setRetry((n) => n + 1)}
      />
    );
  }

  const isPremium = sub.plan === "premium";

  return (
    <>
      <DashboardPageHeader
        title="Subscription"
        description="Your current plan and what's coming next."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        {/* Current plan */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className={`rounded-2xl border bg-card p-6 ${
            isPremium ? "border-secondary/50 shadow-(--shadow)" : "border-border"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className={`grid size-12 place-items-center rounded-xl ${
                  isPremium ? "bg-secondary/10 text-secondary" : "bg-pink-light text-primary"
                }`}
              >
                {isPremium ? <BadgeCheck className="size-6" aria-hidden="true" /> : <Zap className="size-6" aria-hidden="true" />}
              </span>
              <div>
                <p className="text-lg font-extrabold text-foreground">
                  {isPremium ? "Premium" : "Free"} Plan
                </p>
                <p className="text-sm text-muted-foreground">{sub.vendorName || user.name}</p>
              </div>
            </div>
            <StatusBadge status={sub.plan} />
          </div>

          <ul className="mt-5 space-y-2.5">
            {(isPremium ? PREMIUM_FEATURES : FREE_FEATURES).map((feature) => (
              <li key={feature} className="flex items-start gap-2.5 text-sm leading-6 text-foreground">
                <Check className="mt-1 size-4 shrink-0 text-success" aria-hidden="true" />
                {feature}
              </li>
            ))}
          </ul>

          {isPremium && sub.expiresAt ? (
            <p className="mt-5 rounded-xl bg-muted/60 px-4 py-3 text-sm text-muted-foreground">
              Renews on <strong className="text-foreground">{formatExpiry(sub.expiresAt)}</strong>
            </p>
          ) : !isPremium && sub.maxActiveMenuItems !== null ? (
            <p className="mt-5 rounded-xl bg-muted/60 px-4 py-3 text-sm text-muted-foreground">
              You can have up to <strong className="text-foreground">{sub.maxActiveMenuItems}</strong> active menu
              items on the free plan.
            </p>
          ) : null}
        </motion.section>

        {/* Upgrade — UI only */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut", delay: 0.08 }}
          className="h-fit rounded-2xl border border-dashed border-border bg-card p-6"
        >
          <div className="flex items-center gap-2">
            <Sparkles className="size-5 text-secondary" aria-hidden="true" />
            <h2 className="text-base font-extrabold text-foreground">Premium</h2>
            <span className="ml-auto inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
              <Clock className="size-3" aria-hidden="true" /> Coming Soon
            </span>
          </div>

          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Unlimited menu items, featured placements and priority review. Online payment is not enabled yet — when it
            launches, upgrading will take a single click from this page.
          </p>

          <button
            type="button"
            disabled
            aria-disabled="true"
            title="Payments are coming soon"
            className="mt-5 inline-flex h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white opacity-60"
          >
            <Lock className="size-4" aria-hidden="true" /> Upgrade — Coming Soon
          </button>

          <p className="mt-3 text-center text-xs text-muted-foreground">
            No payment will be processed.
          </p>
        </motion.section>
      </div>
    </>
  );
}

export default function SubscriptionPage() {
  return (
    <RoleGuard allow={["vendor"]}>
      <SubscriptionContent />
    </RoleGuard>
  );
}
