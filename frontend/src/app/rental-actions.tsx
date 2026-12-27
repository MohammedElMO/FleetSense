"use client";

import {useLanguage} from "@/features/journey/language";
import { DamageReview } from "./damage-review";
import { useState } from "react";
import type { Booking } from "./page-types";
import { sessionFetch } from "@/lib/session";
import { formatMAD } from "@/design-system/format";
import styles from "./rentals.module.css";

type Submit=(path:string,data:unknown,message?:string)=>Promise<void>;
const money=(n:number)=>Number.isInteger(n)?formatMAD(n):n.toFixed(2)+" MAD";

function PrivateFile({path,name}:{path:string;name:string}) {
  const {t}=useLanguage();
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
    {name.endsWith(".pdf")?t("Télécharger le contrat PDF","Download PDF contract","تحميل العقد"):t("Télécharger ","Download ","تحميل ")+name}</button>
    {failed&&<span role="alert">Unable to download. Refresh and check your access.</span>}</>;
}

export function RentalActions({b,staff,admin,today,submit}:{
  b:Booking;staff:boolean;admin:boolean;today:string;submit:Submit;
}){
  const {t}=useLanguage();
  const [deduction,setDeduction]=useState("0");
  const path="reservations/"+b.id;
  const pending=b.status==="PENDING", confirmed=b.status==="CONFIRMED", active=b.status==="ACTIVE";
  const paid=b.payment_status==="PAID";
  const real=paid&&b.method!=="DEMO";
  const due=b.deposit_due;
  const remaining=Math.max(0,due-Number(deduction));
  const canCancel=(pending||confirmed)&&(staff||pending||b.start>today&&!real);
  return <div className={styles.actions}>
    {pending&&<p>{t("En attente de validation par l’agence. Les dates sont bloquées pour cette demande.","Waiting for approval. These dates are held for you.","الطلب قيد المراجعة. التواريخ محجوزة لك.")}</p>}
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
      <span>{t("Caution · ","Deposit · ","الضمان · ")}{money(due)} {b.deposit_status==="HELD"?"held":""}</span>
    </div>}
    {b.payment_status&&<p>{t("Paiement · ","Payment · ","الدفع · ")}{b.method==="DEMO"?"Simulation":b.method==="TRANSFER"?"Bank transfer":"Cash"} · {b.payment_status==="PAID"?t("Payé","Paid","مدفوع"):b.payment_status==="REFUNDED"?t("Remboursé","Refunded","مسترد"):b.payment_status}
      {b.method==="DEMO"&&t(" · Aucun débit réel"," · No real charge"," · دون خصم فعلي")}</p>}
    {confirmed&&!paid&&!b.proposed_start&&b.finish>today&&<>
      {staff?<div className={styles.row}><b>Record payment received</b>
        {["CASH","TRANSFER"].map(method=><button key={method} onClick={()=>{
          if(confirm("Confirm you already received "+money(b.quoted_mad)+" outside FleetSense?"))
            void submit(path+"/pay",{method},"Payment recorded.");
        }}>{method==="CASH"?"Cash":"Bank transfer"}</button>)}</div>:
        <div className={styles.row}><button onClick={()=>submit(path+"/pay",{method:"DEMO"},t("Demo payment complete. Aucun débit réel.","Demo payment completed. No real charge.","تم الدفع التجريبي دون خصم فعلي."))}>
          {t("Payer","Pay","دفع")} {money(b.quoted_mad)}{t(" · Démo"," · Demo"," · تجريبي")}</button><span>{t("Aucune carte requise. Aucun débit réel.","No card required. No real charge.","لا حاجة لبطاقة ولا خصم فعلي.")}</span></div>}
    </>}
    {confirmed&&!admin&&b.finish>today&&<details>
      <summary>{t("Documents privés · ","Private documents · ","وثائق خاصة · ")}{Number(b.cin)+Number(b.licence)}/2</summary>
      <p>{t("Utilisez des documents fictifs. Seuls le client et son agence peuvent les consulter. Suppression à la remise des clés, à l’annulation, à l’expiration ou après 30 jours.","Use fictional documents only. Access is limited to the customer and agency. Deleted at pickup, cancellation, expiry or after 30 days.","استخدم وثائق وهمية فقط. يطلع عليها العميل والوكالة فقط وتحذف عند التسليم أو الإلغاء أو انتهاء الصلاحية أو بعد 30 يوماً.")}</p>
      {(["CIN","LICENCE"] as const).map(kind=>{
        const url=path+"/documents/"+kind;
        const present=kind==="CIN"?b.cin:b.licence;
        return <div className={styles.row} key={kind}>
          <b>{kind==="CIN"?"CIN":t("Permis de conduire","Driving licence","رخصة القيادة")}</b>
          {!staff&&<label className={styles.upload}>{present?t("Remplacer","Replace","تغيير"):t("Importer","Upload","رفع")}
            <input className="sr-only" type="file" accept="image/jpeg,image/png" onChange={e=>{
              const file=e.target.files?.[0];e.target.value="";
              if(file) void submit(url,file,"Private document uploaded.");
            }}/></label>}
          {present?<><PrivateFile path={url} name={kind+".jpg"}/>
            {!staff&&<button className={styles.link} onClick={()=>submit(url+"/remove",{},"Document removed.")}>{t("Remove","Remove","حذف")}</button>}</>:<span>{t("Not uploaded","Not uploaded","لم يتم الرفع")}</span>}
        </div>;
      })}
      {!staff&&<p>{t("Optional · JPEG or PNG · up to 5 MB each","Optional · JPEG or PNG · up to 5 MB each","اختياري · JPEG أو PNG · حتى 5 ميغابايت لكل ملف")}</p>}
    </details>}
    {staff&&(active||confirmed&&paid&&b.start<=today&&b.finish>today)&&<details>
      <summary>{active?"Return inspection":"Pickup inspection"}</summary>
      <DamageReview key={path+active} previous={active?b.pickup_notes:null} returning={active}/>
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
    {canCancel&&!b.extended&&<button className={styles.link} onClick={()=>{
      if(confirm(real?"Confirm the payment was refunded outside FleetSense and cancel?":t("Annuler cette réservation ?","Cancel this reservation?","إلغاء هذا الحجز؟")))
        void submit(path+"/CANCELLED?refundRecorded="+real,{},t("Réservation annulée.","Reservation cancelled.","تم إلغاء الحجز."));
    }}>{real?"Record refund and cancel":t("Annuler la réservation","Cancel booking","إلغاء الحجز")}</button>}
  </div>;
}
