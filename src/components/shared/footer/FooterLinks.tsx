"use client";

import Link from "next/link";
import { motion } from "motion/react";
import type { FooterLink } from "./footer-data";

interface FooterLinksProps {
  title: string;
  links: readonly FooterLink[];
}

export default function FooterLinks({ title, links }: FooterLinksProps) {
  return (
    <nav aria-label={title}>
      <h3 className="text-sm font-extrabold tracking-wide text-foreground uppercase">
        {title}
        <span aria-hidden="true" className="mt-2 block h-0.5 w-8 rounded-full bg-secondary" />
      </h3>
      <ul className="mt-4 space-y-3">
        {links.map(({ label, href }) => (
          <li key={label}>
            <motion.span
              className="inline-block"
              whileHover={{ x: 5 }}
              transition={{ type: "spring", stiffness: 400, damping: 28 }}
            >
              <Link
                href={href}
                className="text-sm text-muted-foreground outline-none transition-colors duration-200 hover:text-primary focus-visible:rounded-sm focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {label}
              </Link>
            </motion.span>
          </li>
        ))}
      </ul>
    </nav>
  );
}
