import type { Pizza } from "@/lib/menu-api";
import { PizzaCard } from "./PizzaCard";

export function MenuGrid({ items, onOpen, dimmed }: { items: Pizza[]; onOpen: (id: string) => void; dimmed?: boolean }) {
  return (
    <ul aria-busy={dimmed || undefined} className={`grid gap-5 sm:grid-cols-2 xl:grid-cols-3 transition-opacity ${dimmed ? "opacity-60" : ""}`}>
      {items.map((p, i) => (
        <li key={p.id} className="flex"><div className="flex w-full"><PizzaCard pizza={p} index={i} onOpen={onOpen} /></div></li>
      ))}
    </ul>
  );
}