export function PageHero({ eyebrow, title, description }: { eyebrow?: string; title: string; description?: string }) {
  return (
    <div className="max-w-2xl">
      {eyebrow && (
        <p className="mb-3 inline-block rounded-full bg-pink-light px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary-hover">
          {eyebrow}
        </p>
      )}
      <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">{title}</h1>
      {description && <p className="mt-4 text-lg leading-7 text-muted-foreground">{description}</p>}
    </div>
  );
}
