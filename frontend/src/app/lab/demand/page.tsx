"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from "recharts";

import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Callout, EmptyState, ErrorState, FeaturePage, KpiCard, LoadingState, ModelCard } from "@/design-system";
import { formatNumber, formatPercent } from "@/design-system/format";
import { HourlyLab, type HourlyReport } from "@/features/demand/hourly-lab";
import { api, unwrap } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";

type Report = components["schemas"]["DemandReport"];
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const score = (v: number) => formatNumber(v, 1);


function Calendar({ report }: { report: Report }) {
  const { cities, year } = report;
  const [name, select] = useState("Marrakech");
  const city = cities.find(c => c.city === name) ?? cities[0];
  const peak = city.points.reduce((a, b) => a.index >= b.index ? a : b);
  const [selected, setSelected] = useState<number | null>(null);
  const point = city.points.find(p => p.month === selected) ?? peak;
  const month = months[point.month - 1];
  const delta = point.index - 100;
  const data = city.points.map(p => ({ ...p, label: months[p.month - 1], spread: [p.low, p.high] }));
  const weak = cities.filter(c => c.mae >= c.flat_mae).map(c => c.city);

  return (
    <div className="min-w-0 space-y-5">
      <ModelCard title={"Travel calendar · " + year}>
        <p className="mb-3 text-sm text-[--fs-text-secondary]">
          Select a month to compare cities. Each city averages 100. A score of 120 means 20% more passengers per day than usual for that city.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-1 text-xs tabular-nums">
            <thead><tr><th className="text-left">City</th>{months.map(m => <th key={m} className="py-1">{m}</th>)}</tr></thead>
            <tbody>{cities.map(c => (
              <tr key={c.city}>
                <th className="sticky left-0 bg-[var(--fs-surface)] pr-2 text-left">{c.city}{weak.includes(c.city) && " *"}</th>
                {c.points.map(p => {
                  const active = city.city === c.city && point.month === p.month;
                  const shade = p.index >= 120 ? "bg-blue-800 text-white" : p.index >= 105 ? "bg-blue-200 text-blue-950" :
                    p.index >= 95 ? "bg-slate-100 text-slate-800" : "bg-amber-100 text-amber-950";
                  return <td key={p.month}>
                    <button aria-label={[c.city, months[p.month-1], score(p.index)].join(" ")} aria-pressed={active}
                      className={"min-w-10 w-full rounded-md px-1 py-2.5 font-semibold hover:underline " + shade +
                        (active ? " ring-2 ring-inset ring-current" : "")}
                      onClick={() => { select(c.city); setSelected(p.month); }}>{formatNumber(p.index)}</button>
                  </td>;
                })}
              </tr>
            ))}</tbody>
          </table>
        </div>
        <div className="mt-3 flex flex-wrap gap-3 text-xs text-[--fs-text-secondary]">
          <span>Amber · below 95</span><span>Grey · 95 to under 105</span><span>Blue · 105+</span><span>Dark blue · 120+</span>
        </div>
        {weak.length > 0 && <p className="mt-3 text-xs">* Seasonal patterns were less reliable for {weak.join(" and ")}.</p>}
      </ModelCard>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">{city.city} · {month} {year}</h2>
        <button className="text-sm text-[var(--fs-accent-strong)] underline" onClick={() => setSelected(peak.month)}>
          Show peak month · {months[peak.month - 1]}
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3" aria-live="polite">
        <KpiCard accent label="Seasonal index" value={score(point.index)}
          hint={(delta > 0 ? "+" : "") + formatPercent(delta / 100) + " vs. this city's average"} />
        <KpiCard label="Historical range" value={score(point.low) + " – " + score(point.high)}
          hint={"Index for " + month + " over four years"} />
        <KpiCard label="Passenger journeys" value={formatNumber(point.passengers)}
          hint={point.observed_month + " · UK routes, both directions"} />
      </div>
      {weak.includes(city.city) && <Callout variant="info" title="Weak seasonal signal">
        Check confirmed reservations before adjusting fleet size in {city.city}.
      </Callout>}
      <ModelCard title={city.city + " · Monthly travel profile"}>
        <ChartContainer className="w-full" style={{ height: 255 }} config={{
          index: { label: "Forecast", color: "var(--fs-accent)" },
          observed: { label: "Last observed year", color: "#64748b" },
        }}>
          <ComposedChart data={data}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} />
            <YAxis width={40} tickLine={false} axisLine={false} domain={["auto", "auto"]} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ReferenceLine y={100} stroke="#94a3b8" />
            <ReferenceLine x={month} stroke="var(--fs-accent)" strokeDasharray="3 3" />
            <Area dataKey="spread" fill="var(--fs-accent)" fillOpacity={0.12} stroke="none" tooltipType="none" isAnimationActive={false} />
            <Line dataKey="observed" stroke="var(--color-observed)" strokeDasharray="4 4" dot={false} />
            <Line dataKey="index" stroke="var(--color-index)" strokeWidth={2.5} />
          </ComposedChart>
        </ChartContainer>
        <p className="text-xs text-[--fs-text-secondary]">Blue shows the seasonal forecast. The dashed line shows the latest observed cycle. Shading spans the four historical values for each month.</p>
      </ModelCard>
    </div>
  );
}


