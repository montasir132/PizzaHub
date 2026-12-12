"use client";

/** Shared page heading: title + description + optional primary action slot. */

import { motion } from "motion/react";
import type { ReactNode } from "react";

interface DashboardPageHeaderProps {
  title: string;
  description?: string;
  /** Right-aligned primary action (button or link). */
  action?: ReactNode;
}

export default function DashboardPageHeader({ title, description, action }: DashboardPageHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="mb-6 flex flex-wrap items-end justify-between gap-4"
    >
      <div className="min-w-0 space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{title}</h1>
        {description ? (
          <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </motion.div>
  );
}
