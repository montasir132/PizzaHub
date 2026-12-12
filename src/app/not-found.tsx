import { PizzaIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found | PizzaHub" };

export default function NotFound() {
  const btn = "inline-flex h-12 items-center justify-center rounded-xl px-6 text-[15px] font-bold transition-colors";
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <div className="flex items-center gap-2 text-[96px] font-extrabold leading-none tracking-tight text-foreground sm:text-[128px]">
        4<PizzaIcon className="size-[84px] sm:size-[112px]" />4
      </div>
      <h1 className="mt-6 text-3xl font-extrabold tracking-tight">This slice is missing</h1>
      <p className="mt-3 text-lg leading-7 text-muted-foreground">
        The page you’re looking for doesn’t exist or may have moved. Let’s get you back to something delicious.
      </p>
      <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Link href="/" className={`${btn} bg-primary text-white shadow-[var(--shadow)] hover:bg-primary-hover`}>Back to Home</Link>
        <Link href="/menu" className={`${btn} border border-border bg-card hover:bg-muted`}>Browse Menu</Link>
      </div>
      <p className="mt-8 text-sm text-muted-foreground">
        Think this is a mistake? <Link href="/contact" className="font-semibold text-primary-hover underline">Contact us</Link>.
      </p>
    </main>
  );
}
