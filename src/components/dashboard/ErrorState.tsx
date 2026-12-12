import { AlertCircle, RefreshCw } from "lucide-react";
import { cn } from "cn";

interface ErrorStateProps {
  title?: string;
  /** Server error message (already human-readable from the API). */
  message?: string;
  onRetry?: () => void;
  className?: string;
}

/**
 * Failed-fetch card. Shows the API's own message when available so
 * auth/validation failures (e.g. 401/403 from protected admin routes)
 * surface exactly what the backend said.
 */
export default function ErrorState({ title = "Something went wrong", message, onRetry, className }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-2xl border border-danger/30 bg-danger/5 px-6 py-10 text-center",
        className
      )}
    >
      <span className="mb-1 inline-flex size-12 items-center justify-center rounded-full bg-danger/10 text-danger">
        <AlertCircle className="size-6" aria-hidden="true" />
      </span>
      <h3 className="text-base font-extrabold text-foreground">{title}</h3>
      {message ? <p className="max-w-md text-sm leading-6 text-muted-foreground">{message}</p> : null}
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-bold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <RefreshCw className="size-4" aria-hidden="true" /> Try again
        </button>
      ) : null}
    </div>
  );
}
