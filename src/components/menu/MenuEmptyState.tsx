import { AlertTriangle, SearchX } from "lucide-react";

type Props = { variant: "empty" | "error"; message?: string; onClear?: () => void; onRetry?: () => void };

export function MenuEmptyState({ variant, message, onClear, onRetry }: Props) {
  const error = variant === "error";
  const Icon = error ? AlertTriangle : SearchX;
  return (
    <div role={error ? "alert" : "status"} className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
      <span className={`grid size-14 place-items-center rounded-full ${error ? "bg-danger/10 text-danger" : "bg-pink-light text-primary-hover"}`}>
        <Icon className="size-7" aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-xl font-extrabold">{error ? "We couldn’t load the menu" : "No pizzas match that"}</h2>
      <p className="mt-1 max-w-sm text-muted-foreground">
        {error ? message || "Something went wrong. Please try again." : "Try a different name, category or location, or clear the filters."}
      </p>
      {(error ? onRetry : onClear) && (
        <button type="button" onClick={error ? onRetry : onClear}
          className="mt-6 inline-flex h-11 items-center rounded-xl bg-primary px-6 text-[15px] font-bold text-white transition-colors hover:bg-primary-hover">
          {error ? "Try again" : "Clear Filters"}
        </button>
      )}
    </div>
  );
}