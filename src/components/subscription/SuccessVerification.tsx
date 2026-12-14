"use client";

/**
 * Success-page verifier. Checkout completing in Stripe is NOT activation:
 * this component re-reads the subscription from the backend and only reports
 * "Premium activated" once the server itself confirms it. Until then the
 * state stays "pending verification" (or "error" if the check fails).
 */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { AlertCircle, ArrowRight, BadgeCheck, Clock, CreditCard, ShieldCheck } from "lucide-react";
import { ApiError } from "@/lib/menu-api";
import { fetchSubscription, verifyCheckout, type ApprovalStatus } from "@/lib/dashboard-api";
import ErrorState from "@/components/dashboard/ErrorState";
import LoadingState from "@/components/dashboard/LoadingState";

export type SuccessOutcome = "complete" | "forbidden" | "expired" | "invalid";

interface SuccessVerificationProps {
  /** Verified server-side Better Auth user id (never taken from the URL). */
  userId: string;
  outcome: SuccessOutcome;
  /** Checkout session id from Stripe's success_url — verified by the backend. */
  sessionId: string | null;
  /** Checkout total in cents, from the Stripe session (null when unavailable). */
  amountTotal: number | null;
  currency: string | null;
}

type VerifyState = "verifying" | "verified" | "pending" | "error";

const OUTCOME_COPY: Record<Exclude<SuccessOutcome, "complete">, { title: string; message: string }> = {
  forbidden: {
    title: "This checkout link isn't yours",
    message: "The checkout session doesn't belong to your account, so its status can't be shown here.",
  },
  expired: {
    title: "Checkout session expired",
    message: "This checkout session has expired before completion. You can start again from your dashboard.",
  },
  invalid: {
    title: "We couldn't read this checkout",
    message: "The checkout session id is missing or invalid. Start checkout again from your dashboard.",
  },
};

const formatAmount = (cents: number, currency: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: currency.toUpperCase() }).format(cents / 100);

function StatusRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/50 px-4 py-3">
      <span className="mt-0.5 shrink-0 text-primary" aria-hidden="true">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">{label}</p>
        <div className="mt-1 text-sm leading-6 text-foreground">{children}</div>
      </div>
    </div>
  );
}

