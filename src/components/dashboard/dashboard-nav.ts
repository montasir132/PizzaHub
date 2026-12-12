import type { LucideIcon } from "lucide-react";
import {
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  Pizza,
  PlusCircle,
  Settings,
  ShoppingCart,
  Users,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import type { UserRole } from "@/components/shared/navbar/nav-links";

/** The signed-in dashboard user, normalized server-side from the Better Auth session. */
export interface DashboardUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: UserRole;
}

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  customer: "Customer",
  vendor: "Vendor",
  admin: "Admin",
};

/**
 * Role-specific sidebar navigation. One shared dashboard layout renders
 * whichever list matches the session role (HireLoop's menuItemsByRole pattern).
 */
export const DASHBOARD_NAV: Record<UserRole, DashboardNavItem[]> = {
  customer: [
    { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
    { label: "My Orders", href: "/dashboard/my-orders", icon: ClipboardList },
    { label: "My Cart", href: "/dashboard/cart", icon: ShoppingCart },
    { label: "Profile", href: "/dashboard/profile", icon: Settings },
  ],
  vendor: [
    { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
    { label: "My Menu", href: "/dashboard/my-menu", icon: UtensilsCrossed },
    { label: "Add Pizza", href: "/dashboard/add-pizza", icon: PlusCircle },
    { label: "Customer Orders", href: "/dashboard/orders", icon: ClipboardList },
    { label: "Subscription", href: "/dashboard/subscription", icon: CreditCard },
    { label: "Profile", href: "/dashboard/profile", icon: Settings },
  ],
  admin: [
    { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
    { label: "Manage Users", href: "/dashboard/users", icon: Users },
    { label: "Manage Menu", href: "/dashboard/manage-menu", icon: Pizza },
    { label: "Transactions", href: "/dashboard/transactions", icon: Wallet },
    { label: "Profile", href: "/dashboard/profile", icon: Settings },
  ],
};

/** Quick actions shown on the role overviews. */
export const ROLE_PRIMARY_ACTION: Partial<Record<UserRole, { label: string; href: string }>> = {
  vendor: { label: "Add Pizza", href: "/dashboard/add-pizza" },
};

/** First non-overview route for a role — used by overview "view all" links. */
export function firstListPath(role: UserRole): string | null {
  const item = DASHBOARD_NAV[role].find((i) => i.href !== "/dashboard");
  return item?.href ?? null;
}
