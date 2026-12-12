import type { Metadata } from "next";
import { Suspense } from "react";
import { MenuPage } from "@/components/menu/MenuPage";
import { MenuLoading } from "@/components/menu/MenuLoading";

export const metadata: Metadata = { title: "Menu | PizzaHub", description: "Browse pizzas from PizzaHub vendors and order online." };

export default function Page() {
  // useSearchParams() in MenuPage needs a Suspense boundary
  return (
    <Suspense fallback={<main className="mx-auto max-w-7xl px-4 py-16"><MenuLoading /></main>}>
      <MenuPage />
    </Suspense>
  );
}