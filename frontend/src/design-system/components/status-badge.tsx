import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const VARIANTS = {
  active: { label: "Active", className: "bg-primary/10 text-primary border-primary/30" },
  passive: { label: "Passive", className: "bg-muted text-muted-foreground border-border" },
  ready: { label: "Ready", className: "bg-success/10 text-success border-success/30" },
  planned: { label: "Planned", className: "bg-muted text-muted-foreground border-border" },
  ml: { label: "ML model", className: "bg-chart-1/10 text-chart-1 border-chart-1/30" },
  stats: { label: "Statistics", className: "bg-chart-2/10 text-chart-2 border-chart-2/30" },
  finance: { label: "Finance", className: "bg-chart-3/10 text-chart-3 border-chart-3/30" },
  simulation: { label: "Simulation", className: "bg-chart-4/10 text-chart-4 border-chart-4/30" },
  optimization: { label: "Optimization", className: "bg-chart-4/10 text-chart-4 border-chart-4/30" },
  bigdata: { label: "Big data", className: "bg-chart-5/10 text-chart-5 border-chart-5/30" },
} as const;

export type StatusBadgeVariant = keyof typeof VARIANTS;

/** Small labelled badge: active/passive, ready/planned, ml/stats/... */
export function StatusBadge({
  variant,
  className,
}: {
  variant: StatusBadgeVariant;
  className?: string;
}) {
  const v = VARIANTS[variant];
  return (
    <Badge variant="outline" className={cn("text-[10px] px-1.5 py-0", v.className, className)}>
      {v.label}
    </Badge>
  );
}
