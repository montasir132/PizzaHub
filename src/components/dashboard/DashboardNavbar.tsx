"use client";

/**
 * Dashboard top navbar: sidebar toggle, breadcrumb/current page title,
 * optional search slot (pages opt in via useDashboardSearch), cart icon
 * with live count, UI-only notifications menu, and the shared avatar dropdown.
 */

import { useRef, useState } from "react";
import { Menu as BaseMenu, type MenuRootActions } from "@base-ui/react/menu";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { Bell, Menu as MenuIcon, PanelLeft, Search } from "lucide-react";
import CartButton from "@/components/shared/navbar/CartButton";
import UserDropdown from "@/components/shared/navbar/UserDropdown";
import type { NavUser } from "@/components/shared/navbar/nav-links";
import DashboardBreadcrumb from "./DashboardBreadcrumb";
import { useDashboardUser, useNavbarSearch } from "./dashboard-user";

const popup: Variants = {
  hidden: { opacity: 0, y: -4 },
  show: { opacity: 1, y: 0, transition: { duration: 0.18 } },
  exit: { opacity: 0, y: -4, transition: { duration: 0.15 } },
};

const searchInputClass =
  "h-10 w-full rounded-xl border border-border bg-card px-3.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-4 focus:ring-primary/15";

/** UI-only notifications menu (no notification backend exists yet). */
function NotificationBell() {
  const [open, setOpen] = useState(false);
  const actionsRef = useRef<MenuRootActions>(null);

  return (
    <BaseMenu.Root
      open={open}
      onOpenChange={(nextOpen, eventDetails) => {
        if (!nextOpen) eventDetails.preventUnmountOnClose();
        setOpen(nextOpen);
      }}
      actionsRef={actionsRef}
    >
      <BaseMenu.Trigger
        render={
          <motion.button
            type="button"
            aria-label="Notifications"
            whileTap={{ scale: 0.97 }}
            className="relative inline-flex size-9 items-center justify-center rounded-lg text-foreground outline-none transition-colors hover:bg-pink-light hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          />
        }
      >
        <Bell className="size-5" aria-hidden="true" />
      </BaseMenu.Trigger>

      <AnimatePresence onExitComplete={() => actionsRef.current?.unmount()}>
        {open ? (
          <BaseMenu.Portal key="notifications-menu">
            <BaseMenu.Positioner side="bottom" align="end" sideOffset={8} className="z-50">
              <BaseMenu.Popup
                render={
                  <motion.div
                    variants={popup}
                    initial="hidden"
                    animate="show"
                    exit="exit"
                    className="w-64 rounded-xl border border-border bg-card p-1 shadow-lg"
                  />
                }
              >
                <div className="flex flex-col items-center gap-1 px-4 py-5 text-center">
                  <span className="mb-1 inline-flex size-10 items-center justify-center rounded-full bg-pink-light text-primary">
                    <Bell className="size-5" aria-hidden="true" />
                  </span>
                  <p className="text-sm font-extrabold text-foreground">No notifications yet</p>
                  <p className="text-xs leading-5 text-muted-foreground">
                    Order and menu updates will appear here.
                  </p>
                </div>
              </BaseMenu.Popup>
            </BaseMenu.Positioner>
          </BaseMenu.Portal>
        ) : null}
      </AnimatePresence>
    </BaseMenu.Root>
  );
}

interface DashboardNavbarProps {
  onToggleSidebar: () => void;
}

export default function DashboardNavbar({ onToggleSidebar }: DashboardNavbarProps) {
  const user = useDashboardUser();
  const { state: search, setQuery } = useNavbarSearch();
  const navUser: NavUser = { name: user.name, image: user.image, role: user.role };

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="flex min-h-16 flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 sm:px-6">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation menu"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-foreground outline-none transition-colors hover:bg-pink-light hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <MenuIcon className="size-5 lg:hidden" aria-hidden="true" />
          <PanelLeft className="hidden size-5 lg:block" aria-hidden="true" />
        </button>

        <DashboardBreadcrumb />

        {search.placeholder ? (
          <label className="order-last w-full sm:order-none sm:w-52 lg:w-64">
            <span className="sr-only">{search.placeholder}</span>
            <span className="relative block">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search.query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={search.placeholder}
                className={`${searchInputClass} pl-9`}
              />
            </span>
          </label>
        ) : null}

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <CartButton role={user.role} />
          <NotificationBell />
          <UserDropdown user={navUser} />
        </div>
      </div>
    </header>
  );
}
