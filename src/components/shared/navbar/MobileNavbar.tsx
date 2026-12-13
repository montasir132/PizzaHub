"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Menu as MenuIcon, X } from "lucide-react";
import { cn } from "cn";
import CartButton from "./CartButton";
import MobileNavDrawer from "./MobileNavDrawer";
import NavbarLogo from "./NavbarLogo";
import type { NavUser } from "./nav-links";

interface MobileNavbarProps {
  user: NavUser | null;
}

export default function MobileNavbar({ user }: MobileNavbarProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <motion.div
      ref={wrapperRef}
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="relative mx-auto max-w-7xl lg:hidden"
    >
      <div
        className={cn(
          "flex h-14 items-center justify-between bg-card px-4 shadow-[var(--shadow)]",
          open
            ? "rounded-t-2xl border-x border-t border-border"
            : "rounded-2xl border border-border"
        )}
      >
        <NavbarLogo iconClassName="size-7" className="gap-1.5" />

        <div className="flex items-center gap-1">
          {user && <CartButton role={user.role} />}
          <motion.button
            ref={toggleRef}
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            aria-controls={open ? "mobile-nav-drawer" : undefined}
            aria-label={open ? "Close menu" : "Open menu"}
            className="flex size-9 items-center justify-center rounded-[12px] text-foreground outline-none transition-colors hover:bg-pink-light hover:text-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <AnimatePresence mode="wait" initial={false}>
              {open ? (
                <motion.span
                  key="close"
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="flex"
                >
                  <X className="size-5" aria-hidden="true" />
                </motion.span>
              ) : (
                <motion.span
                  key="menu"
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="flex"
                >
                  <MenuIcon className="size-5" aria-hidden="true" />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>

      <MobileNavDrawer open={open} onOpenChange={setOpen} user={user} />
    </motion.div>
  );
}
