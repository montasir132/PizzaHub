export function MenuHeader({ total, loading }: { total: number | null; loading: boolean }) {
  return (
    <header className="max-w-2xl">
      <p className="mb-3 inline-block rounded-full bg-pink-light px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary-hover">Menu</p>
      <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">Explore the Menu</h1>
      <p className="mt-4 text-lg leading-7 text-muted-foreground">
        Pizzas from our vendors. Search by name, narrow by category or location, then order without leaving the page.
      </p>
      <p className="mt-3 text-sm font-semibold text-muted-foreground" aria-live="polite">
        {loading ? "Loading pizzas…" : total !== null ? `${total} ${total === 1 ? "pizza" : "pizzas"} available` : ""}
      </p>
    </header>
  );
}