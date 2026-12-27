"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ErrorState, FeaturePage, LoadingState, ModelCard } from "@/design-system";
import { formatMAD, formatNumber } from "@/design-system/format";
import { example } from "@/features/profitability/plan";
import { Results } from "@/features/risk/results";
import { api, unwrap } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";

type Plan = components["schemas"]["Plan"];
const stresses = {
  lower_demand:"30% fewer bookings", lower_rate:"15% lower daily rate",
  higher_maintenance:"25% more maintenance cost", higher_fuel:"20% higher fuel cost",
  downtime:"30 additional booked days lost",
};
const costs = {
  insurance:"Insurance",maintenance:"Maintenance",parts:"Spare parts",fuel:"Agency fuel",
  services:"Vehicle services",tax:"Vignette",other:"Other expenses",variable:"Cost per booked day",
};
const limit = 1_000_000_000;

function Simulator() {
  const params = useSearchParams();
  const panel = useQuery({
    queryKey:["profitability","inflation"],
    queryFn:()=>unwrap<components["schemas"]["CostPanel"]>(api.GET("/api/ai/profitability/inflation")),
    retry:false, staleTime:3600000,
  });
  const [p,set] = useState<Plan>(() => {
    const initial = {...example};
    for (const key of Object.keys(example) as (keyof typeof example)[]) {
      if (params.has(key)) initial[key] = Number(params.get(key));
    }
    const {rate,days} = initial;
    return {...initial,city:params.get("city") || "National",years:Number(params.get("years") || 1),
      rate_low:Math.round(rate*0.75),rate_high:Math.min(limit,Math.round(rate*1.25)),
      days_low:Math.max(0,days-90),days_high:Math.min(365,days+60),
      unexpected:6000, lower_demand:false,lower_rate:false,higher_maintenance:false,
      downtime:false,higher_fuel:false};
  });
  const [submitted,submit] = useState(p);
  useEffect(()=>{
    const timer=setTimeout(()=>submit(p),350);
    return ()=>clearTimeout(timer);
  },[p]);
  const invalid = Object.values(p).some(v=>typeof v==="number" && (!Number.isSafeInteger(v)||v<0||v>limit));
  const problem = invalid || !p.purchase || p.loss>p.purchase ?
    "Use whole, nonnegative amounts up to one billion MAD. Vehicle value must be positive and cover annual depreciation." :
    p.days_low>p.days || p.days>p.days_high || p.days_high>365 ?
    "Keep booked days between 0 and 365 and place the likely value between the limits." :
    p.rate_low>p.rate || p.rate>p.rate_high ?
    "Place the likely rate between the low and high rates." :
    ![1,2,3,4,5].includes(p.years) || (panel.data && !Object.hasOwn(panel.data.cities,p.city)) ?
    "Choose a valid location and duration." : "";
  const run = useQuery({
    queryKey:["risk",submitted],
    queryFn:()=>unwrap<components["schemas"]["Result"]>(api.POST("/api/ai/risk/simulate",{body:submitted})),
    enabled:!!panel.data && !problem && submitted===p,
    retry:false, staleTime:60000,
  });
  function field(key:keyof Plan,title:string) {
    const value=Number(p[key]);
    return <label key={key} className="flex min-w-0 flex-col justify-between gap-1 text-xs font-medium">
      {title}
      <input type="number" className="fs-input w-full" min={key==="purchase"?1:0}
        max={key.startsWith("days")?365:limit} value={Number.isFinite(value)?value:""}
        onChange={e=>set({...p,[key]:e.target.valueAsNumber})}/>
    </label>;
  }
  if (panel.isError) return <ErrorState message={panel.error.message} onRetry={()=>panel.refetch()}/>;
  if (!panel.data) return <LoadingState rows={5}/>;
  const data=run.data;
  const stressed= (Object.keys(stresses) as (keyof typeof stresses)[]).some(k=>p[k]);
  return <div className="grid items-start gap-5 lg:grid-cols-[2fr_3fr]">
    <div className="min-w-0 space-y-4">
      <ModelCard title="Investment plan">
        <p className="mb-4 text-xs leading-relaxed">{params.has("purchase")?"Imported from Profitability. Ranges and unexpected costs are examples.":"Example scenario. Replace the amounts and ranges with agency estimates."} All costs in MAD.</p>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <label>Location<select className="fs-input fs-select mt-1 w-full" value={p.city} onChange={e=>set({...p,city:e.target.value})}>
            {Object.keys(panel.data.cities).map(c=><option key={c}>{c}</option>)}
          </select></label>
          <label>Duration<select className="fs-input fs-select mt-1 w-full" value={p.years} onChange={e=>set({...p,years:+e.target.value})}>
            {[1,2,3,4,5].map(n=><option key={n} value={n}>{n} {n===1?"year":"years"}</option>)}
          </select></label>
          {field("purchase","Vehicle value")}{field("loss","Annual depreciation")}
        </div>
        <fieldset className="mt-5 grid grid-cols-3 gap-2">
          <legend className="mb-2 text-sm font-medium">Daily rental rate</legend>
          {field("rate_low","Low")}{field("rate","Likely")}{field("rate_high","High")}
        </fieldset>
        <fieldset className="mt-5 grid grid-cols-3 gap-2">
          <legend className="mb-2 text-sm font-medium">Booked days per year</legend>
          {field("days_low","Low")}{field("days","Likely")}{field("days_high","High")}
        </fieldset>
        <div className="mt-4">{field("unexpected","Maximum unexpected costs per year")}</div>
        <details className="mt-4 border-t pt-3 text-sm">
          <summary className="cursor-pointer font-medium">Operating expenses</summary>
          <p className="mt-2 text-xs">Annual amounts unless marked per day. Count parts and labor only once.</p>
          <div className="mt-3 grid grid-cols-2 gap-3">{(Object.keys(costs) as (keyof typeof costs)[]).map(k=>field(k,costs[k]))}</div>
        </details>
      </ModelCard>
      <ModelCard title="Stress tests">
        <p className="mb-3 text-xs">Combine changes. Each applies every year.</p>
        {(Object.keys(stresses) as (keyof typeof stresses)[]).map(k=>
          <label className="flex cursor-pointer items-center gap-3 border-t py-3 text-sm" key={k}>
            <input type="checkbox" className="size-4 accent-[var(--fs-accent)]" checked={p[k]} onChange={e=>set({...p,[k]:e.target.checked})}/>
            {stresses[k]}
          </label>)}
      </ModelCard>
    </div>
    <div className="min-w-0 space-y-4">
      {problem ? <p role="alert" className="rounded-xl border p-4">{problem}</p> :
        submitted!==p || run.isPending ? <LoadingState rows={6}/> :
        run.isError || !data ? <ErrorState message={run.error?.message || "Simulation unavailable"} onRetry={()=>run.refetch()}/> :
        <>
          <p className="text-sm" aria-live="polite"><strong>{p.city} · {p.years} {p.years===1?"year":"years"}</strong> · {formatNumber(data.paths)} scenarios based on your assumptions. Actual losses may differ.</p>
          {stressed && <div className="rounded-xl border p-4 text-sm">Expected profit without stress is {formatMAD(data.baseline)}. Change under stress is <strong>{formatMAD(data.periods[data.periods.length-1].mean-data.baseline)}</strong>.</div>}
          <Results data={data}/>
        </>}
    </div>
  </div>;
}

