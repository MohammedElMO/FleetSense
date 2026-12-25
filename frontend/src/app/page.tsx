"use client";

import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type User } from "@/lib/session";
import { formatMAD, formatKm } from "@/design-system/format";
import styles from "./rentals.module.css";
import Image from "next/image";
import { VehicleFields } from "./vehicle-fields";
import { Calendar, Panels, Shell, type Tab, type Agency } from "./dashboard";
import type { Car, Booking } from "./page-types";
import { RentalActions } from "./rental-actions";
import { FleetInsights } from "./fleet-insights";
import {Store,illustration} from "@/features/storefront/store";
const modes:Record<string,string>={"Sign in":"Connexion","Register customer":"Créer un compte client","Register agency":"Créer un espace agence","Verify email":"Vérifier mon adresse"};
type Fields = Record<string, FormDataEntryValue>;
function form(e:FormEvent<HTMLFormElement>):Fields {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget));
}
function today() {
  return new Intl.DateTimeFormat("sv-SE",{timeZone:"Africa/Casablanca"}).format(new Date());
}

function Gallery({car,staff,submit}:{car:Car;staff:boolean;submit:(path:string,data:unknown,message:string)=>Promise<void>}) {
  const [selected,select]=useState(0);
  const photos=car.photos?car.photos.split(",").map(item=>item.split(":")):[];
  const current=photos[selected]??photos[0];
  const next=[0,1,2,3,4,5].find(n=>!photos.some(([slot])=>Number(slot)===n));
  function upload(label:string,position:number) {
    return <label className={styles.upload}>{label}
      <input className="sr-only" type="file" accept="image/jpeg,image/png" onChange={e=>{
        const file=e.target.files?.[0];
        e.target.value="";
        if(!file) return;
        if(file.size>5242880) return void submitNotice();
        void submit("manage/vehicles/"+car.id+"/photo?position="+position,file,"Vehicle photo saved.");
      }}/>
    </label>;
  }
  function submitNotice(){window.alert("Choose a photo up to 5 MB.");}
  return <>
    {!current&&illustration(car)&&<Image unoptimized className={styles.cover} width={640} height={400} src={illustration(car)!} alt={car.model+" · Illustration"}/>}
    {current && <Image unoptimized className={styles.cover} src={"/api/photos/"+current[1]}
      width={640} height={400} alt={car.brand+" "+car.model+" · "+car.agency} />}
    {photos.length>1 && <div className={styles.row}>{photos.map(([slot,id],i)=>
      <button key={slot} className={styles.thumb} aria-pressed={current[1]===id} aria-label={"Show photo "+(i+1)}
        onClick={()=>select(i)}><Image unoptimized src={"/api/photos/"+id} width={48} height={32} alt=""/></button>)}</div>}
    {staff && <><div className={styles.row}>
      {next!==undefined && upload("Add photo",next)}
      {current && upload("Replace photo",Number(current[0]))}
      {current && <button className={styles.link} onClick={()=>{
        if(confirm("Remove this vehicle photo?")) {
          select(0);
          void submit("manage/vehicles/"+car.id+"/remove-photo?position="+current[0],{},"Photo removed.");
        }
      }}>Remove photo</button>}
    </div><p>{photos.length}/6 photos · JPEG or PNG · 5 MB each</p></>}
  </>;
}

