import { AlertCircle, Inbox } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function LoadingState({ rows = 3, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("space-y-3", className)} aria-busy="true" aria-label="Loading…">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="h-14 w-full animate-pulse rounded-[var(--fs-radius-card)] bg-[--fs-surface-subtle]"
          style={{ animationDelay: `${i * 80}ms` }}
        />
      ))}
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[var(--fs-radius-card)] border border-dashed border-[--fs-border] bg-[--fs-surface] p-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[--fs-surface-subtle]">
        <Inbox className="h-5 w-5 text-[--fs-text-muted]" />
      </div>
      <div>
        <p className="text-sm font-semibold text-[--fs-text]">{title}</p>
        {hint ? (
          <p className="mt-1 text-sm text-[--fs-text-muted] max-w-xs">{hint}</p>
        ) : null}
      </div>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
  retryLabel = "Try again",
}: {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}): ReactNode {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[var(--fs-radius-card)] border border-[--fs-danger-soft] bg-[--fs-danger-soft] p-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/60">
        <AlertCircle className="h-5 w-5 text-[--fs-danger]" />
      </div>
      <div>
        <p className="text-sm font-semibold text-[--fs-danger]">Something went wrong</p>
        <p className="mt-1 text-sm text-[--fs-text-secondary]">{message}</p>
      </div>
      {onRetry ? (
        <button
          onClick={onRetry}
          className="mt-1 inline-flex h-8 items-center rounded-full border border-[--fs-danger]/30 bg-white/70 px-4 text-xs font-medium text-[--fs-danger] transition-colors hover:bg-white"
        >
          {retryLabel}
        </button>
      ) : null}
    </div>
  );
}
