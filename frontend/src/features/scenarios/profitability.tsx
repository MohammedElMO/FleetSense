"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { FeaturePage, KpiCard, ModelCard } from "@/design-system";
import { formatMAD, formatNumber, formatPercent } from "@/design-system/format";
import { example, project } from "@/features/profitability/plan";
import { Outlook } from "@/features/profitability/outlook";

const labels = {
  purchase: "Purchase or current value", rate: "Daily rental rate",
  days: "Booked days per year", loss: "Annual depreciation",
  insurance: "Annual insurance", maintenance: "Annual maintenance",
  tax: "Annual vignette", other: "Other annual costs",
  variable: "Cost per booked day",
  parts: "Annual spare parts", fuel: "Annual agency fuel",
  services: "Other vehicle services per year",
};

function Planner() {
  const params = useSearchParams();
  const [plan, setPlan] = useState(() => {
    const initial = {...example};
    for (const key of ["rate","days","loss","purchase"] as const) {
      if (params.has(key)) initial[key] = Number(params.get(key));
    }
    return initial;
  });
  const result = project(plan);
  const source = params.has("rate") ? "Rate and booked days come from Rental Price. "
    : params.has("loss") ? "Vehicle value and annual depreciation come from Depreciation. " : "";
  return <div className="grid items-start gap-5 lg:grid-cols-[2fr_3fr]">
    <ModelCard title="Your assumptions">
      <p className="mb-4 text-sm">{source}{source ? "Other" : "All"} starting values are examples. Enter your own costs in whole MAD, including the applicable vignette.</p>
      <p className="mb-4 text-xs">Exclude parts from maintenance if entered separately. Only enter fuel paid by your agency. Count each cost once.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {(Object.keys(labels) as (keyof typeof labels)[]).map(key =>
          <label key={key} className="flex min-w-0 flex-col justify-between gap-1 text-sm font-medium">
            {labels[key]}
            <input className="fs-input w-full" type="number" min={key === "purchase" ? 1 : 0}
              max={key === "days" ? 365 : key === "loss" ? plan.purchase || undefined : 1e9}
              value={Number.isFinite(plan[key]) ? plan[key] : ""}
              onChange={event => setPlan({...plan,[key]:event.target.valueAsNumber})} />
          </label>)}
      </div>
    </ModelCard>
    {!result ? <p role="alert">Complete all fields with nonnegative whole numbers up to one billion. Enter a positive vehicle value, depreciation within that value and up to 365 booked days.</p> :
      <div className="min-w-0 space-y-4" aria-live="polite">
        <div className="grid gap-3 sm:grid-cols-2">
          <KpiCard accent label="Annual profit before tax" value={formatMAD(result.profit)}
            hint={formatMAD(result.profit / 12) + " monthly average"} />
          <KpiCard label="Annual ROI" value={formatPercent(result.roi)}
            hint={"Based on " + formatMAD(plan.purchase)} />
          <KpiCard label="Rental revenue" value={formatMAD(result.revenue)}
            hint={formatMAD(result.expenses) + " operating expenses"} />
          <KpiCard label="Operating cash before financing" value={formatMAD(result.cash)}
            hint={result.payback === null ? "No cash payback" : "Simple payback in " + formatNumber(result.payback,2) + " years"} />
        </div>
        <ModelCard title="Break-even point">
          <p className="text-sm">{plan.rate < plan.variable
            ? "Every booked day adds a loss. Raise the daily rate above the cost per booked day."
            : result.minDays === null || result.minDays > 365
            ? "The current rate cannot cover annual costs within 365 days."
            : formatNumber(result.minDays) + " booked days cover annual costs including depreciation at the current rate."}</p>
          <p className="mt-2 text-sm">{result.minRate === null ? "Choose booked days to calculate a daily rate."
            : "At your planned occupancy, charge at least " + formatMAD(result.minRate) + " per day to cover costs."}</p>
        </ModelCard>
        <Outlook plan={plan} />
        <ModelCard title="What if bookings change?">
          <input type="range" min={0} max={365} aria-label="Adjust booked days" value={plan.days}
            className="my-3 w-full accent-[var(--fs-accent)]"
            onChange={event => setPlan({...plan,days:event.target.valueAsNumber})} />
          {[...new Set([Math.max(0,plan.days-60), plan.days, Math.min(365,plan.days+60)])].map(days =>
            <div key={days} className={"flex flex-wrap justify-between gap-2 border-b py-3 text-sm tabular-nums " +
              (days === plan.days ? "font-bold text-[var(--fs-accent-strong)]" : "")}>
              <span>{formatNumber(days)} days {days === plan.days && "· Your plan"}</span>
              <span>{formatMAD(project({...plan,days})?.profit)} annual profit</span>
            </div>)}
        </ModelCard>
      </div>}
  </div>;
}

export default function ProfitabilityPage() {
  return <FeaturePage title="Car profitability" badges={["active","finance"]}
    description="Estimate annual profit and explore how Moroccan vehicle costs could affect the next five years."
    tryIt={<Suspense fallback={<p>Loading calculator…</p>}><Planner /></Suspense>}
    cardLabel="How it works"
    modelCard={<div className="max-w-2xl space-y-3 text-sm">
      <p>Revenue is the daily rate multiplied by booked days. Operating cash subtracts annual expenses and costs per booked day. Include cleaning and consumables only once.</p>
      <p>Profit subtracts depreciation from operating cash. ROI divides profit by the starting vehicle value. Simple payback divides that value by annual operating cash, assuming steady bookings and costs.</p>
      <p>Estimates exclude financing, income tax and resale proceeds. Break-even figures round up to whole days and dirhams.</p>
      <p>The outlook scales each budget by the projected price index divided by its August 2026 index. It uses each anniversary as a scenario for that year. City indices measure price changes and cannot tell you which city costs the least. Cumulative ROI divides total projected profit by starting value.</p>
    </div>}
    about={<p className="max-w-2xl text-sm">Start from a result in the <button type="button" className="underline" onClick={()=>location.assign("/?scenario=rental-price")}>Rental Price Estimator</button> or <button type="button" className="underline" onClick={()=>location.assign("/?scenario=depreciation")}>Depreciation Explorer</button>. Each opens a new scenario. Verify all values against agency records. Booked days are your assumption and edits stay on this page.</p>}
  />;
}
