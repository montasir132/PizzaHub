import { Info } from "lucide-react";
import { PageHero } from "@/components/page-hero";

export type LegalSection = { id: string; title: string; content: React.ReactNode };

/** Visible marker for details the owner / legal counsel must confirm. */
export function ReviewNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-3 rounded-xl border border-warning/40 bg-warning/10 p-3.5 text-sm text-foreground">
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <p><strong>Needs owner / legal review:</strong> {children}</p>
    </div>
  );
}

function Toc({ sections }: { sections: LegalSection[] }) {
  return (
    <ol className="space-y-1 text-sm">
      {sections.map((s, i) => (
        <li key={s.id}>
          <a href={`#${s.id}`} className="block rounded-lg px-3 py-1.5 text-muted-foreground transition-colors hover:bg-pink-light hover:text-primary-hover">
            <span className="mr-1.5 font-semibold tabular-nums">{i + 1}.</span>{s.title}
          </a>
        </li>
      ))}
    </ol>
  );
}

export function LegalLayout({ eyebrow, title, intro, lastUpdated, sections }: {
  eyebrow: string; title: string; intro: string; lastUpdated: string; sections: LegalSection[];
}) {
  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <PageHero eyebrow={eyebrow} title={title} description={intro} />
      <p className="mt-4 text-sm text-muted-foreground">Last updated: <time>{lastUpdated}</time></p>

      <div className="mt-10 grid gap-8 lg:grid-cols-[250px_1fr] lg:gap-14">
        {/* mobile: collapsible, desktop: sticky */}
        <details className="rounded-2xl border border-border bg-card p-2 lg:hidden">
          <summary className="cursor-pointer rounded-lg px-3 py-2 text-sm font-bold">On this page</summary>
          <nav aria-label="On this page" className="mt-1"><Toc sections={sections} /></nav>
        </details>
        <nav aria-label="On this page" className="hidden lg:sticky lg:top-28 lg:block lg:self-start">
          <p className="mb-2 px-3 text-xs font-bold uppercase tracking-wide text-muted-foreground">On this page</p>
          <Toc sections={sections} />
        </nav>

        <article className="max-w-3xl">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="scroll-mt-28 border-b border-border py-8 first:pt-0 last:border-b-0">
              <h2 className="mb-4 flex items-baseline gap-2.5 text-xl font-extrabold text-foreground">
                <span className="text-primary-hover tabular-nums">{i + 1}.</span>{s.title}
              </h2>
              <div className="space-y-3 text-[15px] leading-7 text-muted-foreground [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5 [&_a]:font-semibold [&_a]:text-primary-hover [&_a]:underline">
                {s.content}
              </div>
            </section>
          ))}
        </article>
      </div>
    </main>
  );
}