"use client";

/** Statistic card used across the three role overviews. */

import { motion } from "motion/react";
import type { LucideIcon } from "lucide-react";
import { cn } from "cn";

const TONES = {
  primary: "bg-pink-light text-primary",
  success: "bg-success/10 text-success",
  warning: "bg-[#EAB308]/15 text-[#A16207]",
  danger: "bg-danger/10 text-danger",
  secondary: "bg-secondary/10 text-secondary",
  muted: "bg-muted text-muted-foreground",
} as const;

export type StatTone = keyof typeof TONES;

interface DashboardStatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: StatTone;
  /** Entrance stagger index (0-based). */
  index?: number;
  hint?: string;
}

export default function DashboardStatCard({
  label,
  value,
  icon: Icon,
  tone = "primary",
  index = 0,
  hint,
}: DashboardStatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut", delay: Math.min(index, 6) * 0.06 }}
      className="rounded-2xl border border-border bg-card p-5 transition-shadow duration-300 hover:shadow-(--shadow)"
    >
      <span className={cn("inline-flex size-11 items-center justify-center rounded-xl", TONES[tone])}>
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <p className="mt-4 text-2xl font-extrabold tracking-tight text-foreground">{value}</p>
      <p className="mt-0.5 text-sm font-semibold text-muted-foreground">{label}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </motion.div>
  );
}
