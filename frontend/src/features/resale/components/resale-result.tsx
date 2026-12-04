"use client";

import { Callout, PredictionCard, RangeLineChart, Section, type RangePoint } from "@/design-system";
import { formatKm, formatMAD } from "@/design-system/format";
import type { ResaleResponse } from "../api";

/** Today's value card, 5-year curve, and the year-by-year table. */
export function ResaleResult({ result }: { result: ResaleResponse }) {
  const points: RangePoint[] = result.curve.map((p) => ({
    label: p.years_ahead === 0 ? "Today" : `+${p.years_ahead}y`,
    value: p.value,
    low:   p.low,
    high:  p.high,
  }));

  return (
    <div className="space-y-6">
      {result.warnings.length > 0 ? (
        <Callout variant="warning" title="Read this estimate with care">
          <ul className="mt-1 list-disc pl-4 space-y-1">
            {result.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </Callout>
      ) : null}

      {/* Prediction card */}
      <PredictionCard
        title="Estimated resale value today"
        value={result.current.value}
        low={result.current.low}
        high={result.current.high}
        caption="Calibrated to cover 90% of real listings at these specifications."
      />

      {/* 5-year projection */}
      <Section
        title="5-year projection"
        description="The same car, older and with more kilometres. Range shows the 90% prediction interval."
      >
        <div className="rounded-[var(--fs-radius-card)] border border-[--fs-border] bg-[--fs-surface] p-4 shadow-[var(--fs-shadow-card)]">
          <RangeLineChart data={points} height={260} />
        </div>

        {/* Compact year-by-year table */}
        <div className="mt-3 w-full overflow-x-auto rounded-[var(--fs-radius-card)] border border-[--fs-border] bg-[--fs-surface] shadow-[var(--fs-shadow-card)]">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[--fs-border] bg-[--fs-surface-subtle]">
                {["Year", "Age", "Mileage", "Value", "90% Range"].map((h, i) => (
                  <th
                    key={h}
                    className={`px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[--fs-text-muted] ${i > 0 ? "text-right" : "text-left"}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.curve.map((p, i) => (
                <tr
                  key={p.years_ahead}
                  className={`border-b border-[--fs-border] last:border-0 ${i === 0 ? "bg-[--fs-accent-soft]/10" : "hover:bg-[--fs-surface-subtle]"}`}
                >
                  <td className="px-4 py-2.5 font-medium text-[--fs-text]">
                    {p.years_ahead === 0 ? "Today" : `+${p.years_ahead} year${p.years_ahead > 1 ? "s" : ""}`}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-[--fs-text-secondary]">
                    {p.age}y
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-[--fs-text-secondary]">
                    {formatKm(p.km)}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-[--fs-text]">
                    {formatMAD(p.value)}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-[--fs-text-muted]">
                    {formatMAD(p.low)} – {formatMAD(p.high)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
