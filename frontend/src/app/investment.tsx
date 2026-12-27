"use client";

import {Assistant,match} from "@/features/recommendations/assistant";
import {Market} from "@/features/recommendations/market";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ErrorState, KpiCard, LoadingState, ModelCard } from "@/design-system";
import { formatMAD, formatNumber, formatPercent } from "@/design-system/format";
import { api, unwrap } from "@/lib/api/client";
import { api as sessionApi } from "@/lib/session";
import type { components } from "@/lib/api/schema";

type Schema = components["schemas"];
type Car = Schema["Vehicle"];
type Bid = Schema["Bid"];
type Catalog = Record<string,Car[]>;
import {investmentDefaults as defaults} from "@/features/recommendations/investment-defaults";
const groups = ["All categories","SUV","Van","Passenger car"];
function category(name:string) {
  if (/Tiguan|Range Rover|Tucson|Duster|Qashqai|Touareg|3008|Kuga|stepway/i.test(name)) return groups[1];
  if (/Dokker|EXPRESS|Kangoo|FIORINO|Caddy/i.test(name)) return groups[2];
  return groups[3];
}

function Dashboard({catalog,initialCity,expanded}:{catalog:Catalog;initialCity?:string;expanded:boolean}) {
  const [city,setCity]=useState(Object.keys(catalog).find(k=>k.toLowerCase()===initialCity?.toLowerCase())??"Casablanca");
  const [years,setYears]=useState(1);
  const [brand,setBrand]=useState("");
  const [group,setGroup]=useState(groups[0]);
  const [marketFilters,setMarketFilters]=useState({fuel:"",gearbox:""});
  const [matched,setMatched]=useState(false);
  const [plan,setPlan]=useState(defaults);
  const [edits,setEdits]=useState<Record<string,Bid>>({});
  const cars=catalog[city];
  const selected=cars.filter(v=>(!brand || v.make===brand) && (!matched || v.matched) &&
    (group===groups[0] || category(v.name)===group));
  function bid(v:Car):Bid {
    return edits[city+v.name] ?? {price:v.price, rate:v.rate,loss:v.loss,available:3};
  }
  const bids=Object.fromEntries(selected.filter(v=>bid(v).available!==0).map(v=>[v.name,bid(v)]));
  const request={...plan,city,bids,years};
  const valid=(v:number,max:number)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
  const error= !Object.keys(bids).length ? "Include at least one vehicle. Check the filters and available quantities." :
    !Object.values(plan).every(v=>valid(v,100000000)) || !plan.budget || !plan.maximum ||
      plan.maximum>100 || plan.days>365 || plan.roi>1000 ?
      "Enter whole, nonnegative values up to 100 million. Set a positive budget, 1–100 vehicles, 0–365 days and a minimum ROI up to 1,000%." :
    Object.values(bids).some(b=>!Object.values(b).every(v=>valid(v,100000000)) ||
      !b.price || b.loss>b.price || b.available>100) ?
      "Check the shortlist. Use a positive price, depreciation up to that price and at most 100 units per model." : "";
  const run=useQuery({
    queryKey:["optimizer",request],
    queryFn:({signal})=>unwrap<Schema["FleetResult"]>(api.POST("/api/ai/optimizer/solve",{body:request,signal})),
    enabled:!error, retry:false, staleTime:60000,
  });
  function field(key:keyof typeof plan,label:string) {
    return <label className="flex min-w-0 flex-col justify-between gap-1 text-xs font-medium">{label}
      <input className="fs-input w-full" type="number" min={key==="budget"||key==="maximum"?1:0}
        value={Number.isFinite(plan[key])?plan[key]:""} onChange={e=>setPlan({...plan,[key]:e.target.valueAsNumber})}/>
    </label>;
  }
  const r=run.data;
  const loss=r?.allocations.reduce((sum,a)=>sum+a.units*Math.min(bids[a.name].price,years*bids[a.name].loss),0)??0;
  return <div className="space-y-5">
    {expanded&&<>
      <Assistant invest apply={values=>{
        const market=values.city?match(Object.keys(catalog),values.city):city;
        if(!market)return "Ville hors catalogue. Choisissez une ville prise en charge.";
        const make=values.brand?match(catalog[market].map(v=>v.make),values.brand):"";
        if(make==null)return "Marque absente du catalogue d’investissement.";
        if(!values.fuel&&!values.gearbox&&!values.city&&!values.budget&&!values.years&&!make&&values.category!=="SUV")return "Indiquez un budget, une ville ou une durée.";
        const budget=values.budget??plan.budget;
        setCity(market);setYears(values.years??years);setBrand(make);
        setGroup(values.category==="SUV"?"SUV":groups[0]);
        setMarketFilters({fuel:values.fuel??"",gearbox:values.gearbox??""});
        setPlan({...plan,budget});
        return "Plan · "+[market,formatMAD(budget),(values.years??years)+" an(s)",make,values.category==="SUV"?"SUV":""].filter(Boolean).join(" · ")+". Vérifiez les paramètres ci-dessous. Ouvrez Marché automobile pour la sélection par énergie et boîte.";
      }}/>
      {Number.isSafeInteger(plan.budget)&&plan.budget>0&&<Market key={JSON.stringify([brand,city,plan.budget,marketFilters])} {...plan} initial={marketFilters} city={city} years={years} brand={brand}/>}
    </>}
    <p>Compare sample purchases, independent of your existing fleet. All returns are cumulative over the selected period.
      Annual depreciation repeats up to the purchase price. Rates and demand ranges stay constant. Review city medians and zero depreciation before deciding.</p>
    <div className="grid items-start gap-5 lg:grid-cols-[2fr_3fr]">
      <div className="min-w-0 space-y-4">
        <ModelCard title="Purchase plan">
          <div className="grid grid-cols-2 gap-3 text-xs">
            <label>Rental city<select className="fs-input fs-select mt-1 w-full" value={city} onChange={e=>setCity(e.target.value)}>
              {Object.keys(catalog).map(k=><option key={k}>{k}</option>)}
            </select></label>
            {field("budget","Budget · MAD")}
            <label>Investment period<select value={years} onChange={e=>setYears(Number(e.target.value))}>
              {[1,2,3,4,5].map(n=><option key={n} value={n}>{n} {n===1?"year":"years"}</option>)}
            </select></label>
            {field("maximum","Maximum vehicles")}{field("roi","Minimum total ROI (%)")}
            <label>Preferred brand<select className="fs-input fs-select mt-1 w-full" value={brand} onChange={e=>setBrand(e.target.value)}>
              <option value="">All brands</option>
              {[...new Set(cars.map(v=>v.make))].sort().map(b=><option key={b}>{b}</option>)}
            </select></label>
            <label>Category<select className="fs-input fs-select mt-1 w-full" value={group} onChange={e=>setGroup(e.target.value)}>
              {groups.map(g=><option key={g}>{g}</option>)}
            </select></label>
          </div>
          <label className="mt-5 block text-sm">Downside protection · {plan.caution}%
            <input className="mt-2 w-full accent-[var(--fs-accent)]" type="range" min={0} max={100} step={5}
              value={plan.caution} onChange={e=>setPlan({...plan,caution:e.target.valueAsNumber})}/>
          </label>
          <div className="flex justify-between text-xs"><span>Expected profit</span><span>Worst 5% average</span></div>
          <label className="mt-4 flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1" checked={matched} onChange={e=>setMatched(e.target.checked)}/>
            Only include vehicles with a matched rental estimate
          </label>
          <a href="#candidates" className="mt-3 block text-sm underline">Review {selected.length} candidates and edit rates ↓</a>
        </ModelCard>
        <ModelCard title="Annual assumptions per car">
          <div className="grid grid-cols-2 gap-3">
            {field("days","Likely booked days")}{field("maintenance","Maintenance · MAD")}
            {field("fixed","Other fixed costs · MAD")}{field("variable","Cost per booked day · MAD")}
            {field("unexpected","Unexpected costs up to · MAD")}
          </div>
          <p className="mt-3 text-xs">Example amounts. Include insurance, vignette and all remaining fixed expenses once.</p>
        </ModelCard>
      </div>
      <div className="min-w-0 space-y-4" aria-live="polite">
        {error ? <p role="alert" className="rounded-xl border p-5">{error}</p> :
        run.isPending ? <LoadingState rows={6}/> :
        run.isError || !r ? <ErrorState message={run.error?.message || "Plan unavailable"} onRetry={()=>run.refetch()}/> :
        !r.allocations.length ? <ModelCard title="No purchase recommended">
          <p>No positive scoring mix meets these limits. Review your budget, minimum ROI, downside protection and availability.</p>
        </ModelCard> : <>
          <div className="grid gap-3 sm:grid-cols-2">
            <KpiCard accent label="Expected total profit" value={formatMAD(r.expected)} hint={formatPercent(r.roi)+" total ROI"}/>
            <KpiCard label="Capital required" value={formatMAD(r.invested)} hint={formatMAD(plan.budget-r.invested)+" remaining"}/>
            <KpiCard label="Expected rental revenue" value={formatMAD(r.revenue)} hint="Before expenses"/>
            <KpiCard label="Operating costs" value={formatMAD(r.revenue-r.expected-loss)} hint="Estimated over the full period"/>
            <KpiCard label="End value" value={formatMAD(r.invested-loss)} hint={formatMAD(loss)+" depreciation"}/>
            <KpiCard label="Simulated chance of loss" value={formatPercent(r.loss_probability,2)} hint="10,000 scenarios · conditional on your inputs"/>
          </div>
          <ModelCard title={"Recommended mix · "+r.allocations.reduce((n,a)=>n+a.units,0)+" vehicles"}>
            {r.allocations.map(a=>{
              const v=cars.find(c=>c.name===a.name)!;
              const b=bid(v);
              return <div key={v.name} className="mb-4 border-b pb-4 text-sm">
                <div className="flex flex-wrap justify-between gap-1 font-semibold"><span>{a.units} × {v.name} · {v.year}</span><span>{formatMAD(a.invested)}</span></div>
                <div className="my-2 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-teal-700" style={{width:100*a.invested/plan.budget+"%"}}/></div>
                <p>{formatMAD(b.price)} each · {formatMAD(b.rate)}/day · {formatMAD(a.profit)} total expected profit</p>
                <p className="text-xs">{b.rate!==v.rate?"Custom daily rate":v.matched?"Matched rental estimate":"City median only · verify rate"}{!b.loss?" · Zero depreciation assumed":""}</p>
              </div>;
            })}
            <p className="text-xs">Bars show shares of the budget. These are historical examples. Verify prices and availability before buying.</p>
          </ModelCard>
          <ModelCard title="Downside and upside">
            <p className="text-sm">The middle 90% of cumulative outcomes span <strong>{formatMAD(r.low)}</strong> to <strong>{formatMAD(r.high)}</strong>. Average profit in the worst 5% is <strong>{formatMAD(r.worst_average)}</strong>.</p>
          </ModelCard>
        </>}
      </div>
    </div>
    <div id="candidates" className="scroll-mt-20">
      <ModelCard title="Candidate vehicles">
        <p className="mb-3 text-sm">Purchase prices are Moroccan listing medians. Daily rates use the selected city’s benchmark when a vehicle match is missing. Check those rates and any zero depreciation estimates. Quantities are assumptions. Set units to zero to exclude a model. Edits apply to the selected city.</p>
        <div className="grid gap-x-6 sm:grid-cols-2">
          {selected.map(v=><div key={v.name} className="min-w-0 border-t py-4">
            <strong className="text-sm">{v.name} · {v.year}</strong>
            <p className="mb-2 text-xs">{v.gear} · {v.fuel} · {formatNumber(v.samples)} listings · {v.matched?"Matched rate":"City median"}</p>
            <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
              {(["price","rate","loss","available"] as const).map(k=>{
                const title={price:"Price",rate:"Daily rate",loss:"Annual loss",available:"Units"}[k];
                return <label key={k} className="text-xs">{title}
                  <input className="fs-input mt-1 w-full" type="number" min={k==="price"?1:0} aria-label={v.name+" "+title}
                    value={Number.isFinite(bid(v)[k])?bid(v)[k]:""}
                    onChange={e=>setEdits({...edits,[city+v.name]:{...bid(v),[k]:e.target.valueAsNumber}})}/>
                </label>;
              })}
            </div>
          </div>)}
        </div>
      </ModelCard>
    </div>
  </div>;
}

export function Planner({initialCity,expanded=false}:{initialCity?:string;expanded?:boolean}) {
  const catalog=useQuery({queryKey:["optimizer","catalog",expanded],queryFn:()=>expanded?sessionApi<Catalog>("ai/optimizer/catalog?expanded=true"):unwrap<Catalog>(api.GET("/api/ai/optimizer/catalog"))});
  if(catalog.isPending)return <LoadingState rows={6}/>;
  if(catalog.isError)return <ErrorState message={catalog.error.message} onRetry={()=>catalog.refetch()}/>;
  return <>
    {expanded&&<p>{catalog.data.Casablanca.length} vehicle options per city. Catalog estimates are separate from your agency inventory.</p>}
    <Dashboard catalog={catalog.data} initialCity={initialCity} expanded={expanded}/>
  </>;
}
