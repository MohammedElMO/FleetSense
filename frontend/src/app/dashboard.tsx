"use client";

import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, ArrowUpRight, Building2, CalendarDays, CarFront, ChartNoAxesCombined, ChevronLeft, ChevronRight, Gauge, History, LayoutDashboard, LogOut, Sparkles, Star, UserRound, Users, Wrench } from "lucide-react";
import { KpiCard } from "@/design-system";
import { formatMAD } from "@/design-system/format";
import { api, type User } from "@/lib/session";
import type { Booking, Car } from "./page-types";
import s from "./dashboard.module.css";

const icons={
  Outlook:ChartNoAxesCombined,Intelligence:Sparkles,Compare:ChartNoAxesCombined,Expenses:History,Advisor:Gauge,
  Overview:LayoutDashboard,Fleet:CarFront,Calendar:CalendarDays,Maintenance:Wrench,
  Financials:ChartNoAxesCombined,Agencies:Building2,Users:Users,Monitoring:Activity,
  Browse:CarFront,Reservations:CalendarDays,History:History,Profile:UserRound,Reviews:Star
};
export type Tab=keyof typeof icons;
type Go=(t:Tab)=>void;
type Submit=(path:string,data:unknown,message?:string)=>Promise<void>;
const tabs:Record<User["role"],Tab[]>={
  AGENCY:["Overview","Fleet","Calendar","Maintenance","Financials","Expenses","Outlook","Intelligence","Compare","Advisor"],
  ADMIN:["Overview","Agencies","Users","Fleet","Calendar","Financials","Expenses","Outlook","Intelligence","Compare","Advisor","Monitoring"],
  CUSTOMER:["Browse","Reservations","History","Reviews","Profile"]
};
const french:Partial<Record<Tab,string>>={Overview:"Vue générale",Agencies:"Agences",Users:"Utilisateurs",Fleet:"Parc automobile",Calendar:"Calendrier",Maintenance:"Entretien",Financials:"Finances",Expenses:"Dépenses",Outlook:"Perspectives",Intelligence:"Analyse IA",Compare:"Comparateur",Advisor:"Investissement",Monitoring:"Supervision",Browse:"Trouver une voiture",Reservations:"Mes réservations",History:"Historique",Reviews:"Mes avis",Profile:"Mon profil"};
const titles:Partial<Record<Tab,string>>={Advisor:"Investment planning",Intelligence:"Vehicle intelligence",Compare:"Compare vehicles",Expenses:"Expense management",Browse:"Find a car",History:"Rental history",Calendar:"Reservation calendar",Financials:"Financial analytics",Monitoring:"Platform health",Fleet:"Vehicle management",Users:"User access"};
export function Shell({user,tab,go,children,logout}:{user:User;tab:Tab;go:Go;children:ReactNode;logout:()=>void}){
  return <div className={s.shell}>
    <aside className={s.side}>
      <div className={s.logo}><Gauge size={28}/> FleetSense</div>
      <div className={s.role}>{user.role==="ADMIN"?"Administration":user.role==="AGENCY"?"Espace agence":"Espace client"}</div>
      <nav>{tabs[user.role].map(t=>{
        const Icon=icons[t];
        return <button key={t} aria-current={tab===t?"page":undefined} onClick={()=>go(t)}><Icon size={18}/>{french[t]??t}</button>;
      })}
      {user.role!=="CUSTOMER" && <a href="/lab"><Sparkles size={18}/>AI Intelligence<ArrowUpRight size={15}/></a>}
      </nav>
      <button className={s.exit} onClick={logout}><LogOut size={17}/>Déconnexion</button>
    </aside>
    <div className={s.content}>
      <div className={s.top}><span>FleetSense / <b>{french[tab]??tab}</b></span><span>{user.name} <i>{user.name.slice(0,1).toUpperCase()}</i></span></div>
      <div className={s.heading}><h1>{french[tab]??titles[tab]??(tab==="Overview"?(user.role==="ADMIN"?"Platform overview":"Fleet overview"):tab)}</h1>
        <span>{new Intl.DateTimeFormat("fr-FR",{dateStyle:"long",timeZone:"Africa/Casablanca"}).format(new Date())}</span></div>
      {children}
    </div>
  </div>;
}

