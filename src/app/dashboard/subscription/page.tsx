"use client";

/**
 * Vendor Subscription section (dashboard tab): current plan + status from
 * GET /getSubscription, the two available plans, and the "Upgrade to
 * Premium" flow which POSTs to the existing /api/checkout_sessions route
 * (Better Auth session verified server-side) and hands the browser over to
 * Stripe-hosted Checkout. Cancelling there returns here (cancel_url).
 */

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { toast } from "@heroui/react";
import { AlertCircle, BadgeCheck, Check, Clock, Loader2, Sparkles, Zap } from "lucide-react";
import { ApiError } from "@/lib/menu-api";
import { fetchSubscription, type SubscriptionInfo } from "@/lib/dashboard-api";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import StatusBadge from "@/components/dashboard/StatusBadge";
import ErrorState from "@/components/dashboard/ErrorState";
import LoadingState from "@/components/dashboard/LoadingState";
import { RoleGuard, useDashboardUser } from "@/components/dashboard/dashboard-user";

/* -------------------------------- plans ---------------------------------- */

const FREE_FEATURES = [
  "Up to 3 active pizza listings",
  "Basic Dashboard",
  "Standard Review",
];

const PREMIUM_FEATURES = [
  "Unlimited active pizza listings",
  "Featured placement",
  "Priority review",
  "Premium badge",
  "Monthly subscription",
];

/** Read-only price metadata from our own GET /api/subscription/plan route. */
interface PremiumPlan {
  priceId: string;
  amount: number;
  currency: string;
  interval: string;
  intervalCount: number;
  productName: string | null;
  active: boolean;
}

async function fetchPremiumPlan(signal?: AbortSignal): Promise<PremiumPlan> {
  const res = await fetch("/api/subscription/plan", {
    cache: "no-store",
    signal,
    headers: { Accept: "application/json" },
  });
  const json = (await res.json().catch(() => null)) as (Partial<PremiumPlan> & { error?: string }) | null;
  if (!res.ok || !json?.priceId) {
    throw new Error(typeof json?.error === "string" ? json.error : "Couldn't load the Premium price.");
  }
  return json as PremiumPlan;
}

/* ------------------------------- formatting ------------------------------ */

const formatDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
    : null;

const formatMoney = (amount: number, currency: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: currency.toUpperCase() }).format(amount / 100);

const INTERVAL_LABEL: Record<string, string> = { day: "day", week: "week", month: "month", year: "year" };

const planPriceLabel = (plan: PremiumPlan) =>
  `${formatMoney(plan.amount, plan.currency)} / ${INTERVAL_LABEL[plan.interval] ?? plan.interval}`;

const FREE_PRICE_LABEL = "$0.00 / month";

/* ------------------------------ info cell -------------------------------- */

function InfoCell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-muted/50 px-4 py-3">
      <p className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">{label}</p>
      <div className="mt-1.5 text-sm font-bold text-foreground">{children}</div>
    </div>
  );
}

/* -------------------------------- page ----------------------------------- */

