"use client";

import { motion, type Variants } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronRight, Flame, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { heroImage, trustIndicators, toneClasses } from "./home-data";

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.1 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] } },
};

const imageVariants: Variants = {
  hidden: { opacity: 0, scale: 0.94, y: 20 },
  show: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] } },
};

const floatTransition = { duration: 3.2, repeat: Infinity, ease: "easeInOut" as const };

export default function HeroSection() {
  return (
    <section aria-labelledby="hero-heading" className="relative overflow-hidden">
      {/* decorative background blobs */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-32 -right-24 size-72 rounded-full bg-pink-light" />
        <div className="absolute top-40 -left-28 size-56 rounded-full bg-secondary/10" />
        <div className="absolute bottom-0 left-1/2 size-40 -translate-x-1/2 rounded-full bg-pink-light/60 blur-2xl" />
      </div>

      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-24">
        {/* ---------- copy ---------- */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="flex flex-col items-start gap-6"
        >
          <motion.span
            variants={itemVariants}
            className="inline-flex items-center gap-2 rounded-full bg-pink-light px-4 py-1.5 text-sm font-semibold text-primary"
          >
            <Sparkles className="size-4" aria-hidden="true" />
            Freshly Baked, Delivered Fast
          </motion.span>

          <motion.h1
            id="hero-heading"
            variants={itemVariants}
            className="text-4xl font-extrabold leading-[1.1] tracking-tight text-foreground sm:text-5xl lg:text-6xl"
          >
            Craving Something{" "}
            <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              Delicious?
            </span>
          </motion.h1>

          <motion.p
            variants={itemVariants}
            className="max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg"
          >
            Hand-tossed pizzas made with the freshest ingredients, baked to perfection and delivered
            straight to your door.
          </motion.p>

          <motion.div variants={itemVariants} className="flex flex-wrap gap-4">
            <Button
              nativeButton={false}
              className="group h-12 gap-2 rounded-full px-8 text-base font-semibold"
              render={<Link href="/menu" />}
            >
              Order Now
              <ArrowRight
                className="size-4 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Button>
            <Button
              nativeButton={false}
              variant="outline"
              className="h-12 gap-2 rounded-full border-primary/40 px-8 text-base font-semibold text-primary hover:border-primary hover:bg-pink-light hover:text-primary"
              render={<Link href="/menu" />}
            >
              Explore Menu
              <ChevronRight className="size-4" aria-hidden="true" />
            </Button>
          </motion.div>

          <motion.ul
            variants={itemVariants}
            className="mt-2 flex flex-wrap gap-x-6 gap-y-3"
            aria-label="Why order from PizzaHub"
          >
            {trustIndicators.map(({ icon: Icon, label, tone }) => (
              <li key={label} className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <span className={`flex size-8 items-center justify-center rounded-full ${toneClasses[tone]}`}>
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                {label}
              </li>
            ))}
          </motion.ul>
        </motion.div>

        {/* ---------- image ---------- */}
        <motion.div
          variants={imageVariants}
          initial="hidden"
          animate="show"
          className="relative mx-auto w-full max-w-xl lg:max-w-none"
        >
          {/* decorative pink ring */}
          <div
            aria-hidden="true"
            className="absolute -inset-4 -z-10 rounded-[2.5rem] border-2 border-dashed border-primary/30"
          />
          <div
            aria-hidden="true"
            className="absolute -right-4 -top-4 -z-10 size-24 rounded-full bg-secondary/15"
          />

          <div className="relative overflow-hidden rounded-[2rem] shadow-[0_24px_60px_rgba(44,44,44,0.16)]">
            <Image
              src={heroImage.src}
              alt={heroImage.alt}
              width={1400}
              height={933}
              priority
              sizes="(min-width: 1024px) 50vw, 92vw"
              className="h-auto w-full object-cover"
            />
          </div>

          {/* floating "Fresh & Hot" badge */}
          <motion.div
            aria-hidden="true"
            animate={{ y: [0, -10, 0] }}
            transition={floatTransition}
            className="absolute -bottom-5 left-4 flex items-center gap-2 rounded-2xl bg-card px-4 py-3 shadow-[0_12px_30px_rgba(44,44,44,0.14)] sm:left-6"
          >
            <span className="flex size-9 items-center justify-center rounded-full bg-secondary/10 text-secondary">
              <Flame className="size-5" aria-hidden="true" />
            </span>
            <span className="text-sm font-bold text-foreground">Fresh &amp; Hot</span>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