export type Agency={id:string; name:string; city:string; approved:boolean; email:string};
type Account=User & {id:string;enabled:boolean;pending:boolean};
type Finance={month:string;paid:number;cost:number};
type Service={id:string;registration:string;agency:string;started:string;finished:string|null;status:string};
function offset(month:string,n:number){
  return new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5))-1+n,1)).toISOString().slice(0,7);
}
function label(month:string){
  return new Date(month+"-01T12:00Z").toLocaleString("en-GB",{month:"long",year:"numeric",timeZone:"UTC"});
}
function Period({month,set}:{month:string;set:(m:string)=>void}){
  return <div className={s.period}><button aria-label="Previous month" onClick={()=>set(offset(month,-1))}><ChevronLeft size={16}/></button>
    <b>{label(month)}</b><button aria-label="Next month" onClick={()=>set(offset(month,1))}><ChevronRight size={16}/></button></div>;
}
export function Calendar({bookings,today,day,pick}:{bookings:Booking[];today:string;day:string;pick:(d:string)=>void}){
  const [month,setMonth]=useState((day||today).slice(0,7));
  const first=new Date(month+"-01T00:00Z");
  const count=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
  const live=bookings.filter(b=>!["CANCELLED","EXPIRED","REJECTED"].includes(b.status));
  return <section><div className={s.split}><Period month={month} set={m=>{setMonth(m);pick("");}}/>
    <button onClick={()=>pick("")}>All reservations</button></div>
    <div className={s.days}>{["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=><strong key={d}>{d}</strong>)}
    {Array.from({length:count},(_,i)=>{
      const key=month+"-"+String(i+1).padStart(2,"0");
      const n=live.filter(b=>b.start<=key&&key<b.finish).length;
      const returns=live.filter(b=>b.finish===key).length;
      return <button key={key} style={{gridColumnStart:i===0?(first.getUTCDay()+6)%7+1:undefined}}
        aria-pressed={day===key} data-today={today===key} onClick={()=>pick(day===key?"":key)}>
        {i+1}{n>0 && <span>{n} rental{n===1?"":"s"}</span>}{returns>0&&<em>{returns} due</em>}</button>;
    })}</div><p>Select a date to see rentals and returns. Times follow Morocco local time.</p></section>;
}

export function Panels({tab,go,cars,bookings,agencies,admin,today,submit}:{
  tab:Tab;go:Go;cars:Car[];bookings:Booking[];agencies:Agency[];admin:boolean;today:string;submit:Submit;
}){
  const [month,setMonth]=useState(today.slice(0,7));
  const users=useQuery({queryKey:["accounts"],queryFn:()=>api<Account[]>("admin/users"),enabled:admin});
  const ledger=useQuery({queryKey:["finance"],queryFn:()=>api<Finance[]>("manage/finance"),enabled:tab==="Overview"||tab==="Financials"});
  const service=useQuery({queryKey:["service"],queryFn:()=>api<Service[]>("manage/service-log"),enabled:tab==="Maintenance"});
  const health=useQuery({queryKey:["monitor"],enabled:admin&&tab==="Monitoring",refetchInterval:30000,retry:false,
    queryFn:async()=>Promise.all(["health","ai/health"].map(async path=>{
      try{await api(path);return true;}catch{return false;}
    }))});
  if(tab==="Monitoring") return <section><h2>Service checks</h2><p>HTTP availability checked every 30 seconds.</p>
    {["Spring Boot & PostgreSQL","AI gateway"].map((name,i)=><div className={s.item} key={name}>{name}
      <b>{!health.data?"Checking…":health.data[i]?"Reachable":"Unavailable"}</b></div>)}
      <button onClick={()=>health.refetch()}>Check now</button></section>;
  if(tab==="Users") return <section><h2>Platform accounts</h2>
    {users.error?.message}
    {users.data?.map(u=><div key={u.id} className={s.item}><div><b>{u.name}</b><p>{u.email}</p></div><small>{u.role}</small>
      {u.pending?"Awaiting verification":u.role!=="ADMIN"&&<button onClick={()=>{
        if(confirm((u.enabled?"Disable ":"Enable ")+u.email+"?")) void submit("admin/users/"+u.id+"/access?enabled="+!u.enabled,{});
      }}>{u.enabled?"Disable":"Enable"}</button>}</div>)}</section>;
  if(tab==="Maintenance") return <section><div className={s.split}><h2>Service history</h2><button onClick={()=>go("Fleet")}>Manage fleet</button></div>
    {service.error?.message}
    {service.data?.length===0&&<p>No maintenance recorded. Start maintenance from a vehicle card.</p>}
    {service.data?.map(r=><div key={r.id} className={s.item}><b>{r.registration} · {r.agency}</b><span>{r.started} → {r.finished??"In progress"}</span><small>{r.status}</small></div>)}</section>;
  if(tab!=="Overview"&&tab!=="Financials") return null;

  const fleet=cars.filter(c=>c.active);
  const rented=fleet.filter(c=>c.status==="Rented").length;
  const active=bookings.filter(b=>["CONFIRMED","ACTIVE","COMPLETED"].includes(b.status));
  const pending=bookings.filter(b=>b.status==="PENDING").length;
  const totals=(m:string)=>{
    const row=ledger.data?.find(f=>f.month===m);
    const jobs=active.filter(b=>b.start.startsWith(m));
    return {month:m,paid:row?.paid??0,cost:row?.cost??0,quotes:jobs.reduce((sum,b)=>sum+Number(b.quoted_mad),0),count:jobs.length};
  };
  const current=totals(month);
  const months=Array.from({length:6},(_,i)=>totals(offset(month,i-5)));
  const max=Math.max(1,...months.map(m=>m.quotes));
  const next=active.filter(b=>b.status==="ACTIVE"||b.status==="CONFIRMED"&&b.finish>=today)
    .sort((a,b)=>a.start.localeCompare(b.start)).slice(0,5);
  const money=(v:number)=>ledger.data?formatMAD(v):"—";
  return <>
    {ledger.error && <p role="alert">{ledger.error.message}</p>}
    {pending>0 && <div className={s.shortcuts}><button onClick={()=>go("Calendar")}>Review booking requests ({pending}) →</button></div>}
    {admin && tab==="Overview" && <div className={s.shortcuts}>
      <button onClick={()=>go("Agencies")}>{agencies.length} agencies · {agencies.filter(a=>!a.approved).length} pending approval</button>
      <button onClick={()=>go("Users")}>{users.data?.length??"—"} accounts</button>
      <button onClick={()=>go("Monitoring")}>Check platform health →</button></div>}
    <div className={s.split}><h2>{tab==="Overview"?"Monthly performance":"Monthly statement"}</h2><Period month={month} set={setMonth}/></div>
    <div className={s.metrics}>
      <KpiCard label="Recorded revenue" value={money(current.paid)} hint="Paid transactions only" accent/>
      <KpiCard label="Booking value" value={formatMAD(current.quotes)} hint={current.count+" rentals starting this month"}/>
      <KpiCard label="Recorded expenses" value={money(current.cost)} hint="Vehicle expenses"/>
      {tab==="Financials"?<KpiCard label="Cash balance" value={money(current.paid-current.cost)} hint="Payments less vehicle expenses"/>:
        <KpiCard label="Occupancy now" value={fleet.length?Math.round(100*rented/fleet.length)+"%":"—"} hint={rented+" rented / "+fleet.length+" listed"}/>}
    </div>
    <div className={s.panels}>
      <section><h2>Booking value</h2><p>Quoted MAD by pickup month · cancelled rentals excluded</p>
        <div className={s.bars}>{months.map(m=><div key={m.month}>
          <b>{m.quotes?new Intl.NumberFormat("en",{notation:"compact"}).format(m.quotes):"0"}</b>
          <div title={formatMAD(m.quotes)} style={{height:Math.max(2,Math.round(125*m.quotes/max))}}/>
          <span>{label(m.month).slice(0,3)}</span></div>)}</div>
      </section>
      <section><div className={s.split}><h2>Fleet now</h2><button onClick={()=>go("Fleet")}>View fleet</button></div>
        {["Available","Reserved","Rented","Maintenance","Archived"].map((status,i)=><div className={s.stat} key={status}>
          <i style={{background:["#11996f","#e4a130","#305ee8","#9160d7","#9aa4b5"][i]}}/>{status}
          <b>{cars.filter(c=>c.status===status).length}</b></div>)}</section>
    </div>
    {tab==="Overview"?<section><div className={s.split}><h2>Current & upcoming rentals</h2><button onClick={()=>go("Calendar")}>Open calendar</button></div>
      {!next.length&&<p>No active or upcoming reservations.</p>}
      {next.map(b=><div className={s.item} key={b.id}><b>{b.car} · {b.registration}</b><span>{b.full_name}</span><span>{b.start} → {b.finish}</span><small>{b.status}</small></div>)}</section>:
      <section><h2>Six-month statement</h2><p>Payment month follows transaction creation. Only recorded payments and expenses affect the balance.</p>
        <div className={s.table}><table><thead><tr>{["Month","Bookings","Quoted","Paid","Expenses","Balance"].map(t=><th key={t}>{t}</th>)}</tr></thead>
          <tbody>{months.map(m=><tr key={m.month}><td>{label(m.month)}</td><td>{m.count}</td><td>{formatMAD(m.quotes)}</td><td>{money(m.paid)}</td><td>{money(m.cost)}</td><td>{money(m.paid-m.cost)}</td></tr>)}</tbody></table></div></section>}
  </>;
}
