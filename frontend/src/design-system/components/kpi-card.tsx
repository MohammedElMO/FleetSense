import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** One key number with a label and optional hint. */
export function KpiCard({
  label,
  value,
  hint,
  accent,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  accent?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-[var(--fs-radius-card)] border border-[--fs-border] bg-[--fs-surface] px-5 py-4",
        "shadow-[var(--fs-shadow-card)]",
        accent && "border-[--fs-accent-soft] bg-[--fs-accent-soft]/30",
        className,
      )}
    >
      <p className="text-[11px] font-medium uppercase tracking-wider text-[--fs-text-muted]">
        {label}
      </p>
      <p
        className={cn(
          "mt-2 text-[28px] font-bold leading-none tabular-nums",
          accent ? "text-[--fs-accent-strong]" : "text-[--fs-text]",
        )}
        style={{ fontFamily: "var(--fs-font-heading)" }}
      >
        {value}
      </p>
      {hint ? (
        <p className="mt-1.5 text-[11px] text-[--fs-text-muted]">{hint}</p>
      ) : null}
    </div>
  );
}
