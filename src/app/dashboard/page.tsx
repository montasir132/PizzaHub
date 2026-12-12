"use client";

/** Role-conditional dashboard overview (HireLoop's role overview pattern). */

import CustomerOverview from "@/components/dashboard/customer/CustomerOverview";
import VendorOverview from "@/components/dashboard/vendor/VendorOverview";
import AdminOverview from "@/components/dashboard/admin/AdminOverview";
import { useDashboardUser } from "@/components/dashboard/dashboard-user";

export default function DashboardOverviewPage() {
  const user = useDashboardUser();

  if (user.role === "customer") return <CustomerOverview />;
  if (user.role === "vendor") return <VendorOverview />;
  return <AdminOverview />;
}
