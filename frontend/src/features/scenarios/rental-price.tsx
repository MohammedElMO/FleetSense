"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import {
  EmptyState, ErrorState, FactList, FeaturePage, KpiCard, LoadingState, ModelCard, PredictionCard,
} from "@/design-system";
import { formatMAD, formatNumber, formatPercent } from "@/design-system/format";
import { grossRevenue } from "@/features/rental/revenue";
import { api, unwrap } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";

type Options = components["schemas"]["RentalOptions"];
type Vehicle = components["schemas"]["RentalVehicle"];
type Card = components["schemas"]["RentalCard"];
type Estimate = components["schemas"]["RentalEstimate"];

function Choice({ label, value, choices, change }: {
  label: string; value: string; choices: string[]; change: (value: string) => void;
}) {
  return (
    <label className="block min-w-0 space-y-1.5 text-sm font-medium">
      <span>{label}</span>
      <span className="fs-input-wrap block">
        <select className="fs-input fs-select w-full" value={value} onChange={e => change(e.target.value)}>
          {choices.map(item => <option key={item}>{item}</option>)}
        </select>
      </span>
    </label>
  );
}

function Forecast({ estimate, occupancy }: { estimate: Estimate; occupancy: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2" aria-live="polite">
      {[7, 30].map(days => {
        const total = grossRevenue(estimate, days, occupancy);
        return <KpiCard key={days} label={days === 7 ? "Weekly gross · 7 days" : "Monthly gross · 30 days"}
          value={formatMAD(total.value)}
          hint={formatNumber(total.booked, 1) + " booked days · " + formatMAD(total.low) + " – " + formatMAD(total.high)} />;
      })}
    </div>
  );
}

function variant(v: Vehicle) {
  return [v.year, v.category.toUpperCase(), v.automatic ? "Automatic" : "Manual"].join(" · ");
}

function Simulator({ options }: { options: Options }) {
  const { vehicles, cities, benchmarks } = options;
  const [car, setCar] = useState(() => vehicles.find(v =>
    v.make === "Toyota" && v.model === "Corolla" && v.year === 2017 && v.automatic) ?? vehicles[0]);
  const [city, setCity] = useState(cities[0]);
  const [reference, setReference] = useState("");
  const local = benchmarks[city];
  const market = local ?? benchmarks[reference];
  const [occupancy, setOccupancy] = useState(70);
  const models = vehicles.filter(v => v.make === car.make);
  const variants = models.filter(v => v.model === car.model);
  const body = { ...car, city, reference_city: local ? null : reference };
  const estimate = useQuery({
    enabled: Boolean(market),
    queryKey: ["rental-price", body],
    queryFn: () => unwrap<Estimate>(api.POST("/api/ai/rental-price/predict", { body })),
    staleTime: Infinity,
    retry: false,
  });

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(300px,390px)_minmax(0,1fr)]">
      <ModelCard title="Vehicle & Moroccan market">
        <div className="space-y-4">
          <Choice label="Make" choices={Array.from(new Set(vehicles.map(v => v.make)))} value={car.make}
            change={make => setCar(vehicles.find(v => v.make === make)!)} />
          <Choice label="Model" choices={Array.from(new Set(models.map(v => v.model)))} value={car.model}
            change={model => setCar(models.find(v => v.model === model)!)} />
          <Choice label="Year, class & transmission" choices={variants.map(variant)} value={variant(car)}
            change={value => setCar(variants.find(v => variant(v) === value)!)} />
          <Choice label="Moroccan city" value={city} choices={cities}
            change={next => { setCity(next); setReference(""); }} />
          {!local && <div className="space-y-2">
            <p className="text-sm">No TipCar median for {city}. Choose another city as a comparison.</p>
            <Choice label="Reference city" value={reference || "Choose a city"}
              choices={["Choose a city", ...Object.keys(benchmarks)]}
              change={value => setReference(benchmarks[value] ? value : "")} />
          </div>}
          {market && <div className="space-y-1 rounded-lg bg-[var(--fs-accent-soft)] p-3 text-sm">
            <strong>{local ? city : reference} median · {formatMAD(market.median_daily_mad)}/day</strong>
            <p>{market.vehicles} vehicles from {market.agencies} agencies</p>
            {market.agencies < 3 && <p className="font-medium">Small sample. This median may be unrepresentative.</p>}
            <a className="underline" href="https://tipcar.ma/presse">Source · TipCar · {market.date}</a>
          </div>}
          <p className="text-xs leading-relaxed text-[--fs-text-muted]">
            Available configurations come from historical listings. Changing your selection updates the estimate automatically.
          </p>
        </div>
      </ModelCard>
      <div className="min-w-0 space-y-4">
        {!market ? <EmptyState title="Choose a reference city" hint="A comparison uses the selected city's prices. It cannot measure the local market." /> :
          estimate.isPending ? <LoadingState rows={4} /> : estimate.isError ?
          <ErrorState message={estimate.error.message} onRetry={() => estimate.refetch()} /> :
          <PredictionCard title={local ? city + " · daily estimate" : city + " · using " + reference + " prices"}
            {...estimate.data} rangeLabel="Illustrative range"
            caption={[car.year, car.make, car.model, "·", formatNumber(estimate.data.vehicle_factor, 3),
              "×", estimate.data.reference_city, "median"].join(" ")} />}
        <ModelCard title="Revenue simulator">
          <label className="block text-sm font-medium">
            <span className="flex justify-between">Assumed occupancy
              <span className="text-[--fs-accent-strong]">{formatPercent(occupancy / 100, 0)}</span>
            </span>
            <input type="range" className="mt-3 w-full accent-[var(--fs-accent)]" min={0} max={100}
              value={occupancy} onChange={e => setOccupancy(Number(e.target.value))} />
          </label>
          <div className="mb-4 flex justify-between text-xs text-[--fs-text-muted]"><span>Empty</span><span>Fully booked</span></div>
          {market && estimate.data && <Forecast estimate={estimate.data} occupancy={occupancy} />}
          {market && estimate.data && <button type="button" className="block text-sm font-semibold underline"
            onClick={()=>location.assign("/?scenario=profitability&rate=" + Math.round(estimate.data.value) + "&days=" + Math.round(365 * occupancy / 100))}>
            Check profitability with this rate and occupancy →
          </button>}
          <p className="mt-4 text-xs leading-relaxed text-[--fs-text-secondary]">
            Gross revenue before fees, insurance and operating costs. Ranges scale the daily price at fixed occupancy. Demand is not predicted.
          </p>
        </ModelCard>
      </div>
    </div>
  );
}

