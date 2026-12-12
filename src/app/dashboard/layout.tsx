import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import DashboardShell from "@/components/dashboard/DashboardShell";
import type { DashboardUser } from "@/components/dashboard/dashboard-nav";
import type { UserRole } from "@/components/shared/navbar/nav-links";

const KNOWN_ROLES: readonly UserRole[] = ["customer", "vendor", "admin"];

/** Same normalization NavbarContent uses (Better Auth roles may carry stray whitespace). */
function normalizeRole(role: unknown): UserRole | null {
  if (typeof role !== "string") return null;
  const normalized = role.trim() as UserRole;
  return KNOWN_ROLES.includes(normalized) ? normalized : null;
}

/**
 * Shared dashboard layout for all three roles. Reads the existing Better Auth
 * session server-side (no JWT/middleware — role checks here are for routing
 * UX only; the backend must enforce authorization). Guests are sent to sign-in
 * with a safe return path.
 */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });
  const u = session?.user;

  if (!u) redirect(`/sign-in?next=${encodeURIComponent("/dashboard")}`);

  const role = normalizeRole(u.role);
  if (!role) redirect("/");

  const user: DashboardUser = {
    id: u.id,
    name: u.name,
    email: u.email,
    image: u.image ?? null,
    role,
  };

  return <DashboardShell user={user}>{children}</DashboardShell>;
}
