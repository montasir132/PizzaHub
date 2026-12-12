import type { Metadata } from "next";
import { FaqClient } from "@/components/faq/FaqClient";
import { PageHero } from "@/components/page-hero";

export const metadata: Metadata = { title: "FAQ | PizzaHub", description: "Answers to common questions about ordering with PizzaHub." };

export default function FaqPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <PageHero eyebrow="FAQ" title="Frequently Asked Questions" description="Quick answers about ordering, accounts and vendors." />
      <FaqClient />
    </main>
  );
}