function Performance({ card }: { card: Card }) {
  return <div className="grid gap-4 lg:grid-cols-2">
    <ModelCard title="US test results before localization">
      <FactList facts={[
        { label: "Mean absolute error per day", value: formatMAD(card.metrics.mae) },
        { label: "Mean absolute percentage error", value: formatPercent(card.metrics.mape) },
        { label: "R²", value: formatNumber(card.metrics.r2, 3) },
        { label: "Target coverage", value: formatPercent(card.coverage_target) },
        { label: "Observed coverage", value: formatPercent(card.coverage_test) },
        { label: "Median range width", value: formatMAD(card.median_interval_width) },
      ]} />
    </ModelCard>
    <ModelCard title="Turo training data">
      <FactList facts={[
        { label: "Model", value: card.submodel },
        ...card.split_sizes.map((count, i) => ({
          label: ["Training", "Calibration", "Test"][i], value: formatNumber(count),
        })),
        { label: "Median training prediction", value: formatMAD(card.reference_mad) },
        { label: "USD to MAD", value: formatNumber(card.mad_per_usd, 4) },
        { label: "Conversion date", value: card.fx_date },
      ]} />
      <p className="mt-4 text-sm">{card.source}</p>
    </ModelCard>
  </div>;
}

export default function RentalPage() {
  const options = useQuery({
    queryKey: ["rental-price", "options"],
    queryFn: () => unwrap<Options>(api.GET("/api/ai/rental-price/options")),
    staleTime: Infinity,
  });
  const card = useQuery({
    queryKey: ["rental-price", "card"],
    queryFn: () => unwrap<Card>(api.GET("/api/ai/rental-price/model-card")),
  });
  return <FeaturePage title="Rental Price Estimator" badges={["active", "ml"]}
    description="Experimental daily rates based on Moroccan city medians and historical Turo vehicle prices. Accuracy in Morocco is unverified."
    modelVersion={card.data && card.data.submodel + " / " + card.data.run_id.slice(0, 8)}
    tryIt={options.isPending ? <LoadingState rows={5} /> : options.isError ?
      <ErrorState message={options.error.message} onRetry={() => options.refetch()} /> :
      options.data.vehicles.length && options.data.cities.length ?
        <Simulator options={options.data} /> :
        <EmptyState title="No rental options" hint="Check the deployed rental model card." />}
    modelCard={card.isPending ? <LoadingState rows={4} /> : card.isError ?
      <ErrorState message={card.error.message} onRetry={() => card.refetch()} /> :
      <Performance card={card.data} />}
    about={<div className="max-w-2xl space-y-4 text-sm leading-relaxed">
      <p>The model learns from US Turo vehicles through model year 2019 using make, model, year, class and transmission. It excludes US geography. The vehicle factor divides the predicted rate by the median training prediction.</p>
      <p>We multiply the vehicle factor by the selected TipCar city median. The median reflects advertised rates and the mix of vehicles in the sample. Where a median is missing, you can simulate another city’s prices explicitly.</p>
      <p>The range scales US prediction bounds by the same ratio. It excludes uncertainty in the city median. The coverage metrics apply only to US data.</p>
      <p><a className="underline" href="https://tipcar.ma/presse">TipCar Morocco · City benchmarks</a></p>
      <p>Weekly and monthly totals multiply the daily rate by 7 or 30 days and your occupancy assumption. Fractional days represent average use over many periods. No duration discounts or seasonal changes are included.</p>
      <a className="underline" href="https://www.kaggle.com/datasets/theriley106/turo-rental-car-pricing-info">Turo Rental Car Pricing Info · theriley106</a>
    </div>}
  />;
}