export default function SuccessVerification({ userId, outcome, sessionId, amountTotal, currency }: SuccessVerificationProps) {
  const [state, setState] = useState<VerifyState>(outcome === "complete" ? "verifying" : "error");
  const [errorMsg, setErrorMsg] = useState("");
  const [attempt, setAttempt] = useState(0);
  /** Approval decision reported by the backend (null until it answers). */
  const [approvalStatus, setApprovalStatus] = useState<ApprovalStatus | null>(null);

  const verify = useCallback(() => {
    let cancelled = false;
    // No synchronous setState here (react-hooks/set-state-in-effect): the
    // caller sets "verifying" before triggering a run.
    (async () => {
      // 1. Ask the backend to verify this Checkout session and record the
      //    payment as awaiting admin approval. Idempotent — a failure (the
      //    webhook may have recorded it first) must not block the read below.
      if (sessionId) {
        try {
          await verifyCheckout(sessionId);
        } catch {
          // Ignored on purpose: fetchSubscription reports the authoritative state.
        }
      }
      // 2. Read the subscription + approval state the server holds.
      try {
        const s = await fetchSubscription(userId);
        if (cancelled) return;
        const active = s.plan === "premium" && s.status === "active";
        setApprovalStatus(s.approvalStatus);
        setState(active ? "verified" : "pending");
      } catch (e: unknown) {
        if (cancelled) return;
        setErrorMsg(e instanceof ApiError ? e.message : "Couldn't verify your subscription.");
        setState("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, sessionId]);

  useEffect(() => {
    if (outcome !== "complete") return;
    return verify();
  }, [outcome, verify, attempt]);

  const backToDashboard = (
    <Link
      href="/dashboard/subscription"
      className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      Back to Vendor Dashboard <ArrowRight className="size-4" aria-hidden="true" />
    </Link>
  );

  /* ------------------------- non-complete outcomes ------------------------ */
  if (outcome !== "complete") {
    const copy = OUTCOME_COPY[outcome];
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        role="alert"
        className="flex flex-col items-center gap-3 rounded-2xl border border-danger/30 bg-card px-6 py-10 text-center"
      >
        <span className="inline-flex size-14 items-center justify-center rounded-full bg-danger/10 text-danger">
          <AlertCircle className="size-7" aria-hidden="true" />
        </span>
        <h1 className="text-xl font-extrabold text-foreground">{copy.title}</h1>
        <p className="max-w-md text-sm leading-6 text-muted-foreground">{copy.message}</p>
        <div className="mt-2">{backToDashboard}</div>
      </motion.div>
    );
  }

  /* --------------------- verification / activation card ------------------- */
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="rounded-2xl border border-border bg-card p-6 sm:p-8"
    >
      <div className="flex flex-col items-center text-center">
        <span className="inline-flex size-14 items-center justify-center rounded-full bg-success/10 text-success">
          <BadgeCheck className="size-7" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-xl font-extrabold text-foreground sm:text-2xl">Payment successful</h1>
        <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
          {amountTotal !== null && currency
            ? `Your checkout of ${formatAmount(amountTotal, currency)} completed. `
            : ""}
          Your receipt is on its way — the subscription status below is checked with our server.
        </p>
      </div>

      <div className="mt-6 space-y-3">
        {/* 1. Checkout result — known from the Stripe session itself */}
        <StatusRow icon={<CreditCard className="size-4" />} label="Checkout">
          <span className="inline-flex items-center gap-1.5 font-bold text-success">
            <BadgeCheck className="size-4" aria-hidden="true" /> Completed
          </span>
        </StatusRow>

        {/* 2. Verification — read live from the backend */}
        <StatusRow icon={<ShieldCheck className="size-4" />} label="Subscription verification">
          {state === "verifying" ? (
            <span className="inline-flex items-center gap-2 font-semibold text-muted-foreground">
              <Clock className="size-4 animate-pulse text-primary" aria-hidden="true" /> Verifying with the server…
            </span>
          ) : state === "error" ? (
            <span className="font-semibold text-danger">Verification failed — {errorMsg}</span>
          ) : state === "verified" ? (
            <span className="inline-flex items-center gap-1.5 font-bold text-success">
              <BadgeCheck className="size-4" aria-hidden="true" /> Verified
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-bold text-[#A16207]">
              <Clock className="size-4" aria-hidden="true" /> Pending verification
            </span>
          )}
        </StatusRow>

        {/* 3. Activation — NEVER shown as active until the backend says so */}
        <StatusRow icon={<BadgeCheck className="size-4" />} label="Premium activation">
          {state === "verified" ? (
            <span className="font-bold text-success">Premium is active on your account</span>
          ) : state === "verifying" ? (
            <span className="font-semibold text-muted-foreground">Waiting for verification…</span>
          ) : approvalStatus === "pending" ? (
            <span className="font-semibold text-muted-foreground">
              Not activated yet — Premium activates once an admin approves your payment.
            </span>
          ) : approvalStatus === "rejected" ? (
            <span className="font-semibold text-danger">
              Not activated — the payment was rejected. Please contact support.
            </span>
          ) : (
            <span className="font-semibold text-muted-foreground">
              Not activated yet — activation happens only after the server confirms your subscription.
            </span>
          )}
        </StatusRow>
      </div>

      {state === "verifying" ? (
        <div className="mt-5">
          <LoadingState label="Verifying your subscription…" className="min-h-32 border-0 bg-transparent p-4" />
        </div>
      ) : state === "error" ? (
        <div className="mt-5">
          <ErrorState
            title="Couldn't verify your subscription"
            message={errorMsg}
            onRetry={() => {
              setState("verifying");
              setAttempt((n) => n + 1);
            }}
          />
        </div>
      ) : state === "pending" ? (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          role="status"
          className={`mt-5 rounded-xl border px-4 py-3 ${
            approvalStatus === "rejected" ? "border-danger/40 bg-danger/5" : "border-[#EAB308]/40 bg-[#EAB308]/5"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm leading-6 text-muted-foreground">
              {approvalStatus === "pending" ? (
                <>
                  <strong className="text-[#A16207]">Payment Successful — Waiting for Admin Approval.</strong>{" "}
                  Your payment was recorded and an admin will review it shortly — Premium activates as soon as the
                  payment is approved. Track it on your Subscription page.
                </>
              ) : approvalStatus === "rejected" ? (
                <>
                  <strong className="text-danger">Payment Rejected — Please Contact Support.</strong> Your payment
                  could not be approved and any Stripe subscription was cancelled. Premium stays off.
                </>
              ) : (
                <>
                  <strong className="text-[#A16207]">Almost there.</strong> Your payment went through, but the server
                  hasn&rsquo;t confirmed the subscription yet. Premium stays off until it does.
                </>
              )}
            </p>
            <button
              type="button"
              onClick={() => {
                setState("verifying");
                setAttempt((n) => n + 1);
              }}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <ShieldCheck className="size-4" aria-hidden="true" /> Check again
            </button>
          </div>
        </motion.div>
      ) : null}

      <div className="mt-6 flex justify-center">{backToDashboard}</div>
    </motion.div>
  );
}
