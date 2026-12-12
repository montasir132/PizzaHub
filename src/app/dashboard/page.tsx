"use client";

/** Role-conditional dashboard overview (HireLoop's role overview pattern). */

import CustomerOverview from "@/components/dashboard/customer/CustomerOverview";
import VendorOverview from "@/components/dashboard/vendor/VendorOverview";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import { useDashboardUser } from "@/components/dashboard/dashboard-user";

/** Temporary stand-in until the admin overview lands (Phase 5). */
function OverviewPlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <>
      <DashboardPageHeader title={title} description={description} />
      <div className="rounded-2xl border border-border bg-card p-8 text-sm text-muted-foreground">
        Dashboard statistics and recent activity will appear here.
      </div>
    </>
  );
}

export default function DashboardOverviewPage() {
  const user = useDashboardUser();

  if (user.role === "customer") return <CustomerOverview />;
  if (user.role === "vendor") return <VendorOverview />;
  return <OverviewPlaceholder title="Admin Overview" description="Platform statistics will appear here." />;
}
