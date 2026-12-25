"use client";

import { useState } from "react";
import type { Booking } from "./page-types";
import { sessionFetch } from "@/lib/session";
import { formatMAD } from "@/design-system/format";
import styles from "./rentals.module.css";

type Submit=(path:string,data:unknown,message?:string)=>Promise<void>;
const money=(n:number)=>Number.isInteger(n)?formatMAD(n):n.toFixed(2)+" MAD";

function PrivateFile({path,name}:{path:string;name:string}) {
  const [failed,setFailed]=useState(false);
  async function download(){
    setFailed(false);
    try {
      const response=await sessionFetch(new Request(new URL("/api/"+path,location.origin),{cache:"no-store"}));
      if(!response.ok) throw new Error();
      const url=URL.createObjectURL(await response.blob());
      const a=document.createElement("a");
      a.href=url;a.download=name;a.click();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
    } catch {setFailed(true);}
  }
  return <><button className={styles.link} type="button" onClick={download}>
    {name.endsWith(".pdf")?"Télécharger le contrat PDF":"Télécharger "+name}</button>
    {failed&&<span role="alert">Unable to download. Refresh and check your access.</span>}</>;
}

export function RentalActions({b,staff,admin,today,submit}:{
  b:Booking;staff:boolean;admin:boolean;today:string;submit:Submit;
}){
  const [deduction,setDeduction]=useState("0");
  const path="reservations/"+b.id;
  const pending=b.status==="PENDING", confirmed=b.status==="CONFIRMED", active=b.status==="ACTIVE";
  const paid=b.payment_status==="PAID";
  const real=paid&&b.method!=="DEMO";
  const due=b.deposit_due;
  const remaining=Math.max(0,due-Number(deduction));
  const canCancel=(pending||confirmed)&&(staff||pending||b.start>today&&!real);
  return <div className={styles.actions}>
    {pending&&<p>En attente de validation par l’agence. Les dates sont bloquées pour cette demande.</p>}
    {pending&&staff&&<form className={styles.row} onSubmit={e=>{
      e.preventDefault();
      void submit(path+"/approve",{deposit:new FormData(e.currentTarget).get("deposit")},"Approved. The agreement is ready.");
    }}>
      {b.finish>today&&<><label>Caution remboursable (MAD)<input type="number" name="deposit" required min="0" step="0.01" defaultValue="0"/></label>
        <button>Accepter la demande</button></>}
      <button type="button" className={styles.link} onClick={()=>confirm("Reject this request and free the dates?")&&submit(path+"/reject",{},"Request rejected.")}>Refuser la demande</button>
    </form>}
    {(confirmed||active||b.status==="COMPLETED")&&<div className={styles.row}>
      <PrivateFile path={path+"/contract"} name={"FleetSense-"+b.id+".pdf"}/>
      <span>Caution · {money(due)} {b.deposit_status==="HELD"?"held":""}</span>
    </div>}
    {b.payment_status&&<p>Paiement · {b.method==="DEMO"?"Simulation":b.method==="TRANSFER"?"Bank transfer":"Cash"} · {b.payment_status}
      {b.method==="DEMO"&&" · Aucun débit réel"}</p>}
    {confirmed&&!paid&&b.finish>today&&<>
      {staff?<div className={styles.row}><b>Record payment received</b>
        {["CASH","TRANSFER"].map(method=><button key={method} onClick={()=>{
          if(confirm("Confirm you already received "+money(b.quoted_mad)+" outside FleetSense?"))
            void submit(path+"/pay",{method},"Payment recorded.");
        }}>{method==="CASH"?"Cash":"Bank transfer"}</button>)}</div>:
        <div className={styles.row}><button onClick={()=>submit(path+"/pay",{method:"DEMO"},"Demo payment complete. Aucun débit réel.")}>
          Payer {money(b.quoted_mad)} · Démo</button><span>Aucune carte requise. Aucun débit réel.</span></div>}
    </>}
    {confirmed&&!admin&&b.finish>today&&<details>
      <summary>Documents privés · {Number(b.cin)+Number(b.licence)}/2</summary>
      <p>Utilisez des documents fictifs. Seuls le client et son agence peuvent les consulter. Suppression à la remise des clés, à l’annulation, à l’expiration ou après 30 jours.</p>
      {(["CIN","LICENCE"] as const).map(kind=>{
        const url=path+"/documents/"+kind;
        const present=kind==="CIN"?b.cin:b.licence;
        return <div className={styles.row} key={kind}>
          <b>{kind==="CIN"?"CIN":"Permis de conduire"}</b>
          {!staff&&<label className={styles.upload}>{present?"Remplacer":"Importer"}
            <input className="sr-only" type="file" accept="image/jpeg,image/png" onChange={e=>{
              const file=e.target.files?.[0];e.target.value="";
              if(file) void submit(url,file,"Private document uploaded.");
            }}/></label>}
          {present?<><PrivateFile path={url} name={kind+".jpg"}/>
            {!staff&&<button className={styles.link} onClick={()=>submit(url+"/remove",{},"Document removed.")}>Remove</button>}</>:<span>Not uploaded</span>}
        </div>;
      })}
      {!staff&&<p>Optional · JPEG or PNG · up to 5 MB each</p>}
    </details>}
    {staff&&(active||confirmed&&paid&&b.start<=today&&b.finish>today)&&<details>
      <summary>{active?"Return inspection":"Pickup inspection"}</summary>
      <form className={styles.grid} onSubmit={e=>{
        e.preventDefault();
        const fields=Object.fromEntries(new FormData(e.currentTarget));
        if(active&&due>0&&!confirm("Confirm the deposit refund of "+money(remaining)+" was handled outside FleetSense?"))return;
        void submit(path+(active?"/COMPLETED":"/ACTIVE"),{...fields,depositReceived:fields.depositReceived==="on"},
          active?"Return recorded.":"Pickup recorded. Uploaded identity documents removed.");
      }}>
        <label>Odometer (km)<input required name="mileage" type="number" min={Math.max(b.mileage_km,b.pickup_km??0)}
          defaultValue={Math.max(b.mileage_km,b.pickup_km??0)}/></label>
        <label>Fuel (%)<input required type="number" name="fuel" min="0" max="100"/></label>
        <label>Vehicle condition<input required name="condition" maxLength={700} placeholder="Describe any damage"/></label>
        {!active&&due>0&&<label><input name="depositReceived" type="checkbox" required/>Deposit of {money(due)} received</label>}
        {active&&due>0&&<>
          <label>Deduction (MAD)<input type="number" required min="0" max={due} step="0.01" name="deduction" value={deduction} onChange={e=>setDeduction(e.target.value)}/></label>
          <label>Reason<input name="reason" maxLength={400} required={Number(deduction)>0}/></label>
          <strong>Refund to record · {money(remaining)}</strong>
        </>}
        <button>{active?"Record return":"Check out"}</button>
      </form>
    </details>}
    {b.pickup_km!=null&&<p>Pickup · {b.pickup_km} km · {b.pickup_fuel}% fuel · {b.pickup_notes}</p>}
    {b.return_km!=null&&<p>Return · {b.return_km} km · {b.return_fuel}% fuel · {b.return_notes}</p>}
    {b.deduction!=null&&<p>Deposit deducted · {money(b.deduction)} {b.reason} · Refunded {money(due-b.deduction)}</p>}
    {canCancel&&<button className={styles.link} onClick={()=>{
      if(confirm(real?"Confirm the payment was refunded outside FleetSense and cancel?":"Annuler cette réservation ?"))
        void submit(path+"/CANCELLED?refundRecorded="+real,{},"Réservation annulée.");
    }}>{real?"Record refund and cancel":"Annuler la réservation"}</button>}
  </div>;
}
