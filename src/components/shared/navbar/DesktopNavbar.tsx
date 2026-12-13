"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "cn";
import CartButton from "./CartButton";
import NavbarLogo from "./NavbarLogo";
import PublicNavLinks from "./PublicNavLinks";
import UserDropdown from "./UserDropdown";
import { accountPaths, type NavUser } from "./nav-links";

interface DesktopNavbarProps {
  user: NavUser | null;
}

export default function DesktopNavbar({ user }: DesktopNavbarProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="relative mx-auto hidden max-w-7xl lg:block"
    >
      <div className="relative flex h-16 items-center justify-between rounded-2xl border border-border bg-card px-4 shadow-[var(--shadow)] sm:px-6">
        <NavbarLogo />

        <nav
          aria-label="Main"
          className="absolute inset-y-0 left-1/2 flex -translate-x-1/2 items-center"
        >
          <PublicNavLinks />
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <CartButton role={user.role} />
              <UserDropdown user={user} />
            </>
          ) : (
            <>
              <motion.span
                className="inline-block"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
              >
                <Link
                  href={accountPaths.signIn}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "rounded-[12px] bg-card"
                  )}
                >
                  Sign In
                </Link>
              </motion.span>
              <motion.span
                className="inline-block"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
              >
                <Link
                  href={accountPaths.signUp}
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "rounded-[12px] hover:bg-primary-hover"
                  )}
                >
                  Sign Up
                </Link>
              </motion.span>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}
