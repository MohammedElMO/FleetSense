"use client";

import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Building2, CalendarDays, CarFront, ChartNoAxesCombined, ChevronLeft, ChevronRight, Gauge, History, LayoutDashboard, LogOut, Sparkles, Star, UserRound, Users, Wrench } from "lucide-react";
import {Languages,useLanguage} from "@/features/journey/language";
import {FleetLogo} from "@/design-system/components/fleet-logo";
import {VehicleVisual} from "@/design-system/components/vehicle-visual";
import { KpiCard } from "@/design-system";
import { formatMAD } from "@/design-system/format";
import { api, type User } from "@/lib/session";
import type { Booking, Car } from "./page-types";
import s from "./dashboard.module.css";

const icons={
  Directory:Users,Contracts:History,Settings:UserRound,Documents:History,
  Outlook:ChartNoAxesCombined,Intelligence:Sparkles,Compare:ChartNoAxesCombined,Expenses:History,Advisor:Gauge,
  Overview:LayoutDashboard,Fleet:CarFront,Calendar:CalendarDays,Maintenance:Wrench,
  Financials:ChartNoAxesCombined,Agencies:Building2,Users:Users,Performance:ChartNoAxesCombined,Scenarios:Sparkles,
  Browse:CarFront,Reservations:CalendarDays,History:History,Profile:UserRound,Reviews:Star
};
export type Tab=keyof typeof icons;
type Go=(t:Tab)=>void;
type Submit=(path:string,data:unknown,message?:string)=>Promise<void>;
const tabs:Record<User["role"],Tab[]>={
  AGENCY:["Overview","Fleet","Calendar","Directory","Contracts","Maintenance","Financials","Performance","Expenses","Outlook","Scenarios","Intelligence","Compare","Advisor","Settings"],
  ADMIN:["Overview","Agencies","Users","Fleet","Calendar","Directory","Contracts","Financials","Performance","Expenses","Outlook","Scenarios","Intelligence","Compare","Advisor","Settings"],
  CUSTOMER:["Browse","Reservations","History","Reviews","Documents","Profile"]
};
const french:Partial<Record<Tab,string>>={Directory:"Clients",Contracts:"Contrats",Settings:"Mon espace",Overview:"Vue générale",Agencies:"Agences",Users:"Utilisateurs",Fleet:"Parc automobile",Calendar:"Calendrier",Maintenance:"Entretien",Financials:"Finances",Expenses:"Dépenses",Outlook:"Perspectives",Intelligence:"Analyse IA",Compare:"Comparateur",Advisor:"Investissement",Performance:"Performance du parc",Scenarios:"Simulations",Browse:"Trouver une voiture",Reservations:"Mes réservations",History:"Historique",Reviews:"Mes avis",Profile:"Mon profil"};
const titles:Partial<Record<Tab,string>>={Advisor:"Investment planning",Intelligence:"Vehicle intelligence",Compare:"Compare vehicles",Expenses:"Expense management",Browse:"Find a car",History:"Rental history",Calendar:"Reservation calendar",Financials:"Financial analytics",Scenarios:"Simulations",Fleet:"Vehicle management",Users:"User access"};
export function Shell({user,tab,go,children,logout}:{user:User;tab:Tab;go:Go;children:ReactNode;logout:()=>void}){
  const {t:tr}=useLanguage();
  const names:Partial<Record<Tab,string>>={Documents:tr("Mes documents","My documents","وثائقي"),Browse:tr("Trouver une voiture","Find a car","ابحث عن سيارة"),Reservations:tr("Mes réservations","My reservations","حجوزاتي"),History:tr("Historique","History","السجل"),Reviews:tr("Mes avis","Reviews","تقييماتي"),Profile:tr("Mon profil","Profile","ملفي")};
  const customer=user.role==="CUSTOMER";
  const admin=user.role==="ADMIN";
  const home=tab==="Overview"||tab==="Reservations";
  const shortcut:Tab=customer?"Browse":admin?"Agencies":"Calendar";
  return <div className={s.shell} data-role={user.role}>
    <aside className={s.side}>
      <div className={s.logo}><FleetLogo/></div>
      <div className={s.role}>{user.role==="ADMIN"?"Administration":user.role==="AGENCY"?"Espace agence":tr("Espace client","Customer area","فضاء العميل")}</div>
      <nav>{tabs[user.role].map(t=>{
        const Icon=icons[t];
        return <button key={t} aria-current={tab===t?"page":undefined} onClick={()=>go(t)}><Icon size={18}/>{names[t]??french[t]??t}</button>;
      })}
      </nav>
      <button className={s.exit} onClick={logout}><LogOut size={17}/>{tr("Déconnexion","Sign out","خروج")}</button>
    </aside>
    <div className={s.content}>
      <div className={s.top}>{customer&&<Languages/>}<span>FleetSense / <b>{names[tab]??french[tab]??tab}</b></span><span>{user.name} <i>{user.name.slice(0,1).toUpperCase()}</i></span></div>
      <div className={s.heading} data-home={home}>
        <div>{home&&<div className={s.eyebrow}>{customer?tr("Mes voyages","My trips","رحلاتي"):admin?"Pilotage de la plateforme":"Activité de l’agence"}</div>}
        <h1>{names[tab]??french[tab]??titles[tab]??(tab==="Overview"?(user.role==="ADMIN"?"Platform overview":"Fleet overview"):tab)}</h1></div>
        <div className={s.headingRight}><span>{new Intl.DateTimeFormat(customer?tr("fr-FR","en-GB","ar-MA"):"fr-FR",{dateStyle:"long",timeZone:"Africa/Casablanca"}).format(new Date())}</span>
        {home&&<button onClick={()=>go(shortcut)}>{customer?names.Browse:admin?"Gérer les agences":"Voir le calendrier"} <ArrowUpRight size={16}/></button>}
        </div></div>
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
  return new Date(month+"-01T12:00Z").toLocaleString("fr-FR",{month:"long",year:"numeric",timeZone:"UTC"});
}
function Period({month,set}:{month:string;set:(m:string)=>void}){
  return <div className={s.period}><button aria-label="Mois précédent" onClick={()=>set(offset(month,-1))}><ChevronLeft size={16}/></button>
    <b>{label(month)}</b><button aria-label="Mois suivant" onClick={()=>set(offset(month,1))}><ChevronRight size={16}/></button></div>;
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
  const simulation=useQuery({queryKey:["simulation-summary"],enabled:tab==="Overview",
    queryFn:()=>api<{city:string;total:number;active:number;modeled:number;approximate:number;fallback:number;average:number}[]>("manage/simulation/summary")});
  const ledger=useQuery({queryKey:["finance"],queryFn:()=>api<Finance[]>("manage/finance"),enabled:tab==="Overview"||tab==="Financials"});
  const service=useQuery({queryKey:["service"],queryFn:()=>api<Service[]>("manage/service-log"),enabled:tab==="Maintenance"});
  if(tab==="Performance")return <Performance/>;
  if(tab==="Users") return <section><h2>Comptes de la plateforme</h2>
    {users.error?.message}
    {users.data?.map(u=><div key={u.id} className={s.item}><div><b>{u.name}</b><p>{u.email}</p></div><small>{u.role}</small>
      {u.pending?"Vérification en attente":u.role!=="ADMIN"&&<button onClick={()=>{
        if(confirm((u.enabled?"Disable ":"Enable ")+u.email+"?")) void submit("admin/users/"+u.id+"/access?enabled="+!u.enabled,{});
      }}>{u.enabled?"Désactiver":"Activer"}</button>}</div>)}</section>;
  if(tab==="Maintenance") return <section><div className={s.split}><h2>Historique des entretiens</h2><button onClick={()=>go("Fleet")}>Gérer le parc</button></div>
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
    {pending>0 && <div className={s.shortcuts}><button onClick={()=>go("Calendar")}>Demandes à traiter ({pending}) →</button></div>}
    {!admin&&tab==="Overview"&&<div className={s.shortcuts}><button onClick={()=>go("Fleet")}><CarFront size={17}/> Gérer le parc</button><button onClick={()=>go("Advisor")}><Sparkles size={17}/> Planifier un achat</button><button onClick={()=>go("Expenses")}>Suivre les dépenses</button></div>}
    {admin && tab==="Overview" && <div className={s.shortcuts}>
      <button onClick={()=>go("Agencies")}><Building2 size={17}/> {agencies.length} agence{agencies.length===1?"":"s"} · {agencies.filter(a=>!a.approved).length} en attente</button>
      <button onClick={()=>go("Users")}><Users size={17}/> {users.data?.length??"—"} comptes</button>
      <button onClick={()=>go("Scenarios")}><Sparkles size={17}/> Simulations</button></div>}
    <div className={s.split}><h2>{tab==="Overview"?"Bilan mensuel":"Relevé mensuel"}</h2><Period month={month} set={setMonth}/></div>
    <div className={s.metrics}>
      <KpiCard label="Encaissements" value={money(current.paid)} hint="Paiements reçus" accent/>
      <KpiCard label="Valeur des réservations" value={formatMAD(current.quotes)} hint={current.count+" locations ce mois-ci"}/>
      <KpiCard label="Dépenses" value={money(current.cost)} hint="Frais du parc"/>
      {tab==="Financials"?<KpiCard label="Solde" value={money(current.paid-current.cost)} hint="Encaissements moins dépenses"/>:
        <KpiCard label="Occupation actuelle" value={fleet.length?Math.round(100*rented/fleet.length)+"%":"—"} hint={rented+" en location sur "+fleet.length+" du parc initial"}/>}
    </div>
    <div className={s.panels}>
      <section><h2>Valeur des réservations</h2><p>Montants en MAD par mois de départ, hors annulations</p>
        <div className={s.bars}>{months.map(m=><div key={m.month}>
          <b>{m.quotes?new Intl.NumberFormat("fr-FR",{notation:"compact"}).format(m.quotes):"0"}</b>
          <div title={formatMAD(m.quotes)} style={{height:Math.max(2,Math.round(125*m.quotes/max))}}/>
          <span>{label(m.month).slice(0,3)}</span></div>)}</div>
      </section>
      <section><div className={s.split}><h2>État du parc initial</h2><button onClick={()=>go("Fleet")}>Voir le parc</button></div>
        {["Available","Reserved","Rented","Maintenance","Archived"].map((status,i)=><div className={s.stat} key={status}>
          <i style={{background:["#11996f","#e4a130","#305ee8","#9160d7","#9aa4b5"][i]}}/>{["Disponibles","Réservés","En location","Entretien","Archivés"][i]}
          <b>{cars.filter(c=>c.status===status).length}</b></div>)}</section>
    </div>
    {tab==="Overview"&&!!simulation.data?.length&&<section className={s.regions}>
      <div className={s.split}><h2>Parc simulé · {simulation.data.reduce((n,r)=>n+r.total,0).toLocaleString("fr-FR")} véhicules</h2>
      <button onClick={()=>go("Fleet")}>Parc automobile →</button></div>
      <p>Le taux d’occupation concerne le parc initial. Les réservations incluent les simulations.</p>
      <div>{simulation.data.map(r=><div key={r.city} className={s.region}>
        <b>{r.city}</b><strong>{r.active.toLocaleString("fr-FR")} actifs</strong><progress max={Math.max(...(simulation.data??[]).map(x=>x.total))} value={r.active} aria-label={r.city}/>
        <span>{formatMAD(r.average)} / jour en moyenne · {r.modeled} tarifs IA · {r.approximate} années proches · {r.fallback} médianes</span>
      </div>)}</div>
    </section>}
    {tab==="Overview"?<section><div className={s.split}><h2>Locations en cours et à venir</h2><button onClick={()=>go("Calendar")}>Calendrier</button></div>
      {!next.length&&<p>Aucune location en cours ou à venir.</p>}
      {next.map(b=><BookingHeader key={b.id} booking={b} staff/>)}</section>:
      <section><h2>Relevé des six derniers mois</h2><p>Le solde tient compte des paiements reçus et des dépenses enregistrées.</p>
        <div className={s.table}><table><thead><tr>{["Mois","Locations","Devis","Payé","Dépenses","Solde"].map(t=><th key={t}>{t}</th>)}</tr></thead>
          <tbody>{months.map(m=><tr key={m.month}><td>{label(m.month)}</td><td>{m.count}</td><td>{formatMAD(m.quotes)}</td><td>{money(m.paid)}</td><td>{money(m.cost)}</td><td>{money(m.paid-m.cost)}</td></tr>)}</tbody></table></div></section>}
  </>;
}

