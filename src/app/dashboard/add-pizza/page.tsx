"use client";

/**
 * Vendor "Add Pizza": POST /addPizzaCollection. The server always creates
 * the item with status "pending" — it becomes visible to customers only
 * after an admin approves it. Free vendors hit a 403 after 3 active items.
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "motion/react";
import { Info, Timer, CreditCard } from "lucide-react";
import { toast } from "@heroui/react";
import { ApiError } from "@/lib/menu-api";
import { addPizza } from "@/lib/dashboard-api";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import PizzaForm from "@/components/dashboard/PizzaForm";
import { RoleGuard, useDashboardUser } from "@/components/dashboard/dashboard-user";

const FREE_LIMIT_PATTERN = "at most 3 active menu items";

function AddPizzaContent() {
  const user = useDashboardUser();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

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
    try {
      await addPizza({ vendorId: user.id, ...values });
      toast.success("Pizza submitted", {
        description: "It will stay Pending until an admin approves it.",
      });
      router.push("/dashboard/my-menu");
    } catch (e) {
      const message = e instanceof ApiError ? e.message : "Please try again.";
      if (e instanceof ApiError && e.status === 403 && message.toLowerCase().includes(FREE_LIMIT_PATTERN)) {
        toast.danger("Free plan limit reached", {
          description: "Upgrade to Premium for unlimited active menu items — payments are coming soon.",
        });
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
              Up to 3 active menu items. Premium (unlimited items) is coming soon.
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
