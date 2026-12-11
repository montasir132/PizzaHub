export default function NavbarSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="mx-auto hidden max-w-7xl lg:block">
        <div className="flex h-16 items-center justify-between rounded-2xl border border-border bg-card px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-full bg-muted motion-safe:animate-pulse" />
            <div className="h-6 w-28 rounded-md bg-muted motion-safe:animate-pulse" />
          </div>
          <div className="flex items-center gap-3">
            <div className="h-9 w-16 rounded-lg bg-muted motion-safe:animate-pulse" />
            <div className="h-9 w-24 rounded-lg bg-muted motion-safe:animate-pulse" />
            <div className="h-9 w-20 rounded-lg bg-muted motion-safe:animate-pulse" />
            <div className="h-9 w-16 rounded-lg bg-muted motion-safe:animate-pulse" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-9 w-20 rounded-lg bg-muted motion-safe:animate-pulse" />
            <div className="h-9 w-24 rounded-lg bg-muted motion-safe:animate-pulse" />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl lg:hidden">
        <div className="flex h-14 items-center justify-between rounded-2xl border border-border bg-card px-4">
          <div className="flex items-center gap-2">
            <div className="size-7 rounded-full bg-muted motion-safe:animate-pulse" />
            <div className="h-5 w-24 rounded-md bg-muted motion-safe:animate-pulse" />
          </div>
          <div className="flex items-center gap-2">
            <div className="size-9 rounded-lg bg-muted motion-safe:animate-pulse" />
            <div className="size-9 rounded-lg bg-muted motion-safe:animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}