export default function Home() {
  const [current,setCurrent]=useState<Tab>();
  const [focus,setFocus]=useState("");
  const [day,setDay]=useState("");
  const [filters,filter]=useState({category:"",gearbox:"",fuel:"",maximum:"",seats:""});
  const [agency,setAgency]=useState("");
  const cache = useQueryClient();
  const [mode,setMode] = useState("");
  const [notice,setNotice] = useState("");
  const [busy,setBusy] = useState(false);
  const [editing,edit] = useState<Car|null|undefined>();
  const [dates,setDates] = useState({start:"",end:""});
  const [search,setSearch] = useState("");
  const me = useQuery({queryKey:["me"],queryFn:()=>api<User>("me"),retry:false,refetchInterval:600000});
  const user=me.data;
  const admin=user?.role==="ADMIN";
  const staff=!!user && user.role!=="CUSTOMER";
  const tab=current??(staff?"Overview":"Browse");
  const go=(next:Tab,vehicle="")=>{
    setFocus(vehicle);
    setCurrent(next);setNotice("");edit(undefined);setDay("");setSearch("");
    setDates({start:"",end:""});window.scrollTo(0,0);
  };
  const days=(Date.parse(dates.end)-Date.parse(dates.start))/86400000;
  const valid=days>0 && days<=365 && dates.start>=today();
  const range=valid ? "?"+new URLSearchParams(dates) : "";
  const cars=useQuery({queryKey:["vehicles",range],queryFn:()=>api<Car[]>("vehicles"+range),enabled:staff});
  const bookings=useQuery({queryKey:["reservations"],queryFn:()=>api<Booking[]>("reservations"),enabled:!!user,refetchInterval:30000});
  const agencies=useQuery({queryKey:["agencies"],queryFn:()=>api<Agency[]>("admin/agencies"),enabled:admin});
  const error=[cars,bookings,agencies].find(q=>q.error)?.error;

  async function submit(path:string,data:unknown={},message="Changes saved.") {
    if(busy) return;
    setBusy(true);
    setNotice("");
    try {
      await api(path,data);
      if(path==="auth/logout" || path==="auth/login") {
        cache.clear();
        location.replace(path==="auth/login"?"/"+location.search:"/");
        return;
      }
      if(path.startsWith("auth/")) setMode(path==="auth/register" && (data as Fields).role==="CUSTOMER" ? "Verify email":"Sign in");
      edit(undefined);
      await cache.invalidateQueries();
      setNotice(message);
    } catch(e) {
      setNotice((e as Error).message);
    } finally { setBusy(false); }
  }

  const banner=(notice || error) && <p role="status" className={styles.notice}>{notice || error?.message}</p>;
  if(me.isPending) return <p className="p-8">Opening FleetSense…</p>;
  if(!mode&&(!user||me.isError))return <Store today={today()} auth={setMode} busy={busy}/>;
  if(!user || me.isError) return <main lang="fr" className={styles.root+" "+styles.auth}>
    <section className={styles.login}>
      <button className={styles.link} onClick={()=>{setMode("");setNotice("")}}>← FleetSense · Maroc</button>
      <h1>{modes[mode]}</h1>
      {banner}
      <form key={mode} onSubmit={e=>{
        const fields=form(e);
        if(mode==="Verify email") void submit("auth/verify",fields,"Adresse vérifiée. Connectez-vous pour continuer.");
        else if(mode==="Sign in") void submit("auth/login",fields);
        else void submit("auth/register",{...fields,role:mode==="Register agency"?"AGENCY":"CUSTOMER"},
          mode==="Register agency"?"Votre agence est en attente de validation.":"Consultez votre boîte mail pour obtenir le code.");
      }}>
        {mode==="Verify email" ? <label>Code de vérification<input required name="code" /></label> : <>
          {mode.startsWith("Register") && <label>{mode==="Register agency"?"Nom de l’agence":"Nom complet"}<input required name="name"/></label>}
          {mode==="Register agency" && <label>Ville<input required name="city"/></label>}
          <label>Email<input required name="email" type="email" autoComplete="email"/></label>
          <label>Mot de passe<input required name="password" type="password" minLength={10} maxLength={72}
            autoComplete={mode==="Sign in"?"current-password":"new-password"} placeholder="10 caractères minimum"/></label>
        </>}
        <button disabled={busy}>{modes[mode]}</button>
      </form>
      <div className={styles.row}>{["Sign in","Register customer","Register agency","Verify email"].filter(m=>m!==mode).map(m=>
        <button className={styles.link} key={m} onClick={()=>{setMode(m);setNotice("");}}>{modes[m]}</button>)}</div>
    </section>
  </main>;

  if(!staff&&tab==="Browse")return <Store today={today()} busy={busy} message={banner} account={()=>go("Reservations")}
    book={async data=>{
      setBusy(true);setNotice("");
      try{await api("reservations",data);await cache.invalidateQueries();return true}
      catch(e){setNotice((e as Error).message);return false}
      finally{setBusy(false)}
    }}/>;
  const visible=cars.data?.filter(c=>[c.city,c.brand,c.model,c.agency,c.registration].join(" ").toLowerCase().includes(search.toLowerCase())
    && (!filters.category||filters.category===c.category) && (!filters.fuel||filters.fuel===c.fuel)
    && (!filters.gearbox||filters.gearbox===c.gearbox) && (!filters.maximum||c.daily_rate_mad<=Number(filters.maximum))
    && (!filters.seats||(c.seats??0)>=Number(filters.seats)));
  const list=bookings.data?.filter(b=>{
    if(tab==="Calendar") return !day||(!["REJECTED","CANCELLED","EXPIRED"].includes(b.status)&&b.start<=day&&b.finish>=day);
    if(tab==="Reviews") return b.status==="COMPLETED";
    const past=["COMPLETED","CANCELLED","EXPIRED","REJECTED"].includes(b.status)||b.status==="CONFIRMED"&&b.finish<=today();
    return tab==="History"?past:!past;
  });
  return <main className={styles.root+" "+styles.workspace}>
    <Shell user={user} tab={tab} go={go} logout={()=>void submit("auth/logout")}>
    {banner}
    <fieldset disabled={busy}>
    {staff && <Panels tab={tab} go={go} cars={cars.data??[]} bookings={bookings.data??[]} agencies={agencies.data??[]}
      admin={admin} today={today()} submit={submit}/>}
    {staff && ["Outlook","Expenses","Compare","Intelligence","Advisor"].includes(tab) && (cars.data?
      <FleetInsights key={tab} tab={tab} focus={focus} cars={cars.data} today={today()} submit={submit}/>:
      <p>{cars.error?.message??"Loading inventory…"}</p>)}
    {tab==="Profile" && <section><h2>Informations personnelles</h2><p>{user.email}</p>
      <form onSubmit={e=>void submit("profile",form(e),"Profile updated.")}>
        <label>Nom complet<input name="name" defaultValue={user.name} required maxLength={100}/></label><button>Enregistrer</button>
      </form></section>}
    {admin && tab==="Agencies" && <section><h2>Agency approvals</h2>
      {agencies.data?.map(a=><div className={styles.row} key={a.id}><strong>{a.name}</strong>{a.city} · {a.email}
        {a.approved?<small>Approved</small>:<button onClick={()=>submit("admin/agencies/"+a.id+"/approve")}>Approve</button>}
        <button className={styles.link} onClick={()=>{const name=prompt("Agency name",a.name)?.trim();
          if(name && name!==a.name) void submit("admin/agencies/"+a.id+"/name",{name});}}>Rename</button></div>)}
      {!agencies.data?.length && <p>No agencies yet.</p>}
    </section>}
    {tab==="Fleet" && <section><div className={styles.row}><h2>{staff?"Vehicles":"Available cars"}</h2>
      {staff && <button onClick={()=>{setAgency("");edit(null);}}>Add vehicle</button>}</div>
      {staff && editing!==undefined && <form key={editing?.id??"new"} className={styles.grid} onSubmit={e=>{
        const fields=form(e);
        void submit("manage/vehicles"+(editing?"/"+editing.id:""),{...fields,agency_id:editing?.agency_id??fields.agency_id,
          fiscal_hp:fields.fiscal_hp||null,purchase_mad:fields.purchase_mad||null,purchase_date:fields.purchase_date||null});
      }}>
        {admin && !editing && <label>Agency<select name="agency_id" required value={agency} onChange={e=>setAgency(e.target.value)}><option value="">Select agency</option>
          {agencies.data?.filter(a=>a.approved).map(a=><option key={a.id} value={a.id}>{a.name} · {a.city}</option>)}</select></label>}
        <VehicleFields car={editing} agency={editing?.agency_id??agency} admin={admin} today={today()}/>
        <button>Save vehicle</button><button type="button" className={styles.link} onClick={()=>edit(undefined)}>Discard</button>
      </form>}
      <div className={styles.grid}>
        <label>Search<input type="search" placeholder="City, agency or car" value={search} onChange={e=>setSearch(e.target.value)}/></label>
        <label>Pickup<input type="date" min={today()} value={dates.start} onChange={e=>setDates({...dates,start:e.target.value})}/></label>
        <label>Return<input type="date" min={dates.start||today()} value={dates.end} onChange={e=>setDates({...dates,end:e.target.value})}/></label>
        <button className={styles.link} onClick={()=>{setDates({start:"",end:""});setSearch("");filter({category:"",fuel:"",gearbox:"",maximum:"",seats:""});}}>Clear filters</button>
      </div>
      <details><summary>More filters</summary><div className={styles.grid}>
        {(["category","fuel","gearbox"] as const).map(key=><label key={key}>{key}
          <select value={filters[key]} onChange={e=>filter({...filters,[key]:e.target.value})}>
            <option value="">All</option>{[...new Set(cars.data?.map(c=>c[key]))].filter(Boolean).map(v=><option key={v}>{v}</option>)}
          </select></label>)}
        <label>Maximum MAD/day<input type="number" min="1" value={filters.maximum} onChange={e=>filter({...filters,maximum:e.target.value})}/></label>
        <label>Minimum seats<input type="number" min="1" value={filters.seats} onChange={e=>filter({...filters,seats:e.target.value})}/></label>
      </div></details>
      <p>{valid?days+" rental days · Morocco time":"Choose pickup and return dates to check availability and reserve (1–365 days)."}</p>
      <div className={styles.grid+" "+styles.catalog}>{visible?.map(c=><article key={c.id}>
        <Gallery car={c} staff={staff} submit={submit}/>
        <small>{c.city} · {c.agency}</small>
        <h3>{c.brand} {c.model} · {c.model_year}</h3>
        <strong>{formatMAD(c.daily_rate_mad)} / day</strong>
        <details open={staff}><summary>Vehicle details</summary>
        <p>{c.fuel} · {c.gearbox} · {formatKm(c.mileage_km)}</p>
        {c.category && <p>{c.category} · {c.seats} seats · {c.doors} doors</p>}
        </details>
        {staff && <><p>{c.registration} · <strong>{c.status}</strong></p>
          <div className={styles.row}>
            <button onClick={()=>go("Intelligence",c.id)}>AI Analysis</button>
            <button className={styles.link} onClick={()=>go("Expenses",c.id)}>Expenses</button>
          </div>
          {["Available","Maintenance"].includes(c.status) &&
            <button className={styles.link} onClick={()=>submit("manage/vehicles/"+c.id+"/maintenance?start="+(c.status==="Available"),{},
              c.status==="Available"?"Vehicle moved to maintenance.":"Vehicle returned to service.")}>
              {c.status==="Available"?"Start maintenance":"End maintenance"}</button>}
          <div className={styles.row}><button className={styles.link} onClick={()=>{edit(c);window.scrollTo(0,0);}}>Edit</button>
          {["Available","Archived"].includes(c.status) && <button className={styles.link} onClick={()=>submit("manage/vehicles/"+c.id+"/toggle")}>{c.active?"Archive":"Restore"}</button>}</div></>}
        {valid && c.active && <form onSubmit={e=>{const fields=form(e);
          if(confirm((staff?"Confirm reservation for ":"Request reservation for ")+formatMAD(days*c.daily_rate_mad)+"?"))
            void submit("reservations",{...fields,...dates,vehicle:c.id,rate:c.daily_rate_mad},staff?"Reservation confirmed.":"Request sent. Check Reservations for agency approval.");}}>
          {staff && <label>Customer email<input required name="email" type="email"/></label>}
          <button>{staff?"Reserve":"Request booking"} · {formatMAD(days*c.daily_rate_mad)}</button>
        </form>}
      </article>)}</div>
      {visible?.length===0 && <p>No matching vehicles.</p>}
    </section>}
    {tab==="Calendar" && <Calendar bookings={bookings.data??[]} day={day} pick={setDay} today={today()}/>}
    {["Calendar","Reservations","History","Reviews"].includes(tab) && <section>
      <h2>{day||({History:"Locations précédentes",Reviews:"Locations terminées",Reservations:"Mes demandes",Calendar:"Toutes les réservations"} as Record<string,string>)[tab]}</h2>
      {list?.map(b=><article key={b.id}>
        <div className={styles.row}><strong>{b.car} · {b.registration}</strong><small>{b.status}</small>{b.quoted_mad?.toFixed(2)} MAD</div>
        <p>{b.start} → {b.finish} · {b.agency} · {b.full_name}</p>
        {b.stars && <p>{b.stars} / 5 · {b.comment}</p>}
        {tab==="Reviews" && !b.stars && <form onSubmit={e=>void submit("reservations/"+b.id+"/review",form(e),"Review submitted.")}>
          <label>Note<select name="stars" required defaultValue=""><option value="">Choisir une note</option>
            {[5,4,3,2,1].map(n=><option key={n} value={n}>{n} / 5</option>)}</select></label>
          <label>Commentaire<input name="comment" maxLength={500}/></label><button>Publier mon avis</button>
        </form>}
        <RentalActions b={b} staff={staff} admin={admin} today={today()} submit={submit}/>
      </article>)}
      {list?.length===0 && <p>Aucune réservation.</p>}
    </section>}
    </fieldset>
    </Shell>
  </main>;
}
