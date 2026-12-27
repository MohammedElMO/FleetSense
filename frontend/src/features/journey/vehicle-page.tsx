"use client";
import {useState} from "react";
import Link from "next/link";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import {api,type User} from "@/lib/session";
import {FleetLogo} from "@/design-system/components/fleet-logo";
import {VehicleVisual} from "@/design-system/components/vehicle-visual";
import {formatMAD,formatKm} from "@/design-system/format";
import type {Car} from "@/app/page-types";
import {DatePicker} from "./calendar";
import {Languages,spec,useLanguage} from "./language";
import {daysBetween,localDay} from "./dates";
import {Location} from "./location";
import {Favorite} from "./favorite";
import s from "./journey.module.css";

type Detail=Omit<Car,"registration">&{latitude:number|null;longitude:number|null;rating?:number;simulation_rate?:string;rate_city?:string;rate_year?:number};
function initial(){
  const params=new URLSearchParams(typeof window==="undefined"?"":location.search);
  const safe=(name:string)=>{
    const v=params.get(name)??"";
    return /^20\d\d-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&v>=localDay()?v:"";
  };
  return {start:safe("depart"),end:safe("retour")};
}
export function VehiclePage({id}:{id:string}){
  const {t}=useLanguage();
  const cache=useQueryClient();
  const [range,set]=useState(initial);
  const [step,move]=useState(0);
  const [image,choose]=useState(0);
  const [busy,wait]=useState(false);
  const [error,fail]=useState(false);
  const [accepted,agree]=useState(false);
  const me=useQuery({queryKey:["me"],queryFn:()=>api<User>("me"),retry:false});
  const checkingSession=me.isPending;
  const detail=useQuery({queryKey:["car",id],queryFn:()=>api<{items:Detail[]}>("public/catalog?id="+encodeURIComponent(id)),
    refetchOnWindowFocus:false,staleTime:60000});
  const car=detail.data?.items[0];
  const {start,end}=range;
  const dates=new URLSearchParams({depart:start,retour:end,ville:car?.city??"Casablanca"});
  const login="/?"+dates+"&signin="+encodeURIComponent(id);
  const back="/?"+dates+"#flotte";
  const header=<div className={s.top}><Link href="/"><FleetLogo/></Link><Languages/><Link href={back}>{t("Catalogue","Catalog","السيارات")}</Link></div>;
  if(!car)return <main className={s.page}>{header}<p>{detail.isPending?t("Chargement…","Loading…","جار التحميل…"):
    t("Voiture indisponible","Vehicle unavailable","السيارة غير متاحة")}</p></main>;
  const photos=car.photos?.split(",").filter(Boolean).map(v=>"/api/public/photos/"+v.split(":")[1])??[];
  const days=daysBetween(start,end);
  const title=car.brand+" "+car.model.replaceAll("_"," ");
  const labels=[t("Dates","Dates","التواريخ"),t("Vérification","Review","المراجعة"),t("Envoi","Submit","الإرسال")];
  async function reserve(){
    if(!car||busy||!accepted)return;
    wait(true);
    try{
      await api("reservations",{vehicle:car.id,start,end,rate:car.daily_rate_mad});
      move(3);
      void cache.invalidateQueries({queryKey:["reservations"]});
    }catch{
      fail(true);move(0);agree(false);
      void detail.refetch();void cache.invalidateQueries({queryKey:["availability",id]});
    }finally{wait(false)}
  }
  return <main className={s.page}>{header}
    <div className={s.columns}>
      <div>
        <div className={s.bar}><h1>{title}</h1>{me.data?.role==="CUSTOMER"&&<Favorite id={id}/>}</div>
        <p>{car.model_year} · {car.city} · {car.agency} {car.rating?" · ★ "+car.rating+"/5":""}</p>
        <div className={s.hero}><VehicleVisual car={car} upload={photos[image]}/></div>
        {photos.length>1&&<div className={s.thumbs}>{photos.map((src,i)=><button type="button" key={src} aria-label={"Photo "+(i+1)} aria-pressed={i===image} onClick={()=>choose(i)}>
          <VehicleVisual compact car={car} upload={src}/></button>)}</div>}
        <div className={s.specs}>{[spec(car.gearbox,t),spec(car.fuel,t),formatKm(car.mileage_km),
          car.seats?car.seats+t(" places"," seats"," مقاعد"):"",car.doors?car.doors+t(" portes"," doors"," أبواب"):"",car.category?spec(car.category,t):""].filter(Boolean).map(v=><span key={v}>{v}</span>)}</div>
        {car.simulation_rate&&<p>{t("Simulation · places et portes supposées","Simulation · seats and doors assumed","محاكاة · المقاعد والأبواب تقديرية")} · {car.simulation_rate==="median"?t("Médiane","Median","الوسيط"):car.simulation_rate==="manual"?t("Agence","Agency","الوكالة"):t("Estimation IA","AI estimate","تقدير آلي")+" "+car.rate_year} {car.rate_city}</p>}
        <Location place={car}/>
      </div>
      <section className={s.panel}>
        {step===3?<><h2>{t("Demande envoyée","Request sent","تم إرسال الطلب")}</h2>
          <p>{t("Attendez la confirmation de l’agence avant le départ.","Wait for agency approval before pickup.","انتظر موافقة الوكالة قبل الاستلام.")}</p>
          <Link className={s.primary} href="/?trips=1" onNavigate={e=>{e.preventDefault();location.assign("/?trips=1")}}>{t("Mes réservations","My reservations","حجوزاتي")}</Link></>:<>
          <h2>{formatMAD(car.daily_rate_mad)} <small>{t("par jour","per day","لليوم")}</small></h2>
          <ol className={s.steps}>{labels.map((label,i)=><li key={label} aria-current={step===i?"step":undefined}>{i+1} · {label}</li>)}</ol>
          {error&&<p role="alert">{t("Envoi impossible. Vérifiez votre connexion, les dates et le tarif avant de réessayer.","Request failed. Check your login, dates and rate before retrying.","تعذر الإرسال. تحقق من تسجيل الدخول والتواريخ والسعر.")}</p>}
          {step===0?<DatePicker id={id} range={range} set={r=>{set(r);fail(false);agree(false)}}>
            {valid=><>{valid&&<h3>{days} {t("jour(s)","day(s)","يوم")} · {formatMAD(days*car.daily_rate_mad)}</h3>}
              <button className={s.primary} disabled={!valid||checkingSession||!!me.data&&me.data.role!=="CUSTOMER"} onClick={()=>{if(!me.data)location.assign(login);else move(1)}}>
                {me.data&&me.data.role!=="CUSTOMER"?t("Compte client requis","Customer account required","حساب عميل مطلوب"):me.data?t("Continuer","Continue","متابعة"):t("Se connecter pour réserver","Sign in to reserve","سجل الدخول للحجز")}</button></>}
          </DatePicker>:<>
            <h3>{title} · {car.city}</h3><p dir="ltr">{start} → {end}</p>
            <p>{me.data?.name} · {me.data?.email}</p>
            <h3>{days} × {formatMAD(car.daily_rate_mad)} = {formatMAD(days*car.daily_rate_mad)}</h3>
            <p>{t("Retour exclu. Caution et lieu de retrait à confirmer avec l’agence. Aucun paiement à cette étape.","Return day excluded. Confirm deposit and pickup with the agency. No payment at this step.","يوم الإرجاع غير محسوب. أكد الضمان ومكان الاستلام مع الوكالة. لا دفع في هذه المرحلة.")}</p>
            {step===1?<button className={s.primary} onClick={()=>move(2)}>{t("Vérifier ma demande","Review request","مراجعة الطلب")}</button>:<>
              <label><input type="checkbox" checked={accepted} onChange={e=>agree(e.target.checked)}/> {t("Je confirme les dates et le tarif. La demande reste soumise à validation.","I confirm the dates and rate. Agency approval is required.","أؤكد التواريخ والسعر. الطلب خاضع لموافقة الوكالة.")}</label>
              <button className={s.primary} disabled={!accepted||busy} onClick={()=>void reserve()}>{t("Envoyer ma demande","Send request","إرسال الطلب")}</button></>}
            <button disabled={busy} onClick={()=>{move(step-1);agree(false)}}>{t("Retour","Back","رجوع")}</button>
          </>}
        </>}
      </section>
    </div>
  </main>;
}
