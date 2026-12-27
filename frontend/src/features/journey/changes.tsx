"use client";
import {useState} from "react";
import {useQueryClient} from "@tanstack/react-query";
import {api} from "@/lib/session";
import type {Booking} from "@/app/page-types";
import {formatMAD} from "@/design-system/format";
import {DatePicker} from "./calendar";
import {daysBetween,localDay} from "./dates";
import {useLanguage} from "./language";
import s from "./journey.module.css";

export function Changes({b,staff}:{b:Booking;staff:boolean}){
  const {t}=useLanguage();
  const cache=useQueryClient();
  const [mode,choose]=useState<"edit"|"extend"|null>(null);
  const [range,set]=useState({start:b.start,end:b.finish});
  const [busy,wait]=useState(false);
  const [message,tell]=useState("");
  const pending=b.status==="PENDING";
  const active=b.status==="ACTIVE";
  const editable=!staff&&!b.extended&&!b.extension_of&&!b.signed&&b.payment_status!=="PAID"&&b.start>localDay()&&!active;
  const canExtend=!staff&&!pending&&!b.extended&&b.finish>localDay();
  if(!["PENDING","CONFIRMED","ACTIVE"].includes(b.status))return null;
  async function action(path:string,data:object={}){
    if(busy)return;
    wait(true);tell("");
    try{
      await api("reservations/"+b.id+"/"+path,data);
      choose(null);
      await cache.invalidateQueries();
      tell(t("Dossier mis à jour.","Booking updated.","تم تحديث الحجز."));
    }catch{
      tell(t("Modification impossible. Vérifiez les dates, le tarif et le statut.","Unable to update. Check dates, price and status.","تعذر التعديل. تحقق من التواريخ والسعر والحالة."));
      void cache.invalidateQueries({queryKey:["availability"]});
    }finally{wait(false)}
  }
  return <div className={s.change}>
    {b.extension_of&&<b>{t("Prolongation séparée","Separate extension","تمديد منفصل")}</b>}
    {b.proposed_start?<><p>{t("Changement en attente de validation","Pending date change","طلب تعديل قيد المراجعة")} · {b.proposed_start} → {b.proposed_end} · {formatMAD(b.proposed_total!)}</p>
      {staff&&<button disabled={busy} onClick={()=>void action("date-decision?accept=true")}>Accepter les dates</button>}
      <button disabled={busy} onClick={()=>void action("date-decision?accept=false")}>{staff?"Refuser les dates":t("Retirer la demande de modification","Withdraw change request","سحب طلب التعديل")}</button>
    </>:<>
      {editable&&<button disabled={busy} onClick={()=>{choose("edit");set({start:b.start,end:b.finish});tell("")}}>{t("Modifier les dates","Change dates","تعديل التواريخ")}</button>}
      {canExtend&&<button disabled={busy} onClick={()=>{choose("extend");set({start:b.finish,end:""});tell("")}}>{t("Prolonger","Extend rental","تمديد الإيجار")}</button>}
      {mode&&<div className={s.panel}>
        <p>{mode==="extend"?t("Nouvelle demande à partir du retour prévu. Contrat et paiement séparés après validation.","A separate booking from the original return date, with its own contract and payment after approval.","طلب منفصل يبدأ من تاريخ الإرجاع مع عقد ودفع مستقلين بعد الموافقة."):
          pending?t("La demande en attente sera mise à jour.","Your pending request will be updated.","سيتم تحديث الطلب المعلق."):
          t("Les dates initiales restent réservées jusqu’à l’accord de l’agence.","Your original dates stay booked until agency approval.","تبقى التواريخ الأصلية محجوزة حتى موافقة الوكالة.")}</p>
        <DatePicker key={mode} id={b.vehicle_id} fixed={mode==="extend"} except={mode==="edit"?b.id:undefined} range={range} set={set}>
          {valid=><>{valid&&<p>{formatMAD(b.daily_rate_mad)} × {daysBetween(range.start,range.end)} = <strong>{formatMAD(b.daily_rate_mad*daysBetween(range.start,range.end))}</strong></p>}
            <button disabled={busy||!valid||(range.start===b.start&&range.end===b.finish)} onClick={()=>void action("dates?extend="+(mode==="extend"),{...range,rate:b.daily_rate_mad})}>{t("Confirmer","Confirm","تأكيد")}</button>
            <button disabled={busy} onClick={()=>choose(null)}>{t("Fermer","Close","إغلاق")}</button></>}
        </DatePicker>
      </div>}
    </>}
    {message&&<p role="status">{message}</p>}
  </div>
}
