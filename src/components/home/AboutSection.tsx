"use client";

import { motion, type Variants } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Heart, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import FeatureHighlights from "./FeatureHighlights";
import { aboutImage } from "./home-data";

const reveal: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] } },
};

const imageReveal: Variants = {
  hidden: { opacity: 0, scale: 0.95, x: -20 },
  show: { opacity: 1, scale: 1, x: 0, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] } },
};

export default function AboutSection() {
  return (
    <section 
      id="about"
      aria-labelledby="about-heading"
      className="relative overflow-hidden bg-muted/40"
    >
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        {/* ---------- section intro ---------- */}
        <motion.div
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1 } } }}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.5 }}
          className="mx-auto max-w-2xl text-center"
        >
          <motion.span
            variants={reveal}
            className="inline-flex items-center gap-2 rounded-full bg-pink-light px-4 py-1.5 text-sm font-semibold text-primary"
          >
            <Heart className="size-4" aria-hidden="true" />
            About PizzaHub
          </motion.span>
          <motion.h2
            id="about-heading"
            variants={reveal}
            className="mt-4 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl"
          >
            More Than Pizza,{" "}
            <span className="text-primary">It&apos;s Happiness.</span>
          </motion.h2>
          <motion.p variants={reveal} className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
            We&apos;re passionate about crafting delicious pizzas with the freshest ingredients and
            delivering them with care. Every bite is made to bring people together.
          </motion.p>
        </motion.div>

        {/* ---------- two-column content ---------- */}
        <div className="mt-14 grid items-center gap-10 lg:mt-16 lg:grid-cols-2 lg:gap-14">
          {/* left: photography */}
          <motion.div
            variants={imageReveal}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.3 }}
            className="relative mx-auto w-full max-w-xl lg:max-w-none"
          >
            <div
              aria-hidden="true"
              className="absolute -bottom-5 -left-5 -z-10 size-28 rounded-full bg-pink-light"
            />
            <div
              aria-hidden="true"
              className="absolute -right-4 -top-4 -z-10 size-20 rotate-12 rounded-2xl bg-secondary/15"
            />
            <div className="relative overflow-hidden rounded-[2rem] shadow-[0_20px_50px_rgba(44,44,44,0.14)]">
              <Image
                src={aboutImage.src}
                alt={aboutImage.alt}
                width={1400}
                height={933}
                sizes="(min-width: 1024px) 50vw, 92vw"
                className="h-auto w-full object-cover"
              />
            </div>
            {/* floating accent chip */}
            <motion.div
              aria-hidden="true"
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -top-5 left-5 flex items-center gap-2 rounded-2xl bg-card px-4 py-3 shadow-[0_12px_30px_rgba(44,44,44,0.14)]"
            >
              <span className="flex size-9 items-center justify-center rounded-full bg-pink-light text-primary">
                <Sparkles className="size-5" aria-hidden="true" />
              </span>
              <span className="text-sm font-bold text-foreground">Made with passion</span>
            </motion.div>
          </motion.div>

          {/* right: copy + features */}
          <motion.div
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.1, delayChildren: 0.1 } } }}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.3 }}
            className="flex flex-col items-start gap-6"
          >
            <motion.span
              variants={reveal}
              className="inline-flex items-center gap-2 rounded-full bg-pink-light px-4 py-1.5 text-sm font-semibold text-primary"
            >
              Why PizzaHub
            </motion.span>
            <motion.h3
              variants={reveal}
              className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl"
            >
              Made with Passion, <span className="text-secondary">Served with Love.</span>
            </motion.h3>
            <motion.p variants={reveal} className="text-base leading-relaxed text-muted-foreground">
              From hand-tossed dough to the final delivery, we take care of every detail to make
              your pizza experience delightful.
            </motion.p>

            <FeatureHighlights className="w-full" />

            <motion.div variants={reveal}>
              <Button
                nativeButton={false}
                className="group h-12 gap-2 rounded-full px-8 text-base font-semibold"
                render={<Link href="/menu" />}
              >
                Explore Our Menu
                <ArrowRight
                  className="size-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
