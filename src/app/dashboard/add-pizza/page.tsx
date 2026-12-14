"use client";

/**
 * Vendor "Add Pizza": POST /addPizzaCollection. The server always creates
 * the item with status "pending" — it becomes visible to customers only
 * after an admin approves it.
 *
 * Free-plan cap: before every submission the page verifies the plan and the
 * active (pending + approved) listing count through the backend API and
 * blocks the request with the "Upgrade to Premium" dialog at 3 — the server
 * still enforces the same cap (403) as the source of truth.
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "motion/react";
import { Info, Sparkles, Timer, CreditCard } from "lucide-react";
import { toast } from "@heroui/react";
import { ApiError } from "@/lib/menu-api";
import { addPizza, fetchMyPizzas, fetchSubscription } from "@/lib/dashboard-api";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import PizzaForm from "@/components/dashboard/PizzaForm";
import { RoleGuard, useDashboardUser } from "@/components/dashboard/dashboard-user";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const FREE_LIMIT_PATTERN = "at most 3 active menu items";

/** Exact copy for the free-plan limit dialog (spec-provided). */
const LIMIT_DIALOG = {
  title: "Upgrade to Premium",
  message:
    "You have reached the maximum limit of 3 active pizza listings on the Free Plan. Upgrade to Premium to publish unlimited pizzas.",
};

function AddPizzaContent() {
  const user = useDashboardUser();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [limitOpen, setLimitOpen] = useState(false);

  async function handleSubmit(values: {
    itemName: string;
    category: string;
    description: string;
    price: number;
    location: string;
    images: string[];
    featured: boolean;
  }) {
    if (submitting) return;
    setSubmitting(true);

    // Pre-flight check against the backend: plan + how many listings count
    // toward the free cap (pending or approved, matching the server).
    try {
      const sub = await fetchSubscription(user.id);
      if (sub.maxActiveMenuItems !== null) {
        const [pending, approved] = await Promise.all([
          fetchMyPizzas(user.id, { status: "pending", limit: 1 }),
          fetchMyPizzas(user.id, { status: "approved", limit: 1 }),
        ]);
        if (pending.total + approved.total >= sub.maxActiveMenuItems) {
          setLimitOpen(true);
          setSubmitting(false);
          return; // submission blocked — nothing was posted
        }
      }
    } catch {
      // Pre-flight unavailable (network/server hiccup): still POST — the
      // backend enforces the cap and answers with the same limit message.
    }

    try {
      await addPizza({ vendorId: user.id, ...values });
      toast.success("Pizza submitted", {
        description: "It will stay Pending until an admin approves it.",
      });
      router.push("/dashboard/my-menu");
    } catch (e) {
      const message = e instanceof ApiError ? e.message : "Please try again.";
      if (e instanceof ApiError && e.status === 403 && message.toLowerCase().includes(FREE_LIMIT_PATTERN)) {
        // Backend-confirmed limit — same popup as the pre-flight check.
        setLimitOpen(true);
      } else {
        toast.danger("Couldn't add the pizza", { description: message });
      }
      setSubmitting(false);
    }
  }

  return (
    <>
      <DashboardPageHeader
        title="Add Pizza"
        description="Fill in the details below. Your item enters the review queue immediately."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="rounded-2xl border border-border bg-card p-6"
        >
          <PizzaForm
            submitting={submitting}
            submitLabel="Submit for review"
            banner={
              <div className="mb-5 flex items-start gap-3 rounded-xl border border-[#EAB308]/40 bg-[#EAB308]/5 px-4 py-3 text-sm leading-6 text-[#A16207]">
                <Timer className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  New pizzas stay <strong>Pending</strong> until an admin approves them. You can track the status on
                  My Menu.
                </span>
              </div>
            }
            onSubmit={(values) => void handleSubmit(values)}
          />
        </motion.div>

        {/* Help rail */}
        <aside className="h-fit space-y-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center gap-2 text-foreground">
              <Info className="size-4 text-primary" aria-hidden="true" />
              <h2 className="text-sm font-extrabold uppercase tracking-wider">How review works</h2>
            </div>
            <ol className="mt-3 space-y-2.5 text-sm leading-6 text-muted-foreground">
              <li>1. You submit the pizza — it enters the queue as <strong>Pending</strong>.</li>
              <li>2. An admin approves or rejects it (you can add a note when rejected).</li>
              <li>3. Approved pizzas appear on the public menu right away.</li>
            </ol>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center gap-2 text-foreground">
              <CreditCard className="size-4 text-primary" aria-hidden="true" />
              <h2 className="text-sm font-extrabold uppercase tracking-wider">Free plan</h2>
            </div>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Up to 3 active menu items (pending + approved). Upgrade to Premium for unlimited items.
            </p>
            <Link
              href="/dashboard/subscription"
              className="mt-3 inline-flex h-9 items-center rounded-lg border border-border bg-card px-3.5 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              View plan
            </Link>
          </div>
        </aside>
      </div>

      {/* ------------------ Free-plan limit → upgrade dialog ------------------ */}
      <Dialog open={limitOpen} onOpenChange={setLimitOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{LIMIT_DIALOG.title}</DialogTitle>
            <DialogDescription>{LIMIT_DIALOG.message}</DialogDescription>
          </DialogHeader>

          <div className="flex items-center gap-3 rounded-xl border border-secondary/40 bg-secondary/10 px-4 py-3">
            <Sparkles className="size-5 shrink-0 text-secondary" aria-hidden="true" />
            <p className="text-sm leading-6 text-foreground">
              Premium unlocks <strong>unlimited</strong> active pizza listings, featured placement and priority
              review.
            </p>
          </div>

          <DialogFooter className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setLimitOpen(false)}
              className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-card px-5 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Maybe Later
            </button>
            <Link
              href="/dashboard/subscription"
              onClick={() => setLimitOpen(false)}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Sparkles className="size-4" aria-hidden="true" /> Upgrade to Premium
            </Link>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function AddPizzaPage() {
  return (
    <RoleGuard allow={["vendor"]}>
      <AddPizzaContent />
    </RoleGuard>
  );
}