const statusText:Record<string,string>={PENDING:"En attente",CONFIRMED:"Confirmée",ACTIVE:"En cours",COMPLETED:"Terminée",CANCELLED:"Annulée",REJECTED:"Refusée",EXPIRED:"Expirée"};
function tripDate(day:string,lang:string){
  return new Date(day+"T12:00:00").toLocaleDateString(lang,{day:"numeric",month:"short",year:"numeric"});
}
export function BookingHeader({booking:b,staff}:{booking:Booking;staff:boolean}){
  const {lang,t}=useLanguage();
  const states:Record<string,string>={PENDING:t("En attente","Pending","قيد الانتظار"),CONFIRMED:t("Confirmée","Confirmed","مؤكد"),ACTIVE:t("En cours","Active","جارٍ"),COMPLETED:t("Terminée","Completed","مكتمل"),CANCELLED:t("Annulée","Cancelled","ملغى"),REJECTED:t("Refusée","Rejected","مرفوض"),EXPIRED:t("Expirée","Expired","منتهي")};
  return <div className={s.booking}>
    <div><VehicleVisual compact car={{...b,id:b.vehicle_id}} upload={b.vehicle_image?"/api/photos/"+b.vehicle_image:undefined}/></div>
    <div><b>{b.car.replaceAll("_"," ")}</b> <span data-status={b.status}>{states[b.status]??statusText[b.status]??b.status}</span>
      <div>{tripDate(b.start,lang)} → {tripDate(b.finish,lang)}</div>
      <div>{staff?b.full_name+" · ":""}{b.agency} · {b.registration}</div>
    </div>
    <strong>{b.quoted_mad!=null?formatMAD(b.quoted_mad):"—"}</strong>
  </div>;
}
export function CustomerSummary({bookings,go}:{bookings:Booking[];go:Go}){
  const {lang,t}=useLanguage();
  const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Africa/Casablanca"}).format(new Date());
  const next=bookings.filter(b=>b.status==="CONFIRMED"&&b.start>=today).sort((a,b)=>a.start.localeCompare(b.start))[0];
  return <div className={s.tripStats}>
    <div><CalendarDays/><span>{t("Prochain départ","Next pickup","الاستلام القادم")}<b>{next?tripDate(next.start,lang):t("À planifier","Not scheduled","غير محدد")}</b></span></div>
    <div><CarFront/><span>{t("En attente de validation","Awaiting approval","في انتظار الموافقة")}<b>{bookings.filter(b=>b.status==="PENDING").length}</b></span></div>
    <button onClick={()=>go("History")}><History/><span>{t("Locations terminées","Completed rentals","إيجارات مكتملة")}<b>{bookings.filter(b=>b.status==="COMPLETED").length}</b></span><ArrowUpRight size={18}/></button>
  </div>;
}

