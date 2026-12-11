"use client";

import { motion, type Variants } from "motion/react";
import { cn } from "cn";
import { features as defaultFeatures, toneClasses, type Feature } from "./home-data";

const listVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
};

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
};

interface FeatureHighlightsProps {
  items?: readonly Feature[];
  className?: string;
}

export default function FeatureHighlights({ items = defaultFeatures, className }: FeatureHighlightsProps) {
  return (
    <motion.ul
      variants={listVariants}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.3 }}
      className={cn("grid gap-4", className)}
    >
      {items.map((feature) => {
        const Icon = feature.icon;
        return (
          <motion.li
            key={feature.title}
            variants={cardVariants}
            whileHover={{ y: -4 }}
            className="flex gap-4 rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow)] transition-shadow duration-200 hover:shadow-[0_10px_28px_rgba(255,79,135,0.16)]"
          >
            <span
              className={cn(
                "flex size-11 shrink-0 items-center justify-center rounded-xl",
                toneClasses[feature.tone]
              )}
            >
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h4 className="text-sm font-bold text-foreground">{feature.title}</h4>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{feature.description}</p>
            </div>
          </motion.li>
        );
      })}
    </motion.ul>
  );
}
