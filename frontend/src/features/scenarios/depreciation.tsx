"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";

import { Callout, EmptyState, FeaturePage, LoadingState, RangeLineChart, Section } from "@/design-system";
import { formatKm, formatMAD, formatNumber, formatPercent } from "@/design-system/format";
import { ResaleForm, ResaleModelCard, useResaleOptions } from "@/features/resale";
import type { ResaleRequest } from "@/features/resale/api";
import { api, unwrap } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";

type Scenario = components["schemas"]["Scenario"];
type Vehicle = { label: string; scenarios: Scenario[]; purchase: number | null };
const panel = "rounded-[var(--fs-radius-card)] border border-[--fs-border] bg-[--fs-surface] p-5 shadow-[var(--fs-shadow-card)]";
const action = "rounded-md border border-[--fs-border] px-3 py-2 text-sm hover:underline aria-pressed:bg-[--fs-text] aria-pressed:text-[--fs-surface]";

function Details({ vehicle }: { vehicle: Vehicle }) {
  const [index, select] = useState(0);
  const row = vehicle.scenarios[index];
  const { current, curve, warnings } = row.estimate;
  const end = curve[curve.length - 1];
  const metrics = [
    ["Market value today", formatMAD(current.value)],
    ["Projected value", formatMAD(end.value)],
    ["Loss from today", formatMAD(row.loss)],
    ["Average loss / year", formatMAD(row.loss / end.years_ahead)],
    ["Average loss / month", formatMAD(row.monthly_loss)],
    ["Loss / km", formatNumber(row.loss_per_km, 2) + " MAD"],
    ["Value retained", formatPercent(row.retained)],
    ["Depreciation", formatPercent(row.retained == null ? null : 1 - row.retained)],
  ];
  if (vehicle.purchase != null) {
    metrics.push(["Purchase price", formatMAD(vehicle.purchase)], ["Purchase minus projected", formatMAD(row.purchase_gap)]);
  }

  return (
    <div className="space-y-5">
      <Section title={vehicle.label} description="Choose annual mileage to explore a scenario. The comparison above keeps your original inputs.">
        <div className="grid gap-2 sm:grid-cols-2">
          {vehicle.scenarios.map((s, i) => (
            <button key={s.annual_km} aria-pressed={index === i} className={action + " text-left"} onClick={() => select(i)}>
              {formatKm(s.annual_km)}/year {i === 0 && "· Your plan"}
              <span className="block font-semibold">{formatMAD(s.estimate.curve.at(-1)?.value)} at end</span>
            </button>
          ))}
        </div>
      </Section>
      {warnings.length > 0 && <Callout variant="info" title="Model notes">{warnings.join(" ")}</Callout>}
      <dl className={panel + " grid grid-cols-2 gap-5 xl:grid-cols-3"}>
        {metrics.map(([name, value]) => (
          <div key={name}><dt className="text-xs text-[--fs-text-secondary]">{name}</dt>
            <dd className="mt-1 text-lg font-semibold tabular-nums">{value}</dd></div>
        ))}
      </dl>
      <button type="button" className="block text-sm font-semibold underline"
        onClick={()=>location.assign("/?scenario=profitability&purchase=" + Math.round(vehicle.purchase ?? current.value) +
          "&loss=" + Math.max(0, Math.round(row.loss / end.years_ahead)))}>
        Check profitability with this value and average annual depreciation →
      </button>
      <Section title="Projected market value" description="The shaded range reflects uncertainty in resale estimates. Future market changes are excluded.">
        <div className={panel}>
          <RangeLineChart height={260} data={curve.map(p => ({ ...p, label: p.years_ahead ? "+" + p.years_ahead + "y" : "Today" }))} />
        </div>
      </Section>
      <div className={panel + " overflow-x-auto"}>
        <table className="w-full whitespace-nowrap text-right text-sm tabular-nums">
          <caption className="mb-3 text-left font-semibold">Year-by-year breakdown</caption>
          <thead><tr>{["Year", "Odometer", "Value", "Estimated range", "Yearly loss"].map(h => <th className="px-2" key={h}>{h}</th>)}</tr></thead>
          <tbody>{curve.map((p, i) => (
            <tr key={i} className="border-t border-[--fs-border] [&>td]:p-2">
              <td>{i || "Today"}</td><td>{formatKm(p.km)}</td><td>{formatMAD(p.value)}</td>
              <td>{formatMAD(p.low)} – {formatMAD(p.high)}</td>
              <td>{i ? formatMAD(curve[i-1].value - p.value) : "—"}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}

export default function DepreciationPage() {
  const options = useResaleOptions();
  const [years, setYears] = useState(5);
  const [km, setKm] = useState(30000);
  const [price, setPrice] = useState("");
  const [cars, setCars] = useState<Vehicle[]>([]);
  const [active, setActive] = useState(0);
  const prediction = useMutation({
    mutationFn: async (car: ResaleRequest) => {
      const purchase = price ? Number(price) : null;
      const scenarios = await unwrap<Scenario[]>(api.POST("/api/ai/depreciation/predict", {
        body: { ...car, years_ahead: years, km_per_year: km, purchase_price: purchase },
      }));
      return { label: [car.year, car.make, car.model, "·", formatKm(car.km)].join(" "), scenarios, purchase };
    },
    onSuccess: vehicle => {
      setActive(cars.length);
      setCars([...cars, vehicle]);
      setPrice("");
    },
  });

  return (
    <FeaturePage title="Depreciation Explorer" badges={["active", "stats"]}
      description="Compare the cost of ownership from value loss alone. All projections start today."
      modelVersion={cars[active]?.scenarios[0].estimate.model_version}
      tryIt={
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-4">
            {options.isPending ? <LoadingState rows={5} /> : options.isError ?
              <Callout variant="destructive" title="Vehicle options unavailable">
                <button className={action} onClick={() => options.refetch()}>Retry</button>
              </Callout> : cars.length === 3 ?
              <Callout variant="info" title="Three vehicles selected">Remove a vehicle to add another.</Callout> :
              <fieldset disabled={prediction.isPending}>
                <ResaleForm pending={prediction.isPending} onSubmit={car => prediction.mutate(car)}
                  projection={<div className="space-y-4 text-sm">
                    <label className="block">Purchase price in MAD (optional)
                      <input type="number" min="0.01" step="0.01" value={price} placeholder="Original amount paid"
                        className="mt-1 block w-full rounded-md border border-[--fs-border] bg-transparent p-2"
                        onChange={e => setPrice(e.target.value)} />
                    </label>
                    <label className="block">Ownership from today · {years} {years === 1 ? "year" : "years"}
                      <input className="block w-full" type="range" min="1" max="10" disabled={cars.length > 0}
                        value={years} onChange={e => setYears(Number(e.target.value))} />
                    </label>
                    {cars.length > 0 && <p>Remove all vehicles to change the comparison period.</p>}
                    <label className="block">Annual mileage · {formatKm(km)}
                      <input className="block w-full" type="range" min="1000" max="200000" step="1000"
                        value={km} onChange={e => setKm(Number(e.target.value))} />
                    </label>
                  </div>} />
              </fieldset>}
            {prediction.error && <Callout variant="destructive" title="Projection failed">{prediction.error.message}</Callout>}
          </div>
          <div className="min-w-0 space-y-6">
            {prediction.isPending && <LoadingState rows={3} />}
            {!cars.length && !prediction.isPending && <EmptyState title="Compare up to three vehicles"
              hint="Enter your first car and choose a mileage plan. Explore low, standard and intensive use side by side." />}
            {cars.length > 0 && <>
              <Section title={"Comparison · " + years + (years === 1 ? " year" : " years")}
                description="Select a vehicle for its breakdown. Your comparison lasts until you leave this page.">
                <div className="space-y-2">
                  {cars.map((vehicle, i) => {
                    const plan = vehicle.scenarios[0];
                    return <div className="flex gap-2" key={i}>
                      <button className={action + " flex-1 text-left"} aria-pressed={active === i} onClick={() => setActive(i)}>
                        <strong>{vehicle.label}</strong> · {formatKm(plan.annual_km)}/year
                        <span className="block">{formatMAD(plan.loss)} loss · {formatPercent(plan.retained)} retained · {formatMAD(plan.estimate.curve.at(-1)?.value)} remaining</span>
                      </button>
                      <button disabled={prediction.isPending} className={action} aria-label={"Remove " + vehicle.label}
                        onClick={() => { setCars(cars.filter((_, j) => j !== i)); setActive(0); prediction.reset(); }}>Remove</button>
                    </div>;
                  })}
                </div>
              </Section>
              <Details key={active + ":" + cars.length} vehicle={cars[active]} />
            </>}
          </div>
        </div>
      }
      modelCard={<ResaleModelCard />}
      about={<div className="max-w-2xl space-y-4 text-sm">
        <p>The resale model estimates Moroccan asking prices for the same car at increasing ages and odometer readings. The curve cannot rise. It does not forecast inflation or changes in demand.</p>
        <p>Loss is the current estimate minus the final estimate. Monthly and per-kilometre costs divide that loss by elapsed months and projected distance. Retention compares the final value to the current estimate.</p>
        <p>Purchase minus projected includes any past loss. A negative number means the projected value exceeds the purchase price. Repairs, finance and insurance are excluded.</p>
        <p>Ranges come from the resale model and have not been validated as multi-year forecast intervals. Long horizons and extreme mileage are particularly uncertain.</p>
      </div>}
    />
  );
}
