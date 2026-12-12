"use client";

/**
 * Role-based dashboard sidebar (HireLoop's menuItemsByRole pattern): fixed
 * rail on desktop with collapse/expand, animated drawer on mobile. The
 * active item gets a spring-animated pill indicator.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { LogOut, PanelLeft, X } from "lucide-react";
import { cn } from "cn";
import NavbarLogo from "@/components/shared/navbar/NavbarLogo";
import { useSignOut } from "@/components/shared/navbar/useSignOut";
import { DASHBOARD_NAV } from "./dashboard-nav";
import { useDashboardUser } from "./dashboard-user";

interface DashboardSidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  /** Called after any nav interaction (closes the mobile drawer). */
  onNavigate: () => void;
}

interface SidebarContentProps {
  collapsed: boolean;
  /** Only passed in the mobile drawer — renders the close button. */
  onCloseMobile?: () => void;
  onToggleCollapse?: () => void;
  onNavigate: () => void;
  /** Distinct layoutId so the desktop rail and mobile drawer never clash. */
  pillId: string;
}

function SidebarContent({
  collapsed,
  onCloseMobile,
  onToggleCollapse,
  onNavigate,
  pillId,
}: SidebarContentProps) {
  const pathname = usePathname();
  const user = useDashboardUser();
  const { signOut, pending } = useSignOut();
  const items = DASHBOARD_NAV[user.role];

  return (
    <>
      <div
        className={cn(
          "flex h-16 shrink-0 items-center gap-2 border-b border-border px-4",
          collapsed && !onCloseMobile && "justify-center px-0"
        )}
      >
        <div className={cn("overflow-hidden transition-all duration-300", collapsed && !onCloseMobile ? "w-8" : "w-auto")}>
          <NavbarLogo className="w-max" />
        </div>
        {onCloseMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="ml-auto inline-flex size-9 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-pink-light hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <nav aria-label="Dashboard" className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
        {!collapsed ? (
          <p className="px-3 pb-2 pt-1 text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
            Menu
          </p>
        ) : null}
        <ul className="space-y-1">
          {items.map((item) => {
            const active = pathname === item.href;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold outline-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                    collapsed && "justify-center px-0",
                    active
                      ? "text-primary-hover"
                      : "text-foreground/80 hover:bg-pink-light hover:text-primary-hover"
                  )}
                >
                  {active ? (
                    <motion.span
                      layoutId={pillId}
                      className="absolute inset-0 rounded-xl bg-pink-light ring-1 ring-primary/25"
                      transition={{ type: "spring", stiffness: 400, damping: 34 }}
                    />
                  ) : null}
                  <item.icon
                    className={cn("relative z-10 size-5 shrink-0", active && "text-primary")}
                    aria-hidden="true"
                  />
                  {!collapsed ? <span className="relative z-10 truncate">{item.label}</span> : null}
                  {active && !collapsed ? (
                    <span className="relative z-10 ml-auto size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="shrink-0 space-y-1 border-t border-border p-3">
        <button
          type="button"
          onClick={() => void signOut()}
          disabled={pending}
          className={cn(
            "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-danger transition-colors hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger",
            collapsed && !onCloseMobile && "justify-center px-0"
          )}
        >
          <LogOut className="size-5 shrink-0" aria-hidden="true" />
          {!collapsed ? <span>{pending ? "Signing out…" : "Logout"}</span> : null}
        </button>
        {onToggleCollapse ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            className={cn(
              "hidden w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-muted-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary lg:flex",
              collapsed && "justify-center px-0"
            )}
          >
            <PanelLeft className="size-5 shrink-0" aria-hidden="true" />
            {!collapsed ? <span>Collapse</span> : null}
          </button>
        ) : null}
      </div>
    </>
  );
}

export default function DashboardSidebar({
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
  onNavigate,
}: DashboardSidebarProps) {
  return (
    <>
      {/* Desktop rail */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-border bg-card transition-[width] duration-300 ease-out lg:flex",
          collapsed ? "w-[76px]" : "w-[264px]"
        )}
      >
        <SidebarContent
          collapsed={collapsed}
          onToggleCollapse={onToggleCollapse}
          onNavigate={onNavigate}
          pillId="sidebar-active-desktop"
        />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            key="sidebar-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onCloseMobile}
            className="fixed inset-0 z-40 bg-foreground/40 lg:hidden"
            aria-hidden="true"
          />
        ) : null}
      </AnimatePresence>
      <AnimatePresence>
        {mobileOpen ? (
          <motion.aside
            key="sidebar-drawer"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="fixed inset-y-0 left-0 z-50 flex w-[284px] max-w-[85vw] flex-col border-r border-border bg-card shadow-2xl lg:hidden"
          >
            <SidebarContent
              collapsed={false}
              onCloseMobile={onCloseMobile}
              onNavigate={onNavigate}
              pillId="sidebar-active-mobile"
            />
          </motion.aside>
        ) : null}
      </AnimatePresence>
    </>
  );
}
