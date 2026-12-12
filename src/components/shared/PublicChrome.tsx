"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * The public site chrome (Navbar / Footer) is mounted globally from the root
 * layout. The dashboard ships its own sidebar + top navbar, so the public
 * chrome hides itself on dashboard routes. Rendered as a leaf wrapper — it
 * returns `null` on `/dashboard` and passes children through everywhere else,
 * leaving every other route's markup untouched.
 */
export default function PublicChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isDashboard = pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  if (isDashboard) return null;
  return <>{children}</>;
}
