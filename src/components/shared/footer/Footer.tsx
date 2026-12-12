"use client";

import { motion, type Variants } from "motion/react";
import FooterBrand from "./FooterBrand";
import FooterContact from "./FooterContact";
import FooterLinks from "./FooterLinks";
import { quickLinks, supportLinks } from "./footer-data";
import Link from "next/link";

const columnVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } },
};

const gridVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};

export default function Footer() {
  return (
    <footer className="border-t border-border bg-muted">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <motion.div
          variants={gridVariants}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.15 }}
          className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8"
        >
          <motion.div variants={columnVariants}>
            <FooterBrand />
          </motion.div>
          <motion.div variants={columnVariants}>
            <FooterLinks title="Quick Links" links={quickLinks} />
          </motion.div>
          <motion.div variants={columnVariants}>
            <FooterLinks title="Customer Support" links={supportLinks} />
          </motion.div>
          <motion.div variants={columnVariants}>
            <FooterContact />
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-12 border-t border-border pt-6"
        >
          <p className="text-center text-sm text-muted-foreground">
            © 2027 <span className="font-semibold text-primary"><Link href="/">PizzaHub</Link></span>. All rights
            reserved.
          </p>
        </motion.div>
      </div>
    </footer>
  );
}
