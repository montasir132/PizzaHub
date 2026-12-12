export function MenuLoading({ count = 6 }: { count?: number }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <li key={i} className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="aspect-4/3 animate-pulse bg-muted" />
          <div className="space-y-3 p-4">
            <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
            <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
            <div className="h-3 w-full animate-pulse rounded bg-muted" />
            <div className="flex items-center justify-between pt-2">
              <div className="h-6 w-16 animate-pulse rounded bg-muted" />
              <div className="h-10 w-24 animate-pulse rounded-xl bg-muted" />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}