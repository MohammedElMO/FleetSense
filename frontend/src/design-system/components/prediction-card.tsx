import { Sparkles } from "lucide-react";
import { formatMAD } from "@/design-system/format";

/**
 * The primary prediction output — dominant value with 90% range.
 * Always use this component to show any ML prediction; never show a bare number.
 */
export function PredictionCard({
  title,
  value,
  low,
  high,
  caption,
  rangeLabel = "90% range",
}: {
  title: string;
  value: number;
  low: number;
  high: number;
  caption?: string;
  rangeLabel?: string;
}) {
  const spread = high - low;
  const lowPct  = Math.round(((value - low)  / spread) * 100);
  const highPct = Math.round(((high - value) / spread) * 100);

  return (
    <div className="rounded-[var(--fs-radius-card)] border border-[--fs-border] bg-[--fs-surface] p-6 shadow-[var(--fs-shadow-card)]">
      {/* AI badge + label */}
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-wider text-[--fs-text-muted]">
          {title}
        </p>
        <span className="inline-flex items-center gap-1 rounded-full bg-[--fs-accent-soft] px-2 py-0.5 text-[10px] font-semibold text-[--fs-accent-strong]">
          <Sparkles className="h-2.5 w-2.5" />
          AI estimate
        </span>
      </div>

      {/* Main value */}
      <p
        className="mt-3 text-[36px] font-bold leading-none tabular-nums text-[--fs-text]"
        style={{ fontFamily: "var(--fs-font-heading)" }}
      >
        {formatMAD(value)}
      </p>

      {/* Range bar */}
      <div className="mt-4 space-y-1.5">
        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[--fs-surface-subtle]">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-[--fs-chart-blue-soft]"
            style={{ width: "100%" }}
          />
          <div
            className="absolute inset-y-0 rounded-full bg-[--fs-chart-blue]"
            style={{
              left: `${lowPct}%`,
              right: `${highPct}%`,
            }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] tabular-nums text-[--fs-text-muted]">
          <span>{formatMAD(low)}</span>
          <span className="text-[--fs-text-secondary] font-medium">{rangeLabel}</span>
          <span>{formatMAD(high)}</span>
        </div>
      </div>

      {caption ? (
        <p className="mt-3 text-[11px] text-[--fs-text-muted]">{caption}</p>
      ) : null}
    </div>
  );
}
