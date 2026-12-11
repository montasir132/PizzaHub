"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "motion/react";
import { LayoutDashboard, LogOut, User } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "cn";
import NavAvatar from "./NavAvatar";
import PublicNavLinks from "./PublicNavLinks";
import {
  accountItemClass,
  accountPaths,
  dashboardPath,
  logoutItemClass,
  type NavUser,
} from "./nav-links";
import { useSignOut } from "./useSignOut";

const drawerItem: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -4, transition: { duration: 0.15 } },
};

interface MobileNavDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: NavUser | null;
}

export default function MobileNavDrawer({ open, onOpenChange, user }: MobileNavDrawerProps) {
  const { signOut, pending } = useSignOut();
  const dashboard = dashboardPath(user?.role ?? null);
  const reduced = useReducedMotion();

  const drawerVariants: Variants = {
    hidden: { height: 0, opacity: 0 },
    show: {
      height: "auto",
      opacity: 1,
      transition: {
        duration: reduced ? 0 : 0.28,
        ease: [0.16, 1, 0.3, 1],
        staggerChildren: reduced ? 0 : 0.04,
        delayChildren: reduced ? 0 : 0.06,
      },
    },
    exit: {
      height: 0,
      opacity: 0,
      transition: { duration: reduced ? 0 : 0.2, ease: [0.4, 0, 1, 1] },
    },
  };

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          key="mobile-nav-drawer"
          id="mobile-nav-drawer"
          variants={drawerVariants}
          initial="hidden"
          animate="show"
          exit="exit"
          className="absolute inset-x-0 top-full overflow-hidden rounded-b-2xl border-x border-b border-border bg-card shadow-[var(--shadow)]"
        >
          <div className="max-h-[calc(100dvh_-_7rem)] overflow-y-auto">
            {user && (
              <motion.div
                variants={drawerItem}
                className="flex items-center gap-3 px-4 pb-3 pt-4"
              >
                <NavAvatar user={user} className="size-10" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{user.name}</p>
                  <p className="text-xs text-muted-foreground">Signed in</p>
                </div>
              </motion.div>
            )}

            <nav aria-label="Mobile" className="px-3 py-2">
              <PublicNavLinks
                className="flex-col"
                itemClassName="px-4 py-3 text-[15px]"
                itemVariants={drawerItem}
              />
            </nav>

            <motion.div variants={drawerItem} className="border-t border-border p-4">
              {user ? (
                <div className="flex flex-col gap-1">
                  <Link
                    href={accountPaths.profile}
                    className={accountItemClass}
                    onClick={() => onOpenChange(false)}
                  >
                    <User className="size-4" aria-hidden="true" />
                    Profile
                  </Link>
                  {dashboard && (
                    <Link
                      href={dashboard}
                      className={accountItemClass}
                      onClick={() => onOpenChange(false)}
                    >
                      <LayoutDashboard className="size-4" aria-hidden="true" />
                      Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    className={logoutItemClass}
                    disabled={pending}
                    onClick={() => {
                      onOpenChange(false);
                      void signOut();
                    }}
                  >
                    <LogOut className="size-4" aria-hidden="true" />
                    Logout
                  </button>
                </div>
              ) : (
                <div className="flex flex-row gap-2">
                  <Link
                    href={accountPaths.signIn}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "lg" }),
                      "flex-1 rounded-[12px] bg-card"
                    )}
                    onClick={() => onOpenChange(false)}
                  >
                    Sign In
                  </Link>
                  <Link
                    href={accountPaths.signUp}
                    className={cn(
                      buttonVariants({ size: "lg" }),
                      "flex-1 rounded-[12px] hover:bg-primary-hover"
                    )}
                    onClick={() => onOpenChange(false)}
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
