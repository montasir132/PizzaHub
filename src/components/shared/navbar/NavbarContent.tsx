import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import DesktopNavbar from "./DesktopNavbar";
import MobileNavbar from "./MobileNavbar";
import { type NavUser, type UserRole } from "./nav-links";

const KNOWN_ROLES: readonly UserRole[] = ["customer", "vendor", "admin"];

function normalizeRole(role: unknown): UserRole | null {
  if (typeof role !== "string") return null;
  const normalized = role.trim() as UserRole;
  return KNOWN_ROLES.includes(normalized) ? normalized : null;
}

export default async function NavbarContent() {
  const session = await auth.api.getSession({ headers: await headers() });
  const user = session?.user;

  const navUser: NavUser | null = user
    ? {
        name: user.name,
        image: user.image ?? null,
        role: normalizeRole(user.role),
      }
    : null;

  return (
    <>
      <DesktopNavbar user={navUser} />
      <MobileNavbar user={navUser} />
    </>
  );
}
