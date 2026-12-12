"use client";

import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import { ROLE_LABELS } from "@/components/dashboard/dashboard-nav";
import { useDashboardUser } from "@/components/dashboard/dashboard-user";

/** Role-conditional overview — replaced per-role in Phases 3–5. */
function OverviewIntro() {
  const user = useDashboardUser();
  return (
    <DashboardPageHeader
      title={`${ROLE_LABELS[user.role]} Overview`}
      description={`Welcome back, ${user.name.split(" ")[0]}. Here's what's happening with your account.`}
    />
  );
}

export default function DashboardOverviewPage() {
  return (
    <>
      <OverviewIntro />
      <div className="rounded-2xl border border-border bg-card p-8 text-sm text-muted-foreground">
        Dashboard statistics and recent activity will appear here.
      </div>
    </>
  );
}
