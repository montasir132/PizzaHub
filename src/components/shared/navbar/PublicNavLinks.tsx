"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId } from "react";
import { motion, type Variants } from "motion/react";
import { cn } from "cn";
import { publicNavLinks } from "./nav-links";

interface PublicNavLinksProps {
  className?: string;
  itemClassName?: string;
  itemVariants?: Variants;
}

export default function PublicNavLinks({
  className,
  itemClassName,
  itemVariants,
}: PublicNavLinksProps) {
  const pathname = usePathname();
  const indicatorId = useId();

  return (
    <ul className={cn("flex gap-1", className)}>
      {publicNavLinks.map((link) => {
        const active = pathname === link.href;

        return (
          <motion.li key={link.href} variants={itemVariants}>
            <Link
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex items-center rounded-[12px] px-3 py-2 text-sm font-medium outline-none transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                itemClassName,
                active
                  ? "text-primary-hover"
                  : "text-foreground hover:bg-pink-light/60 hover:text-primary-hover"
              )}
            >
              {active && (
                <motion.span
                  layoutId={`nav-active-${indicatorId}`}
                  className="absolute inset-0 rounded-[12px] bg-pink-light"
                  transition={{ type: "spring", stiffness: 400, damping: 35 }}
                />
              )}
              <span className="relative">{link.label}</span>
            </Link>
          </motion.li>
        );
      })}
    </ul>
  );
}
