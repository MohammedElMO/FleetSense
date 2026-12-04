import { cn } from "@/lib/utils";

const VARIANTS = {
  active:       { label: "Active",       cls: "bg-[--fs-info-soft] text-[--fs-info] border-transparent" },
  passive:      { label: "Passive",      cls: "bg-[--fs-surface-subtle] text-[--fs-text-muted] border-transparent" },
  ready:        { label: "Ready",        cls: "bg-[--fs-success-soft] text-[--fs-success] border-transparent" },
  planned:      { label: "Planned",      cls: "bg-[--fs-surface-subtle] text-[--fs-text-muted] border-transparent" },
  ml:           { label: "ML model",     cls: "bg-[--fs-accent-soft] text-[--fs-accent-strong] border-transparent" },
  stats:        { label: "Statistics",   cls: "bg-[--fs-surface-subtle] text-[--fs-text-secondary] border-transparent" },
  finance:      { label: "Finance",      cls: "bg-[--fs-warning-soft] text-[--fs-warning] border-transparent" },
  simulation:   { label: "Simulation",   cls: "bg-[--fs-surface-subtle] text-[--fs-text-secondary] border-transparent" },
  optimization: { label: "Optimization", cls: "bg-[--fs-surface-subtle] text-[--fs-text-secondary] border-transparent" },
  bigdata:      { label: "Big data",     cls: "bg-[--fs-surface-subtle] text-[--fs-text-secondary] border-transparent" },
} as const;

export type StatusBadgeVariant = keyof typeof VARIANTS;

export function StatusBadge({
  variant,
  className,
}: {
  variant: StatusBadgeVariant;
  className?: string;
}) {
  const v = VARIANTS[variant];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold leading-none",
        v.cls,
        className,
      )}
    >
      {v.label}
    </span>
  );
}
