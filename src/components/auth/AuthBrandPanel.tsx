"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { motion } from "motion/react";
import { Sparkles } from "lucide-react";
import NavbarLogo from "@/components/shared/navbar/NavbarLogo";
import { heroImage } from "@/components/home/home-data";
import {
  BRAND_HIGHLIGHTS,
  SIGN_IN_HIGHLIGHTS,
  fieldVariants,
  staggerContainer,
  type BrandHighlight,
} from "./auth-data";

type AuthBrandVariant = "sign-up" | "sign-in";

interface BrandCopy {
  heading: ReactNode;
  description: string;
  highlights: readonly BrandHighlight[];
}

const BRAND_COPY: Record<AuthBrandVariant, BrandCopy> = {
  "sign-up": {
    heading: (
      <>
        Join <span className="text-primary">PizzaHub</span> Today!
      </>
    ),
    description:
      "Create your account and discover delicious pizzas, exciting flavors, and convenient food delivery.",
    highlights: BRAND_HIGHLIGHTS,
  },
  "sign-in": {
    heading: (
      <>
        Welcome Back to <span className="text-primary">PizzaHub</span>!
      </>
    ),
    description:
      "Your favorite flavors are just a few clicks away. Sign in and enjoy delicious pizza delivered with care.",
    highlights: SIGN_IN_HIGHLIGHTS,
  },
};

interface AuthBrandPanelProps {
  /** Which auth page's copy to show; defaults to the sign-up wording. */
  variant?: AuthBrandVariant;
}

/**
 * Brand side of the auth pages: logo, heading, pizza photo reveal and
 * three value highlights. Highlights stay hidden on the smallest screens
 * so the mobile brand block stays compact.
 */
export default function AuthBrandPanel({ variant = "sign-up" }: AuthBrandPanelProps) {
  const { heading, description, highlights } = BRAND_COPY[variant];
  return (
    <div className="relative z-10 flex w-full max-w-2xl flex-col gap-6 px-5 py-8 sm:px-8 sm:py-10 lg:px-12 lg:py-14">
      {/* soft decorative glows */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 size-72 rounded-full bg-primary/15 blur-3xl" />
        <div className="absolute -bottom-16 -right-20 size-64 rounded-full bg-secondary/12 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_15%,rgba(255,255,255,0.7),transparent_45%)]" />
      </div>

      <div className="relative flex flex-col gap-5">
        <NavbarLogo className="text-xl" iconClassName="size-9" />

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        >
          <h2 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            {heading}
          </h2>
          <p className="mt-2 max-w-lg text-sm leading-6 text-foreground/70 sm:text-base">
            {description}
          </p>
        </motion.div>

        {/* pizza photo with a clip-path reveal */}
        <motion.div
          initial={{ opacity: 0, clipPath: "inset(0 0 100% 0 round 1.5rem)" }}
          animate={{ opacity: 1, clipPath: "inset(0 0 0% 0 round 1.5rem)" }}
          transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-3xl border border-white/70 shadow-[var(--shadow)]"
        >
          <motion.div
            initial={{ scale: 1.08 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <Image
              src={heroImage.src}
              alt={heroImage.alt}
              width={1120}
              height={720}
              priority
              sizes="(min-width: 1024px) 46vw, 92vw"
              className="h-40 w-full object-cover sm:h-56 lg:h-64"
            />
          </motion.div>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/50 to-transparent p-3 pt-10">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-bold text-foreground shadow-sm">
              <Sparkles aria-hidden="true" className="size-3.5 text-secondary" />
              Freshly baked, delivered hot
            </span>
          </div>
        </motion.div>
      </div>

      <motion.ul
        variants={staggerContainer}
        initial="hidden"
        animate="show"
        className="relative hidden flex-col gap-3 sm:flex"
      >
        {highlights.map((highlight) => (
          <motion.li
            key={highlight.id}
            variants={fieldVariants}
            className="flex items-start gap-3 rounded-2xl border border-white/70 bg-white/75 p-3.5 backdrop-blur-sm"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-pink-light text-primary ring-1 ring-primary/15">
              <highlight.icon aria-hidden="true" className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold">{highlight.title}</span>
              <span className="mt-0.5 block text-xs leading-5 text-foreground/65">{highlight.description}</span>
            </span>
          </motion.li>
        ))}
      </motion.ul>
    </div>
  );
}