export default function RiskPage() {
  return <FeaturePage title="Risk Simulator" badges={["active","simulation"]}
    description="Explore how bookings, daily rates and rising costs could affect a vehicle’s profitability."
    tryIt={<Suspense fallback={<LoadingState rows={4}/>}><Simulator/></Suspense>}
    cardLabel="Reading results"
    modelCard={<div className="max-w-2xl space-y-4 text-sm">
      <p>Each outcome adds annual profit before financing and income tax across the selected period. Total ROI divides that profit by starting value. Depreciation stops at the starting value.</p>
      <p>Orange bars show losses, green bars show profits and grey bars cross zero. The worst 5% average describes the 500 lowest outcomes. A positive result there means even that group made money on average.</p>
      <p>Low and high values set the bounds for each year. Outcomes cluster near the likely value. Set all three equal to hold a value fixed. Unexpected costs range from zero to your maximum, with small expenses most likely.</p>
    </div>}
    about={<div className="max-w-2xl space-y-4 text-sm">
      <p>Start from <button type="button" onClick={()=>location.assign("/?scenario=profitability")} className="underline">Car profitability</button> to transfer a budget. The <a href="https://data.gov.ma/data/fr/dataset/data_i4166" className="underline">Moroccan HCP price indices</a> cover January 2017 through August 2026. Historical changes are sampled together around projected maintenance, parts, fuel and service prices. Fuel is particularly uncertain.</p>
      <p>Bookings, rates and unexpected costs vary independently each year. These assumptions have not been validated against Moroccan bookings. Stress tests change your assumptions before costs and revenue are calculated. Results repeat for the same inputs.</p>
    </div>}/>;
}