function SubscriptionContent() {
  const user = useDashboardUser();

  const [sub, setSub] = useState<SubscriptionInfo | null>(null);
  const [statusState, setStatusState] = useState<{ key: string; status: "error" | "ready" }>({ key: "", status: "ready" });
  const [errorMsg, setErrorMsg] = useState("");
  const [retry, setRetry] = useState(0);

  const requestKey = `${user.id}|${retry}`;
  const sectionStatus: "loading" | "error" | "ready" =
    statusState.key === requestKey ? statusState.status : "loading";

  // null-safe so startCheckout can reference it; sub is non-null past the
  // loading/error early returns below.
  const activePremium = sub?.plan === "premium" && sub?.status === "active";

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

  /* Premium price (Stripe Price ID → our API route) — loaded in parallel. */
  const [plan, setPlan] = useState<PremiumPlan | null>(null);
  const [planState, setPlanState] = useState<{ key: string; status: "error" | "ready" }>({ key: "", status: "ready" });
  const planKey = "plan";
  const planStatus: "loading" | "error" | "ready" = planState.key === planKey ? planState.status : "loading";

  useEffect(() => {
    const ac = new AbortController();
    fetchPremiumPlan(ac.signal)
      .then((p) => {
        if (ac.signal.aborted) return;
        setPlan(p);
        setPlanState({ key: planKey, status: "ready" });
      })
      .catch((e: unknown) => {
        if (ac.signal.aborted || (e as Error).name === "AbortError") return;
        console.error("Premium price lookup failed:", e);
        setPlanState({ key: planKey, status: "error" });
      });
    return () => ac.abort();
  }, [planKey]);

  /* Checkout hand-off to Stripe. */
  const [checkouting, setCheckouting] = useState(false);

  async function startCheckout() {
    if (checkouting || activePremium) return;
    setCheckouting(true);
    try {
      const res = await fetch("/api/checkout_sessions", {
        method: "POST",
        headers: { Accept: "application/json" },
      });
      const json = (await res.json().catch(() => null)) as { url?: string; error?: string } | null;
      if (!res.ok || !json?.url) {
        throw new Error(typeof json?.error === "string" ? json.error : "Couldn't start checkout. Please try again.");
      }
      window.location.assign(json.url); // Stripe-hosted Checkout (cancel returns here)
    } catch (e) {
      toast.danger("Couldn't start checkout", {
        description: e instanceof Error ? e.message : "Please try again.",
      });
      setCheckouting(false);
    }
  }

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

  const startedAt = formatDate(sub.startedAt);
  const renewsAt = formatDate(sub.expiresAt);
  const priceLabel =
    planStatus === "loading" ? "Loading…" : planStatus === "error" || !plan ? "Unavailable" : planPriceLabel(plan);

  /**
   * Prescribed headline states, driven purely by backend data — the page
   * never derives or mutates approval itself.
   * - rejected   → Payment Rejected — Please Contact Support
   * - pending    → Payment Successful — Waiting for Admin Approval
   * - approved   → Premium Subscription Active (while the plan is usable)
   */
  const approvalBanner =
    sub.approvalStatus === "rejected"
      ? {
          text: "Payment Rejected — Please Contact Support",
          hint: "Your payment could not be approved and any Stripe subscription was cancelled. Premium stays off — contact support if you believe this was a mistake.",
          className: "border-danger/40 bg-danger/5",
          textClass: "text-danger",
          icon: <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />,
        }
      : sub.approvalStatus === "pending"
        ? {
            text: "Payment Successful — Waiting for Admin Approval",
            hint: "We received your payment. Premium activates as soon as an admin approves it — no further action is needed.",
            className: "border-[#EAB308]/40 bg-[#EAB308]/5",
            textClass: "text-[#A16207]",
            icon: <Clock className="mt-0.5 size-5 shrink-0" aria-hidden="true" />,
          }
        : sub.approvalStatus === "approved" && activePremium
          ? {
              text: "Premium Subscription Active",
              hint: renewsAt
                ? `Your plan renews on ${renewsAt}.`
                : "Unlimited listings and Premium features are unlocked.",
              className: "border-success/40 bg-success/5",
              textClass: "text-success",
              icon: <BadgeCheck className="mt-0.5 size-5 shrink-0" aria-hidden="true" />,
            }
          : null;

  return (
    <>
      <DashboardPageHeader
        title="Subscription"
        description="Your current plan, subscription status and upgrade options."
      />

      <div className="space-y-6">
        {/* ------------------------ Approval headline ------------------------ */}
        {approvalBanner ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            role="status"
            className={`flex items-start gap-3 rounded-2xl border px-5 py-4 ${approvalBanner.className}`}
          >
            <span className={approvalBanner.textClass} aria-hidden="true">
              {approvalBanner.icon}
            </span>
            <div className="min-w-0">
              <p className={`text-sm font-extrabold ${approvalBanner.textClass}`}>{approvalBanner.text}</p>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">{approvalBanner.hint}</p>
            </div>
          </motion.div>
        ) : null}

        {/* --------------------------- Current plan --------------------------- */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className={`rounded-2xl border bg-card p-6 ${
            activePremium ? "border-secondary/50 shadow-(--shadow)" : "border-border"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className={`grid size-12 place-items-center rounded-xl ${
                  activePremium ? "bg-secondary/10 text-secondary" : "bg-pink-light text-primary"
                }`}
              >
                {activePremium ? <BadgeCheck className="size-6" aria-hidden="true" /> : <Zap className="size-6" aria-hidden="true" />}
              </span>
              <div>
                <p className="text-lg font-extrabold text-foreground">
                  {sub.plan === "premium" ? "Premium" : "Free"} Plan
                </p>
                <p className="text-sm text-muted-foreground">{sub.vendorName || user.name}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={sub.plan} />
              <StatusBadge status={sub.status} />
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <InfoCell label="Monthly Price">
              {sub.plan === "premium" ? priceLabel : FREE_PRICE_LABEL}
            </InfoCell>
            <InfoCell label="Subscription Start">{startedAt ?? "—"}</InfoCell>
            <InfoCell label="Next Renewal">{renewsAt ?? "—"}</InfoCell>
            <InfoCell label="Active Listings">
              {sub.plan === "premium"
                ? "Unlimited"
                : sub.maxActiveMenuItems !== null
                  ? `Up to ${sub.maxActiveMenuItems}`
                  : "—"}
            </InfoCell>
          </div>

          {/* Payment / approval / subscription status — straight from the backend */}
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <InfoCell label="Payment Status">
              <span className="flex flex-wrap items-center gap-2">
                {sub.paymentStatus ? (
                  <StatusBadge status={sub.paymentStatus} className="capitalize" />
                ) : (
                  <span className="text-muted-foreground">No payment yet</span>
                )}
                {sub.paymentAmount !== null ? (
                  <span className="text-xs font-semibold text-muted-foreground">
                    {formatMoney(sub.paymentAmount, sub.paymentCurrency ?? "USD")}
                  </span>
                ) : null}
              </span>
            </InfoCell>
            <InfoCell label="Approval Status">
              {sub.approvalStatus ? (
                <StatusBadge status={sub.approvalStatus} />
              ) : (
                <span className="text-muted-foreground">Not requested</span>
              )}
            </InfoCell>
            <InfoCell label="Subscription Status">
              <StatusBadge status={sub.status} className="capitalize" />
            </InfoCell>
          </div>

          <ul className="mt-5 space-y-2.5">
            {(sub.plan === "premium" ? PREMIUM_FEATURES : FREE_FEATURES).map((feature) => (
              <li key={feature} className="flex items-start gap-2.5 text-sm leading-6 text-foreground">
                <Check className="mt-1 size-4 shrink-0 text-success" aria-hidden="true" />
                {feature}
              </li>
            ))}
          </ul>

          {activePremium && renewsAt ? (
            <p className="mt-5 rounded-xl bg-muted/60 px-4 py-3 text-sm text-muted-foreground">
              Renews on <strong className="text-foreground">{renewsAt}</strong>
            </p>
          ) : sub.status === "past_due" ? (
            <p className="mt-5 rounded-xl border border-[#EAB308]/40 bg-[#EAB308]/5 px-4 py-3 text-sm text-muted-foreground">
              <strong className="text-[#A16207]">Payment past due.</strong> Your Premium features stay limited until
              the subscription is settled.
            </p>
          ) : sub.status === "cancelled" ? (
            <p className="mt-5 rounded-xl bg-muted/60 px-4 py-3 text-sm text-muted-foreground">
              Your subscription is cancelled{renewsAt ? (
                <>
                  {" "}and ends on <strong className="text-foreground">{renewsAt}</strong>
                </>
              ) : null}
              .
            </p>
          ) : !activePremium && sub.maxActiveMenuItems !== null ? (
            <p className="mt-5 rounded-xl bg-muted/60 px-4 py-3 text-sm text-muted-foreground">
              You can have up to <strong className="text-foreground">{sub.maxActiveMenuItems}</strong> active pizza
              listings on the free plan.
            </p>
          ) : null}
        </motion.section>

        {/* -------------------------- Available plans ------------------------- */}
        <section>
          <h2 className="text-base font-extrabold text-foreground">Available Plans</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Pick the plan that fits your pizzeria — upgrades happen instantly through secure Stripe checkout.
          </p>

          <div className="mt-4 grid gap-6 lg:grid-cols-2">
            {/* Free */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: "easeOut", delay: 0.05 }}
              className="flex flex-col rounded-2xl border border-border bg-card p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-10 place-items-center rounded-xl bg-pink-light text-primary">
                    <Zap className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-base font-extrabold text-foreground">Free</h3>
                    <p className="text-sm text-muted-foreground">{FREE_PRICE_LABEL}</p>
                  </div>
                </div>
                {sub.plan === "free" ? <StatusBadge status="free" /> : null}
              </div>

              <ul className="mt-5 flex-1 space-y-2.5">
                {FREE_FEATURES.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 text-sm leading-6 text-foreground">
                    <Check className="mt-1 size-4 shrink-0 text-success" aria-hidden="true" />
                    {feature}
                  </li>
                ))}
              </ul>

              {sub.plan === "free" ? (
                <p className="mt-5 rounded-xl bg-muted/60 px-4 py-3 text-center text-sm font-bold text-muted-foreground">
                  Your current plan
                </p>
              ) : null}
            </motion.div>

            {/* Premium */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: "easeOut", delay: 0.12 }}
              className={`flex flex-col rounded-2xl border bg-card p-6 ${
                activePremium ? "border-secondary/50 shadow-(--shadow)" : "border-secondary/40"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-10 place-items-center rounded-xl bg-secondary/10 text-secondary">
                    <Sparkles className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-base font-extrabold text-foreground">Premium</h3>
                    <p className="text-sm text-muted-foreground">
                      {planStatus === "loading" ? (
                        <span className="animate-pulse">Loading price…</span>
                      ) : planStatus === "error" || !plan ? (
                        <span title="The Premium price couldn't be loaded right now.">Price unavailable</span>
                      ) : (
                        planPriceLabel(plan)
                      )}
                    </p>
                  </div>
                </div>
                {activePremium ? <StatusBadge status="premium" /> : null}
              </div>

              <ul className="mt-5 flex-1 space-y-2.5">
                {PREMIUM_FEATURES.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 text-sm leading-6 text-foreground">
                    <Check className="mt-1 size-4 shrink-0 text-secondary" aria-hidden="true" />
                    {feature}
                  </li>
                ))}
              </ul>

              {activePremium ? (
                <div className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-success/40 bg-success/10 px-4 py-3 text-sm font-bold text-success">
                  <BadgeCheck className="size-4" aria-hidden="true" /> You&rsquo;re on Premium
                  {renewsAt ? <span className="font-semibold text-muted-foreground">· renews {renewsAt}</span> : null}
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={startCheckout}
                    disabled={checkouting}
                    aria-busy={checkouting}
                    className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {checkouting ? (
                      <>
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Redirecting to Stripe…
                      </>
                    ) : (
                      <>
                        <Sparkles className="size-4" aria-hidden="true" /> Upgrade to Premium
                      </>
                    )}
                  </button>
                  <p className="mt-3 text-center text-xs leading-5 text-muted-foreground">
                    Secure checkout by Stripe. Cancelling there brings you straight back here — nothing is charged
                    until you confirm.
                  </p>
                </>
              )}
            </motion.div>
          </div>
        </section>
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
