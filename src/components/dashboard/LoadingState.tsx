import { Loader2 } from "lucide-react";
import { cn } from "cn";

/** Inline spinner with an accessible label. */
export function Spinner({ label, className }: { label?: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground", className)}>
      <Loader2 className="size-5 animate-spin text-primary" aria-hidden="true" />
      {label ? <span>{label}</span> : null}
      {label ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}

interface LoadingStateProps {
  label?: string;
  className?: string;
}

/** Centered card used while a dashboard section is fetching. */
export default function LoadingState({ label = "Loading…", className }: LoadingStateProps) {
  return (
    <div
      role="status"
      className={cn(
        "flex min-h-40 flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-8 text-center",
        className
      )}
    >
      <Loader2 className="size-7 animate-spin text-primary" aria-hidden="true" />
      <p className="text-sm font-semibold text-muted-foreground">{label}</p>
      <span className="sr-only">{label}</span>
    </div>
  );
}
