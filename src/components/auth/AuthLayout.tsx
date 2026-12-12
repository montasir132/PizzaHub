"use client";

import type { ReactNode } from "react";
import { motion, MotionConfig } from "motion/react";
import { Toast } from "@heroui/react";

interface AuthLayoutProps {
  /** Brand panel content (left column on desktop, compact block on mobile). */
  brand: ReactNode;
  /** Form column content. */
  form: ReactNode;
}

/**
 * Two-column auth shell: soft pink brand panel + centered form column.
 * Hosts the page-scoped HeroUI toast region and honours prefers-reduced-motion.
 *
 * Note: `Toast.Provider` renders only the toast region (a portal that is
 * client-only and empty until a toast is visible), so it must be mounted as a
 * leaf sibling — never wrapping the page content, or nothing would render.
 */
export default function AuthLayout({ brand, form }: AuthLayoutProps) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="grid min-h-dvh overflow-x-hidden bg-background lg:grid-cols-[1.05fr_1fr] xl:grid-cols-[1.15fr_1fr]">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="relative flex items-center justify-center overflow-hidden bg-pink-light"
        >
          {brand}
        </motion.div>
        <motion.main
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="flex items-center justify-center px-5 py-10 sm:px-8 lg:px-10 lg:py-12"
        >
          <div className="w-full max-w-106">{form}</div>
        </motion.main>
      </div>
      <Toast.Provider />
    </MotionConfig>
  );
}