type PerformanceRow={id:string;agency:string;city:string;category:string;vehicles:number;occupied:number;rate:number;completed:number;collected:number};
function Performance(){
  const q=useQuery({queryKey:["fleet-summary"],queryFn:()=>api<PerformanceRow[]>("manage/fleet-summary")});
  const [city,choose]=useState("");
  const rows=(q.data??[]).filter(r=>!city||r.city===city);
  return <section>
    <div className={s.split}><h2>Performance du parc actif</h2>
      <select aria-label="Ville" value={city} onChange={e=>choose(e.target.value)}><option value="">Toutes les villes</option>
        {Array.from(new Set(q.data?.map(r=>r.city))).map(c=><option key={c}>{c}</option>)}</select></div>
    <p>Hors véhicules de simulation. Occupation actuelle, tarif affiché moyen, locations terminées et paiements encaissés depuis la mise en service. Les charges sont présentées séparément dans Finances.</p>
    {q.isPending?"Chargement…":q.isError?<button onClick={()=>void q.refetch()}>Réessayer</button>:!rows.length?"Aucun véhicule actif.":rows.map(r=>
      <div key={JSON.stringify([r.id,r.city,r.category])} className={s.item}>
        <div><b>{r.agency} · {r.city}</b><p>{r.category} · {r.occupied}/{r.vehicles} en location</p></div>
        <span>{formatMAD(r.rate)}/jour</span><span>{r.completed} locations terminées</span><b>{formatMAD(r.collected)}</b>
      </div>)}
  </section>
}
