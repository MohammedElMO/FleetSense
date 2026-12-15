"use client";

import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type User } from "@/lib/session";
import { formatMAD, formatKm } from "@/design-system/format";
import styles from "./rentals.module.css";
import Image from "next/image";
import { VehicleFields, type Details } from "./vehicle-fields";

type Agency = { id:string; name:string; city:string; approved:boolean; email:string };
type Car = Details & {
  photos:string; status:string;
  id:string; agency_id:string; agency:string; city:string; brand:string; model:string;
  registration:string; model_year:number; mileage_km:number; daily_rate_mad:number;
  fuel:string; gearbox:string; active:boolean;
};
type Booking = {
  id:string; car:string; full_name:string; registration:string; agency:string;
  start:string; finish:string; quoted_mad:number; status:string;
};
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
  const [agency,setAgency]=useState("");
  const cache = useQueryClient();
  const [mode,setMode] = useState("Sign in");
  const [notice,setNotice] = useState("");
  const [busy,setBusy] = useState(false);
  const [editing,edit] = useState<Car|null|undefined>();
  const [dates,setDates] = useState({start:"",end:""});
  const [search,setSearch] = useState("");
  const me = useQuery({queryKey:["me"],queryFn:()=>api<User>("me"),retry:false,refetchInterval:600000});
  const user=me.data;
  const admin=user?.role==="ADMIN";
  const staff=!!user && user.role!=="CUSTOMER";
  const days=(Date.parse(dates.end)-Date.parse(dates.start))/86400000;
  const valid=days>0 && days<=365 && dates.start>=today();
  const range=valid ? "?"+new URLSearchParams(dates) : "";
  const cars=useQuery({queryKey:["vehicles",range],queryFn:()=>api<Car[]>("vehicles"+range),enabled:!!user});
  const bookings=useQuery({queryKey:["reservations"],queryFn:()=>api<Booking[]>("reservations"),enabled:!!user});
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
        location.replace("/");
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
  if(!user || me.isError) return <main className={styles.root}>
    <section className={styles.login}>
      <small>FleetSense / Morocco</small>
      <h1>{mode}</h1>
      {banner}
      <form key={mode} onSubmit={e=>{
        const fields=form(e);
        if(mode==="Verify email") void submit("auth/verify",fields,"Email verified. Sign in to continue.");
        else if(mode==="Sign in") void submit("auth/login",fields);
        else void submit("auth/register",{...fields,role:mode==="Register agency"?"AGENCY":"CUSTOMER"},
          mode==="Register agency"?"Registration received. An administrator must approve your agency.":"Check your inbox for a verification code.");
      }}>
        {mode==="Verify email" ? <label>Email verification code<input required name="code" /></label> : <>
          {mode.startsWith("Register") && <label>{mode==="Register agency"?"Agency name":"Full name"}<input required name="name"/></label>}
          {mode==="Register agency" && <label>City<input required name="city"/></label>}
          <label>Email<input required name="email" type="email" autoComplete="email"/></label>
          <label>Password<input required name="password" type="password" minLength={10} maxLength={72}
            autoComplete={mode==="Sign in"?"current-password":"new-password"} placeholder="At least 10 characters"/></label>
        </>}
        <button disabled={busy}>{mode}</button>
      </form>
      <div className={styles.row}>{["Sign in","Register customer","Register agency","Verify email"].filter(m=>m!==mode).map(m=>
        <button className={styles.link} key={m} onClick={()=>{setMode(m);setNotice("");}}>{m}</button>)}</div>
    </section>
  </main>;

  const visible=cars.data?.filter(c=>[c.city,c.brand,c.model,c.agency,c.registration].join(" ").toLowerCase().includes(search.toLowerCase()));
  return <main className={styles.root}>
    <header><strong>FleetSense</strong><span>{user.name} · {user.role}</span>
      {staff && <a href="/lab">AI Intelligence ↗</a>}
      <button disabled={busy} onClick={()=>submit("auth/logout")}>Sign out</button>
    </header>
    <h1>{staff?"Rental workspace":"Find a car"}</h1>
    {banner}
    <fieldset disabled={busy}>
    {admin && <section><h2>Agency approvals</h2>
      {agencies.data?.map(a=><div className={styles.row} key={a.id}><strong>{a.name}</strong>{a.city} · {a.email}
        {a.approved?<small>Approved</small>:<button onClick={()=>submit("admin/agencies/"+a.id+"/approve")}>Approve</button>}</div>)}
      {!agencies.data?.length && <p>No agencies yet.</p>}
    </section>}
    <section><div className={styles.row}><h2>{staff?"Vehicles":"Available cars"}</h2>
      {staff && <button onClick={()=>{setAgency("");edit(null);}}>Add vehicle</button>}</div>
      {staff && editing!==undefined && <form key={editing?.id??"new"} className={styles.grid} onSubmit={e=>{
        const fields=form(e);
        void submit("manage/vehicles"+(editing?"/"+editing.id:""),{...fields,agency_id:editing?.agency_id??fields.agency_id,
          purchase_mad:fields.purchase_mad||null,purchase_date:fields.purchase_date||null});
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
        <button className={styles.link} onClick={()=>setDates({start:"",end:""})}>Clear dates</button>
      </div>
      <p>{valid?days+" rental days · Morocco time":"Choose pickup and return dates to check availability and reserve (1–365 days)."}</p>
      <div className={styles.grid}>{visible?.map(c=><article key={c.id}>
        <Gallery car={c} staff={staff} submit={submit}/>
        <small>{c.city} · {c.agency}</small>
        <h3>{c.brand} {c.model} · {c.model_year}</h3>
        <p>{c.fuel} · {c.gearbox} · {formatKm(c.mileage_km)}</p>
        <strong>{formatMAD(c.daily_rate_mad)} / day</strong>
        {c.category && <p>{c.category} · {c.seats} seats · {c.doors} doors</p>}
        {staff && <><p>{c.registration} · <strong>{c.status}</strong></p>
          {["Available","Maintenance"].includes(c.status) &&
            <button className={styles.link} onClick={()=>submit("manage/vehicles/"+c.id+"/maintenance?start="+(c.status==="Available"),{},
              c.status==="Available"?"Vehicle moved to maintenance.":"Vehicle returned to service.")}>
              {c.status==="Available"?"Start maintenance":"End maintenance"}</button>}
          <div className={styles.row}><button className={styles.link} onClick={()=>{edit(c);window.scrollTo(0,0);}}>Edit</button>
          {["Available","Archived"].includes(c.status) && <button className={styles.link} onClick={()=>submit("manage/vehicles/"+c.id+"/toggle")}>{c.active?"Archive":"Restore"}</button>}</div></>}
        {valid && c.active && <form onSubmit={e=>{const fields=form(e);
          if(confirm("Confirm reservation for "+formatMAD(days*c.daily_rate_mad)+"?"))
            void submit("reservations",{...fields,...dates,vehicle:c.id,rate:c.daily_rate_mad},"Reservation confirmed.");}}>
          {staff && <label>Customer email<input required name="email" type="email"/></label>}
          <button>Reserve · {formatMAD(days*c.daily_rate_mad)}</button>
        </form>}
      </article>)}</div>
      {visible?.length===0 && <p>No matching vehicles.</p>}
    </section>
    <section><h2>{staff?"Reservations":"My reservations"}</h2>
      {bookings.data?.map(b=><article key={b.id}>
        <div className={styles.row}><strong>{b.car} · {b.registration}</strong><small>{b.status}</small>{formatMAD(b.quoted_mad)}</div>
        <p>{b.start} → {b.finish} · {b.agency} · {b.full_name}</p>
        <div className={styles.row}>
          {b.status==="CONFIRMED" && (staff?b.finish>today():b.start>today()) &&
            <button className={styles.link} onClick={()=>confirm("Cancel this reservation?") && submit("reservations/"+b.id+"/CANCELLED")}>Cancel reservation</button>}
          {staff && b.status==="CONFIRMED" && b.start<=today() && b.finish>today() &&
            <button onClick={()=>submit("reservations/"+b.id+"/ACTIVE")}>Check out</button>}
          {staff && b.status==="ACTIVE" && <button onClick={()=>submit("reservations/"+b.id+"/COMPLETED")}>Mark returned</button>}
        </div>
      </article>)}
      {bookings.data?.length===0 && <p>No reservations yet.</p>}
    </section>
    </fieldset>
  </main>;
}
