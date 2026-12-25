"use client";

import {useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {api} from "@/lib/session";
import type {components} from "@/lib/api/schema";
import {KpiCard} from "@/design-system";
import {formatMAD} from "@/design-system/format";
import type {FleetRow} from "./fleet-insights";
import {adjust,capacity,history,type Activity} from "./outlook-math";
import s from "./dashboard.module.css";

type Props={rows:FleetRow[];today:string;pending:boolean;ledgerError:boolean;
  submit:(path:string,data:unknown,message?:string)=>Promise<void>};
const percent=(n:number)=>Math.round(n*100)+"%";
const money=(n?:number|null)=>n==null?"—":formatMAD(n);
const months="January February March April May June July August September October November December".split(" ");
const sum=(list:number[])=>list.reduce((a,b)=>a+b,0);

export function Outlook({rows,today,pending,ledgerError,submit}:Props){
  const activity=useQuery({queryKey:["activity"],queryFn:()=>api<Activity[]>("manage/activity")});
  const demand=useQuery({queryKey:["outlook-demand"],queryFn:()=>api<components["schemas"]["DemandReport"]>("ai/demand/forecast")});
  const [month,setMonth]=useState(1);
  const [fallback,setFallback]=useState(60);
  const [anchors]=useState(()=>new Map(rows.map(({c})=>[c.id,c.daily_rate_mad])));
  if(activity.isPending||demand.isPending)return <section>Loading fleet outlook…</section>;
  if(activity.isError)return <section>Booking history unavailable. <button onClick={()=>activity.refetch()}>Retry</button></section>;
  const city=rows[0].c.city;
  const market=demand.data?.cities.find(m=>!m.city.localeCompare(city.trim(),"en",{sensitivity:"base"}));
  const reliable=market&&market.mae<market.flat_mae;
  const year=demand.data?.year??Number(today.slice(0,4))+1;
  const fleet=rows.map(({c,info,ledger})=>{
    const events=activity.data.filter(r=>r.vehicle===c.id);
    const past=history(events,today);
    const net=ledger?ledger.paid-ledger.costs:null;
    const loss=info?.loss;
    const supported=past.share!==null&&ledger&&ledger.paid>0&&ledger.expense_count>0;
    const profit=supported&&net!==null&&loss!=null?net-loss:null;
    const advice=profit!==null?(profit<0?"Review replacement · negative after depreciation":"Keep · positive or break-even"):
      info?.risk&&info.risk.loss>=.5?"Review costs · high simulated loss risk":"More history needed";
    return {c,info,ledger,events,past,net,profit,advice};
  });
  const calendar=months.map((name,i)=>{
    const index=market?.points.find(p=>p.month===i+1)?.index;
    const factor=reliable&&index!=null?index/100:1;
    const cars=fleet.map(row=>{
      const {available,booked}=capacity(row.events,year,i+1);
      const baseline=row.past.share??fallback/100;
      const expected=Math.min(1,baseline*factor);
      return {...row,available,booked,expected,estimate:Math.max(booked,available*expected)};
    });
    const days=sum(cars.map(r=>r.available));
    const booked=sum(cars.map(r=>r.booked));
    return {name,index,factor,cars,days,booked,share:days?sum(cars.map(r=>r.estimate))/days:0};
  });
  const period=calendar[month-1];
  const complete=fleet.every(r=>r.ledger);
  const valued=fleet.flatMap(r=>r.info?.value?[r.info.value.current.value]:[]);
  const count=fleet.filter(r=>r.profit!==null&&r.profit<0).length;
  return <>
    <section>
      <h2>{city} · Fleet outlook</h2>
      <div className={s.metrics}>
        <KpiCard label="Estimated resale" value={money(valued.length?sum(valued):null)} hint={valued.length+" of "+fleet.length+" active cars valued"}/>
        <KpiCard label="Recorded balance" value={money(complete?sum(fleet.map(r=>r.net!)):null)} hint="Last 12 months · active fleet"/>
        <KpiCard label="Expected occupancy" value={period.days?percent(period.share):"—"} hint={period.name+" "+year}/>
        <KpiCard label="Replacement reviews" value={pending?"…":String(count)} hint={fleet.filter(r=>r.profit!==null).length+" cars with enough data"}/>
      </div>
      {ledgerError&&<p role="alert">Payment and expense history unavailable.</p>}
      {pending?<p>Analyzing active vehicles…</p>:valued.length<fleet.length&&<p>Cars without a valuation are excluded from the resale total.</p>}
      <h2>Monthly demand · {year}</h2>
      <p>100 represents typical daily UK air passenger traffic for this city. This is a seasonal indicator for rental planning.</p>
      {!reliable&&<p>{market?"Seasonality was unreliable in past tests.":"No local forecast available."} Occupancy and prices use a neutral seasonal adjustment.</p>}
      <div className={s.split}>
        <label>Planning month<select value={month} onChange={e=>setMonth(+e.target.value)}>
          {months.map((m,i)=><option key={m} value={i+1}>{m}</option>)}
        </select></label>
        <label>Fallback occupancy · {fallback}%<input type="range" min="0" max="100" value={fallback} onChange={e=>setFallback(+e.target.value)}/></label>
      </div>
      <p>{fleet.filter(r=>r.past.share===null).length} cars use the fallback. Others use completed rental days since the first trip in the past year, with at least three trips and 90 days of history. Expected occupancy includes booked days and excludes blocked capacity.</p>
      <div className={s.table}><table><thead><tr><th>Month</th><th>Travel index</th><th>Booked / rentable days</th><th>Expected occupancy</th></tr></thead>
        <tbody>{calendar.map(r=><tr key={r.name} style={r===period?{background:"#eaf3ff"}:undefined}>
          <td>{r.name}</td><td>{r.index==null?"—":Math.round(r.index)+(r.index>=110?" · High":r.index<=90?" · Low":" · Typical")}</td>
          <td>{r.booked} / {r.days}</td><td>{r.days?<><progress max={1} value={r.share} aria-label={r.name}/> {percent(r.share)}</>:"Unavailable"}</td>
        </tr>)}</tbody></table></div>
    </section>
    <section><h2>Daily rate suggestions · {period.name}</h2>
      <p>Prices use the matched AI rate or the listed rate when this view opened. Seasonality and bookings above expected occupancy adjust this reference by up to 20%. Applying a rate changes the base price for all new bookings.</p>
      <div className={s.table}><table><thead><tr><th>Vehicle</th><th>Booked days</th><th>Listed</th><th>Reference</th><th>Suggested</th><th>Action</th></tr></thead>
      <tbody>{period.cars.map(({c,info,booked,available,expected})=>{
        const matched=info?.source==="AI rate"&&info.suggested!=null;
        const anchor=matched?info.suggested!:anchors.get(c.id)??c.daily_rate_mad;
        const rate=adjust(anchor,period.factor,available?booked/available:0,expected);
        const open=available>booked&&c.status!=="Maintenance"&&year*100+month>=Number(today.slice(0,7).replace("-",""));
        return <tr key={c.id}><td>{c.brand} {c.model} · {c.registration}</td><td>{booked} / {available}</td>
          <td>{money(c.daily_rate_mad)}</td><td>{matched?"AI":"Listed"} · {money(anchor)}</td><td>{open&&!pending?money(rate):"—"}</td>
          <td>{open?<button disabled={pending||rate===c.daily_rate_mad} onClick={()=>{
            if(confirm("Set "+c.registration+" to "+money(rate)+" per day for all new bookings? Existing quotes stay unchanged."))
              void submit("manage/rates/"+c.id,{previous:c.daily_rate_mad,rate},"Daily rate updated.");
          }}>{rate===c.daily_rate_mad?"Current rate":"Apply rate"}</button>:"Unavailable"}</td></tr>;
      })}</tbody></table></div>
    </section>
    <section><h2>Profitability and replacement</h2>
      <p>Recorded balance uses paid, non-demo receipts less recorded expenses over 12 months. The history scenario repeats this balance and subtracts projected one-year depreciation. Check for missing costs and partial years before replacing a vehicle.</p>
      <div className={s.table}><table><thead><tr>{["Vehicle","Trips","Paid","Expenses","Balance","Resale","Depreciation","History scenario","Simulated profit","Recommendation"].map(label=><th key={label}>{label}</th>)}</tr></thead>
      <tbody>{fleet.map(({c,past,ledger,net,info,profit,advice})=><tr key={c.id}>
        <td>{c.brand} {c.model} · {c.registration}</td><td>{past.trips}</td><td>{money(ledger?.paid)}</td><td>{money(ledger?.costs)}</td>
        <td>{money(net)}</td><td>{money(info?.value?.current.value)}</td><td>{money(info?.loss)}</td><td>{money(profit)}</td>
        <td>{money(info?.risk?.periods[0]?.mean)}</td><td>{pending?"Analyzing…":advice}</td>
      </tr>)}</tbody></table></div>
      <p>The history scenario requires sufficient trip history, a payment, an expense and a valuation. The separate simulation uses 240 rental days at listed rates, 30,000 km, 15,000 MAD in annual costs and up to 6,000 MAD in unexpected costs. A simulated loss probability of 50% or more triggers a cost review when history is insufficient.</p>
    </section>
  </>;
}