export default function DemandPage() {
  const [hourly, setHourly] = useState(false);
  const query = useQuery({
    enabled: !hourly,
    queryKey: ["demand", "forecast"],
    queryFn: () => unwrap<Report>(api.GET("/api/ai/demand/forecast")),
  });
  const experiment = useQuery({
    enabled: hourly,
    queryKey: ["demand", "turin"],
    queryFn: () => unwrap<HourlyReport>(api.GET("/api/ai/demand/hourly")),
    retry: false,
  });
  const switcher = (
    <div role="group" aria-label="Demand view" className="mb-5 flex w-fit rounded-xl border border-[--fs-border] bg-[var(--fs-surface)] p-1">
      {["Moroccan Seasonal Demand", "Turin historical replay"].map((text, i) => (
        <button key={text} aria-pressed={hourly === (i === 1)} onClick={() => setHourly(i === 1)}
          className="rounded-lg px-3 py-2 text-sm font-medium aria-pressed:bg-[var(--fs-primary)] aria-pressed:text-white">
          {text}
        </button>
      ))}
    </div>
  );
  if (hourly) {
    const result = experiment.data;
    const fallback = experiment.isError ?
      <ErrorState message={experiment.error.message} onRetry={() => experiment.refetch()} /> :
      experiment.isPending ? <LoadingState rows={5} /> :
      <EmptyState title="No hourly results" hint="Historical forecasts are currently unavailable." />;
    return <FeaturePage key="turin" title="Demand Forecaster" badges={["active", "ml"]}
      description="Replay historical car-sharing predictions for Turin, Italy. This experiment is separate from the Moroccan travel index."
      switcher={switcher}
      tryIt={result?.points.length ? <HourlyLab report={result} /> : fallback}
      cardLabel="Reading the chart" modelCard={<ModelCard title="Forecast and actual trips"><p>Compare expected trip starts with the recorded count for each hour. The shaded band shows the estimated range. Actual trips can fall outside it.</p></ModelCard>}
      about={<div className="max-w-2xl space-y-4 text-sm leading-relaxed">
        <p>Choose a date, then move the slider to inspect each hour. Times follow Turin local time. The clocks went back on 29 October 2017, so that day includes two distinct 02:00 hours.</p>
        <p>The chart shows historical forecasts made one hour ahead using recent trips and calendar patterns.</p>
        <p>The sample covers less than two months of Italian car sharing. It cannot establish annual rental patterns or Moroccan fleet occupancy. The ranges fell short of their 90% coverage target.</p>
        <a className="underline" href="https://doi.org/10.17632/drtn5499j2.1">Turin car-sharing trips · Mendeley Data · CC BY 4.0</a>
      </div>} />;
  }
  const report = query.data;
  const status = query.isPending ? <LoadingState rows={5} /> : query.isError ?
    <ErrorState message={query.error.message} onRetry={() => query.refetch()} /> :
    <EmptyState title="No complete series" hint="Refresh the monthly airport reports." />;
  return <FeaturePage key="morocco" switcher={switcher} title="Demand Forecaster" badges={["active", "stats"]}
    description="A seasonal travel index for UK air routes to Morocco. It measures passenger patterns only. Rental bookings and occupancy remain unknown."
    tryIt={report?.cities.length ? <Calendar report={report} /> : status}
    cardLabel="Planning tips" modelCard={<ModelCard title="Planning around travel peaks"><p>An index of 120 means passenger traffic is 20% above the city average. Check your own bookings before moving cars between cities.</p></ModelCard>}
    about={<div className="max-w-2xl space-y-4 text-sm leading-relaxed">
      <p>We sum scheduled and charter passenger journeys between UK airports and each Moroccan airport. Counts include both directions, residents and repeat travellers.</p>
      <p>Each month’s daily average is divided by the mean of the twelve monthly daily averages in its October–September cycle and multiplied by 100. We average the latest three scores for each calendar month to estimate the next seasonal pattern.</p>
      <p>Compare relative peaks within a city. A higher index does not imply a larger market. Historical ranges describe past variation and do not guarantee future coverage. Flight schedules and new routes can change these patterns.</p>
      <a className="underline" href="https://www.caa.co.uk/data-and-analysis/uk-aviation-market/airports/uk-airport-data/">Source · UK Civil Aviation Authority, monthly Table 12.1</a>
    </div>} />;
}
