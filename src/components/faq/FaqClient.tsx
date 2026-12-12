"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, LifeBuoy, Search, SearchX } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { FAQ_CATEGORIES, FaqCategory, FAQS } from "./faq-data";

export function FaqClient() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<FaqCategory | "All">("All");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQS.filter(
      (f) => (category === "All" || f.category === category) && (!q || `${f.q} ${f.a}`.toLowerCase().includes(q)),
    );
  }, [query, category]);

  const chip = (active: boolean) =>
    `rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
      active ? "border-primary bg-primary text-white" : "border-border bg-card text-foreground hover:bg-muted"
    }`;

  return (
    <>
      <div className="relative mt-8 max-w-xl">
        <label htmlFor="faq-search" className="sr-only">Search questions</label>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input
          id="faq-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Search questions…"
          className="h-12 w-full rounded-xl border border-border bg-card pl-11 pr-4 text-[15px] outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15"
        />
      </div>

      <div role="group" aria-label="Filter by category" className="mt-5 flex flex-wrap gap-2">
        {(["All", ...FAQ_CATEGORIES] as const).map((c) => (
          <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className={chip(category === c)}>
            {c}
          </button>
        ))}
      </div>

      <p className="mt-6 text-sm text-muted-foreground" role="status" aria-live="polite">
        {results.length} {results.length === 1 ? "question" : "questions"} found
      </p>

      {results.length ? (
        <Accordion className="mt-3 max-w-3xl space-y-3">
          {results.map((f) => (
            <AccordionItem key={f.id} value={f.id} className="rounded-2xl border! border-border! bg-card px-5 transition-colors data-[state=open]:border-primary/50! data-open:border-primary/50!">
              <AccordionTrigger className="gap-4 py-4 text-left text-[15px] font-bold hover:no-underline">
                <span>
                  {f.q}
                  <span className="mt-1 block text-xs font-semibold text-primary-hover">{f.category}</span>
                </span>
              </AccordionTrigger>
              <AccordionContent className="text-[15px] leading-7 text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      ) : (
        <div className="mt-3 flex max-w-3xl flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
          <SearchX className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="mt-3 font-bold">No matching questions</p>
          <p className="mt-1 text-sm text-muted-foreground">Try a different word, or ask us directly below.</p>
        </div>
      )}

      <section className="mt-14 flex max-w-3xl flex-col items-start gap-4 rounded-2xl border border-border bg-pink-light p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-4">
          <LifeBuoy className="mt-0.5 size-6 shrink-0 text-primary-hover" aria-hidden="true" />
          <div>
            <h2 className="font-extrabold">Still need help?</h2>
            <p className="text-sm text-muted-foreground">Can’t find your answer? Send us a message.</p>
          </div>
        </div>
        <Link href="/contact" className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-[15px] font-bold text-white shadow-[var(--shadow)] transition-colors hover:bg-primary-hover">
          Contact Support <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </section>
    </>
  );
}