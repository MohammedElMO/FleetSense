"use client";

import { useState } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { KpiCard, ModelCard } from "@/design-system";
import { formatNumber, formatPercent } from "@/design-system/format";
import type { components } from "@/lib/api/schema";

export type HourlyReport = components["schemas"]["HourlyReport"];
const names: Record<string, string> = {
  weekly: "Same hour last week", lightgbm: "LightGBM", random_forest: "Random Forest", xgboost: "XGBoost",
};
const label = (id: string) => names[id] ?? id;
const decimal = (n: number) => formatNumber(n, 2);
const dateLabel = (day: string) => new Date(day + "T12:00:00Z").toLocaleDateString("en-GB", {
  weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
});

export function Comparison({ report }: { report: HourlyReport }) {
  const scores = Object.entries(report.scores).sort(([, a], [, b]) => a.cv_mae - b.cv_mae);
  return (
    <ModelCard title="Model comparison · full test period">
      <p className="mb-4 text-sm">
        {label(report.champion)} had the lowest validation error. MAE is the average absolute miss in trip starts per hour.
        RMSE gives larger misses more weight. Lower is better for both.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap text-right text-sm tabular-nums">
          <thead><tr><th className="text-left">Method</th>
            {["Validation MAE", "Test MAE", "Test RMSE", "Range coverage"].map(h => <th key={h} className="px-3">{h}</th>)}
          </tr></thead>
          <tbody>{scores.map(([id, score]) => (
            <tr key={id} className={"border-t border-[--fs-border] [&>td]:px-3 " +
              (id === report.champion ? "bg-[var(--fs-accent-soft)] text-[var(--fs-accent-strong)]" : "")}>
              <th className="py-3 text-left">{label(id)}</th>
              <td>{decimal(score.cv_mae)}</td><td>{decimal(score.mae)}</td>
              <td>{decimal(score.rmse)}</td><td>{formatPercent(score.coverage)}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-[--fs-text-secondary]">
        Coverage is the share of actual counts inside the forecast ranges. The target was {formatPercent(report.coverage_target, 0)}.
      </p>
    </ModelCard>
  );
}

export function HourlyLab({ report }: { report: HourlyReport }) {
  const dates = Array.from(new Set(report.points.map(p => p.hour.slice(0, 10))));
  const [day, setDay] = useState(dates[0]);
  const [model, setModel] = useState(report.champion);
  const [slot, setSlot] = useState(0);
  // Keep the saved Italian wall time and offset, regardless of browser timezone.
  const hours = report.points.filter(p => p.hour.startsWith(day));
  const rows = hours.map(p => {
    const clock = p.hour.slice(11, 16);
    const repeated = hours.filter(h => h.hour.slice(11, 16) === clock).length > 1;
    const { value, low, high } = p.forecasts[model];
    return {
      time: repeated ? clock + " UTC" + p.hour.slice(19) : clock,
      actual: p.actual, predicted: value, low, high, range: [low, high],
    };
  });
  const row = rows[slot];
  const error = row.predicted - row.actual;
  const total = rows.reduce((sum, r) => sum + r.actual, 0);
  const avgError = rows.reduce((sum, r) => sum + Math.abs(r.predicted - r.actual), 0) / rows.length;

  return (
    <div className="min-w-0 space-y-5">
      <ModelCard title="Turin, Italy · Hourly trip starts">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="min-w-0 space-y-1 text-sm font-medium">Test day
            <select className="fs-input fs-select w-full" value={day}
              onChange={e => { setDay(e.target.value); setSlot(0); }}>
              {dates.map(d => <option key={d} value={d}>{dateLabel(d)}</option>)}
            </select>
          </label>
          <label className="min-w-0 space-y-1 text-sm font-medium">Forecast method
            <select className="fs-input fs-select w-full" value={model} onChange={e => setModel(e.target.value)}>
              {Object.keys(report.scores).map(id =>
                <option key={id} value={id}>{label(id)}{id === report.champion ? " · Champion" : ""}</option>)}
            </select>
          </label>
        </div>
        <p className="mt-4 text-sm">{formatNumber(total)} actual starts · {decimal(avgError)} average absolute error for this day</p>
        <ChartContainer className="my-3 w-full" style={{ height: 275 }} config={{
          predicted: { label: "Forecast", color: "var(--fs-accent)" },
          actual: { label: "Actual", color: "#0f766e" },
        }}>
          <ComposedChart data={rows}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="time" tickFormatter={v => String(v).slice(0, 5)} axisLine={false} tickLine={false} minTickGap={20} />
            <YAxis width={42} tickLine={false} axisLine={false} />
            <ChartTooltip content={<ChartTooltipContent formatter={(v, key) =>
              [formatNumber(Number(v), 1), key === "predicted" ? " Forecast" : " Actual"]} />} />
            <Area dataKey="range" stroke="none" fill="var(--fs-accent)" fillOpacity={0.13} tooltipType="none" isAnimationActive={false} />
            <Line dataKey="predicted" stroke="var(--color-predicted)" strokeWidth={2.5} dot={false} isAnimationActive={false} />
            <Line dataKey="actual" stroke="var(--color-actual)" strokeDasharray="5 3" strokeWidth={2.5} dot={false} isAnimationActive={false} />
            <ReferenceLine x={row.time} stroke="var(--fs-text)" />
          </ComposedChart>
        </ChartContainer>
        <div className="flex flex-wrap gap-4 text-xs font-medium">
          <span className="text-[var(--fs-accent-strong)]">Solid blue · Forecast</span>
          <span className="text-teal-700">Dashed green · Actual</span>
          <span>Shading · Prediction range</span>
        </div>
        <label className="mt-5 block text-sm font-medium">Inspect hour · {row.time} in Turin
          <input className="mt-2 block w-full accent-[var(--fs-accent)]" type="range" min={0}
            max={rows.length - 1} value={slot} aria-valuetext={row.time} onChange={e => setSlot(Number(e.target.value))} />
        </label>
        <div className="mt-4 grid gap-3 sm:grid-cols-3" aria-live="polite">
          <KpiCard accent label="Forecast" value={decimal(row.predicted)}
            hint={"Range " + decimal(row.low) + " – " + decimal(row.high)} />
          <KpiCard label="Actual starts" value={formatNumber(row.actual)}
            hint={row.low <= row.actual && row.actual <= row.high ? "Inside range" : "Outside range"} />
          <KpiCard label="Absolute error" value={decimal(Math.abs(error))}
            hint={error === 0 ? "Exact match" : error > 0 ? "Forecast was high" : "Forecast was low"} />
        </div>
      </ModelCard>
      <Comparison report={report} />
    </div>
  );
}

export function HourlyCard({ report }: { report: HourlyReport }) {
  const [training, calibration, testing] = report.split_hours;
  return <div className="space-y-4">
    <ModelCard title="Rolling one-hour-ahead evaluation">
      <p className="text-sm">
        {formatNumber(report.trips)} trip starts on complete days. After a week of lag history,
        we used {training} training hours, {calibration} calibration hours and {testing} test hours.
        Five expanding validation folds determined the champion. Each prediction uses only earlier counts.
      </p>
      <p className="mt-3 text-xs">{report.source} · {report.timezone} · {report.run_id}</p>
    </ModelCard>
    <Comparison report={report} />
  </div>;
}
