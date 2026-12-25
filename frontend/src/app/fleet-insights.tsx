"use client";

import { useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { Outlook } from "./outlook";
import { RangeLineChart } from "@/design-system";
import { formatMAD, formatPercent } from "@/design-system/format";
import { api } from "@/lib/session";
import type { components } from "@/lib/api/schema";
import type { Car } from "./page-types";
import type { Tab } from "./dashboard";
import { Planner } from "./investment";
import s from "./dashboard.module.css";
import styles from "./rentals.module.css";

type Schema=components["schemas"];
type Expense={id:string;vehicle:string;category:string;amount:number;date:string;linked:boolean};
type Performance={id:string;since:string;paid:number;costs:number;expense_count:number};
const categories=["Insurance","Tax","Fuel","Maintenance","Repairs","Cleaning","Parking","Other"];
const caption=(c:Car)=>[c.brand,c.model,c.model_year,"·",c.registration].join(" ");
const clean=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toLowerCase();
const cityOf=(city:string,list:string[])=>list.find(k=>clean(k)===clean(city));
const money=(n:number)=>n.toFixed(2)+" MAD";
const defaults={days:240,km:30000,maintenance:4000,fixed:11000,variable:0,unexpected:6000,hp:6};
type Inputs=typeof defaults;
type Props={tab:Tab;cars:Car[];today:string;focus:string;submit:(path:string,data:unknown,message?:string)=>Promise<void>};

function Expenses({cars,today,submit,focus}:Props){
  const [filter,setFilter]=useState(focus);
  const entries=useQuery({queryKey:["expenses"],queryFn:()=>api<Expense[]>("manage/expenses")});
  const options=cars.map(c=><option key={c.id} value={c.id}>{caption(c)} · {c.agency}</option>);
  const rows=entries.data?.filter(row=>!filter||filter===row.vehicle);
  return <>
    <section><h2>Record a vehicle expense</h2>
      <p>Record a cost once. It will appear in Financials for the selected month.</p>
      <form className={styles.grid} key={filter} onSubmit={e=>{
        e.preventDefault();
        const form=e.currentTarget;
        const fields=Object.fromEntries(new FormData(form));
        void submit("manage/expenses",fields,"Expense recorded.");
      }}>
        <label>Vehicle<select required name="vehicle" defaultValue={filter}><option value="">Choose a vehicle</option>{options}</select></label>
        <label>Category<select required name="category">{categories.map(k=><option key={k}>{k}</option>)}</select></label>
        <label>Expense date<input type="date" required name="date" defaultValue={today} max={today}/></label>
        <label>Amount (MAD)<input name="amount" required type="number" min="0.01" step="0.01"/></label>
        <button>Save expense</button>
      </form>
    </section>
    <section><div className={s.split}><h2>Expense history</h2>
      <label>Filter by vehicle<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="">All vehicles</option>{options}</select></label></div>
      {entries.error?.message}
      {rows && <p>{rows.length} entries · {money(rows.reduce((sum,e)=>sum+e.amount,0))} total</p>}
      {rows?.map(e=>{
        const car=cars.find(c=>c.id===e.vehicle);
        return <div className={s.item} key={e.id}><span>{e.date}</span><b>{car?caption(car):"Vehicle"}</b>
          <span>{e.category}</span><strong>{money(e.amount)}</strong>
          {!e.linked&&<button className={styles.link} onClick={()=>confirm("Remove this expense from the ledger?")&&submit("manage/expenses/"+e.id+"/remove",{},"Expense removed.")}>Remove</button>}</div>;
      })}
    </section>
  </>;
}

async function analysis(c:Car,p:Inputs,resale:Schema["ResaleOptions"],rental:Schema["RentalOptions"],costCities:string[]) {
  const hp=c.fiscal_hp??p.hp;
  const city=cityOf(c.city,resale.cities)??c.city;
  const market=cityOf(c.city,Object.keys(rental.benchmarks));
  const variant=rental.vehicles.find(v=>clean(v.make)===clean(c.brand)&&clean(v.model)===clean(c.model)&&v.year===c.model_year&&v.automatic===(c.gearbox==="Automatic"));
  const [valuation,quote]=await Promise.allSettled([
    api("ai/resale/predict",{make:c.brand,model:c.model,year:c.model_year,km:c.mileage_km,city,
      fuel:c.fuel,gearbox:c.gearbox,fiscal_hp:hp,doors:c.doors,km_per_year:p.km,years_ahead:5}) as Promise<Schema["ResaleResponse"]>,
    variant&&market?api("ai/rental-price/predict",{...variant,city:market,reference_city:null}) as Promise<Schema["RentalEstimate"]>:Promise.resolve(null)
  ]);
  const value=valuation.status==="fulfilled"?valuation.value:null;
  const predicted=quote.status==="fulfilled"?quote.value?.value:undefined;
  const suggested=predicted??(market?rental.benchmarks[market]?.median_daily_mad:undefined);
  const source=predicted!=null?"AI rate":suggested!=null?"City median":"No local benchmark";
  const base=c.purchase_mad??value?.current.value;
  const year=value?.curve.find(point=>point.years_ahead===1);
  const loss=value&&year?Math.max(0,Math.round(value.current.value-year.value)):null;
  const indexCity=cityOf(c.city,costCities)??"National";
  let risk:Schema["Result"]|null=null;
  if(base&&loss!=null&&loss<=base){
    const rate=Math.round(c.daily_rate_mad);
    const plan:Schema["Plan"]={city:indexCity,years:1,purchase:Math.round(base),loss,
      rate,rate_low:Math.round(rate*.75),rate_high:Math.round(rate*1.25),
      days:p.days,days_low:Math.max(0,p.days-90),days_high:p.days?Math.min(365,p.days+60):0,
      maintenance:p.maintenance,other:p.fixed,variable:p.variable,unexpected:p.unexpected,
      insurance:0,parts:0,fuel:0,services:0,tax:0,lower_demand:false,higher_maintenance:false,
      lower_rate:false,higher_fuel:false,downtime:false};
    risk=await (api("ai/risk/simulate",plan) as Promise<Schema["Result"]>).catch(()=>null);
  }
  return {value,suggested,source,base,loss,risk,hp,indexCity};
}

export type FleetRow={c:Car;info:Awaited<ReturnType<typeof analysis>>|undefined;ledger:Performance|undefined};
function Intelligence({cars,focus,tab,today,submit}:Props){
  const compare=tab==="Compare";
  const [ids,setIds]=useState<string[]>(focus?[focus]:cars.slice(0,compare?2:1).map(c=>c.id));
  const [plan,setPlan]=useState(defaults);
  const outlook=tab==="Outlook";
  const [agency,setAgency]=useState("");
  const active=cars.filter(c=>c.active);
  const scope=active.find(c=>c.agency_id===agency)??active[0];
  const selected=outlook?active.filter(c=>c.agency_id===scope?.agency_id):cars.filter(c=>ids.includes(c.id));
  const stats=useQuery({queryKey:["performance"],queryFn:()=>api<Performance[]>("manage/performance")});
  const resale=useQuery({queryKey:["inventory-catalog"],queryFn:()=>api<Schema["ResaleOptions"]>("ai/resale/options")});
  const rental=useQuery({queryKey:["inventory-pricing"],queryFn:()=>api<Schema["RentalOptions"]>("ai/rental-price/options")});
  const inflation=useQuery({queryKey:["profitability","inflation"],queryFn:()=>api<Schema["CostPanel"]>("ai/profitability/inflation")});
  const batch=useQuery({
    queryKey:["fleet-analysis",selected,plan],
    enabled:outlook&&!!resale.data&&!!rental.data&&!!inflation.data,retry:false,
    queryFn:async()=>{
      const output: FleetRow["info"][]=[];
      for(let i=0;i<selected.length;i+=4){
        output.push(...await Promise.all(selected.slice(i,i+4).map(c=>
          analysis(c,plan,resale.data!,rental.data!,Object.keys(inflation.data!.cities)).catch(()=>undefined))));
      }
      return output;
    }
  });
  const results=useQueries({queries:(outlook?[]:selected).map(c=>({
    queryKey:["vehicle-analysis",c,plan],
    enabled:!!resale.data&&!!rental.data&&!!inflation.data,retry:false,
    queryFn:()=>analysis(c,plan,resale.data!,rental.data!,Object.keys(inflation.data!.cities))
  }))});
  const failed=[resale,rental,inflation].find(q=>q.error);
  const labels:Record<keyof Inputs,string>={days:"Booked days / year",km:"Annual mileage (km)",hp:"Fallback power (CV)",maintenance:"Annual maintenance (MAD)",fixed:"Other annual costs (MAD)",variable:"Cost per rental day (MAD)",unexpected:"Unexpected costs up to (MAD)"};
  const rows=selected.map((c,i)=>({c,info:outlook?batch.data?.[i]:results[i].data,ledger:stats.data?.find(r=>r.id===c.id)}));
  if(outlook){
    if(!scope)return <section>No active vehicles.</section>;
    const agencies=new Map(active.map(c=>[c.agency_id,c.agency+" · "+c.city]));
    return <>
      {agencies.size>1&&<section><label>Agency<select value={scope.agency_id} onChange={e=>setAgency(e.target.value)}>
        {[...agencies].map(([id,name])=><option key={id} value={id}>{name}</option>)}
      </select></label></section>}
      <Outlook key={scope.agency_id} rows={rows} today={today} submit={submit}
        pending={!failed&&batch.isPending} ledgerError={stats.isError}/>
    </>;
  }
  return <>
    <section>
      {compare?<><h2>Compare up to five vehicles · {selected.length}/5</h2>
        <div className={styles.row}>{cars.map(c=><button key={c.id} disabled={ids.length>=5&&!ids.includes(c.id)}
          aria-pressed={ids.includes(c.id)} className={ids.includes(c.id)?"":styles.upload}
          onClick={()=>setIds(ids.includes(c.id)?ids.filter(id=>id!==c.id):[...ids,c.id])}>{ids.includes(c.id)?"✓ ":""}{caption(c)}</button>)}</div></>:
        <label>Analyze vehicle<select value={ids[0]??""} onChange={e=>setIds([e.target.value])}>
          {cars.map(c=><option key={c.id} value={c.id}>{caption(c)} · {c.agency}</option>)}</select></label>}
      <p>Forecasts use listed rates, {plan.days} likely booked days and {plan.km.toLocaleString("en")} km per year. Recorded costs are shown separately.</p>
      <details><summary>Adjust forecast assumptions</summary>
        <form className={styles.grid} onSubmit={e=>{
          e.preventDefault();
          const values=new FormData(e.currentTarget);
          const next={...plan};
          for(const k of Object.keys(plan) as (keyof Inputs)[])next[k]=Number(values.get(k));
          setPlan(next);
        }}>
          {(Object.keys(labels) as (keyof Inputs)[]).map(k=><label key={k}>{labels[k]}<input name={k}
            type="number" defaultValue={plan[k]} required min={k==="hp"||k==="km"?1:0}
            max={k==="hp"?60:k==="km"?200000:k==="days"?365:10000000}/></label>)}
          <button>Update analysis</button>
        </form>
        <p>All vehicles share these assumptions. Recorded expenses do not automatically change the budget. Fiscal power defaults to {plan.hp} CV when missing. The resale model uses default condition and origin.</p>
      </details>
    </section>
    {failed&&<p role="alert">AI inputs unavailable. Check the AI service.</p>}
    {stats.isError&&<p role="alert">Recorded financial data is unavailable.</p>}
    {selected.length===0?<p>Select a vehicle to begin.</p>:<>
      {results.some(r=>r.isFetching)&&<p role="status">Calculating forecasts…</p>}
      {rows.map(({c,info})=>info&&(!info.value||!info.risk)&&<p key={c.id} role="alert">{caption(c)} · {!info.value?"Resale unavailable for these details. Check the vehicle data.":"Simulation unavailable. Check purchase price and projected depreciation."}</p>)}
      {rows.length===1&&rows[0].info?.value&&<section>
        <h2>Market value · {caption(rows[0].c)}</h2>
        <p>{rows[0].info.hp} CV {rows[0].c.fiscal_hp?"recorded":"assumed"} · Five-year resale projection with estimated range</p>
        <RangeLineChart height={240} data={rows[0].info.value.curve.map(pt=>({...pt,label:pt.years_ahead?"Year "+pt.years_ahead:"Today"}))}/>
      </section>}
      <section><h2>{compare?"Side-by-side analysis":"Vehicle analysis"}</h2>
        <div className={s.table}><table><thead><tr><th>Indicator</th>{rows.map(({c})=><th key={c.id}>{c.brand} {c.model}<br/>{c.registration}</th>)}</tr></thead>
        <tbody>{[
          "Recorded payments","Recorded expenses","Recorded cash balance","Listed daily rate","Suggested daily rate","Pricing source",
          "Fiscal power","Current resale","Resale in five years","First-year depreciation","Investment basis","Projected annual profit","Projected ROI","Simulated loss probability","Cost index"
        ].map((label,i)=><tr key={label}><th>{label}</th>{rows.map(({c,info,ledger})=>{
          const risk=info?.risk;
          const cell=[
            ledger&&money(ledger.paid),ledger&&money(ledger.costs),ledger&&money(ledger.paid-ledger.costs),money(c.daily_rate_mad),
            info?.suggested!=null?money(info.suggested):null,info?.source,info&&info.hp+" CV"+(c.fiscal_hp?"":" (assumed)"),
            info?.value&&formatMAD(info.value.current.value),info?.value&&formatMAD(info.value.curve.at(-1)?.value),
            info?.loss!=null?formatMAD(info.loss):null,info?.base&&formatMAD(info.base)+(c.purchase_mad?" purchase":" estimate"),
            risk&&formatMAD(risk.periods[0].mean),risk&&formatPercent(risk.roi),risk&&formatPercent(risk.loss,2),info?.indexCity
          ][i];
          return <td key={c.id}>{cell??"—"}</td>;
        })}</tr>)}</tbody></table></div>
        <p>Recorded totals cover the previous 12 months through today. Demo payments, refunds, deposits and depreciation are excluded from cash balance.</p>
        <p>Forecasts use 10,000 simulations, rounded daily rates and estimated first-year loss in market value. ROI uses purchase price when recorded, otherwise current estimated value. City medians are general benchmarks.</p>
        {rows.map(({c,info})=>info?.value?.warnings.length?<p key={c.id}>{c.registration} · {info.value.warnings.join(" ")}</p>:null)}
      </section>
    </>}
  </>;
}

export function FleetInsights(props:Props){
  if(props.tab==="Advisor")return <section><h2>Investment Advisor</h2><Planner expanded initialCity={props.cars[0]?.city}/></section>;
  if(!props.cars.length)return <section><h2>Add a vehicle in Fleet to get started.</h2></section>;
  if(props.tab==="Expenses")return <Expenses {...props}/>;
  return <Intelligence {...props}/>;
}
