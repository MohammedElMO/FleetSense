"use client";
import {useState} from "react";
import {useQueries} from "@tanstack/react-query";
import {api} from "@/lib/session";
import {daysBetween,localDay,offset,validRange} from "./dates";
import {useLanguage} from "./language";
import s from "./journey.module.css";

type Range={start:string;end:string};
export function calendarMonths(range:Range,month:string){
  const months=new Set([month]);
  if(daysBetween(range.start,range.end)>0&&daysBetween(range.start,range.end)<=365){
    for(let day=range.start;day<range.end;day=offset(day,1))months.add(day.slice(0,7)+"-01");
  }
  return Array.from(months);
}
const move=(month:string,n:number)=>{
  const d=new Date(month+"T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth()+n);
  return d.toISOString().slice(0,10);
};
export function DatePicker({id,except,fixed,range,set,children}:{id:string;except?:string;fixed?:boolean;
  range:Range;set:(r:Range)=>void;children:(valid:boolean)=>React.ReactNode}){
  const {lang,t}=useLanguage();
  const {start,end}=range;
  const today=localDay();
  const [month,show]=useState((start>=today&&Number.isFinite(Date.parse(start))?start:today).slice(0,7)+"-01");
  const queries=useQueries({queries:calendarMonths(range,month).map(m=>({
    queryKey:["availability",id,m,except],retry:false,refetchInterval:60000,
    queryFn:()=>api<string[]>("public/calendar/"+id+"?month="+m+(except?"&except="+except:""))
  }))});
  const blocked=queries.flatMap(q=>q.data??[]);
  const ready=queries.every(q=>q.isSuccess);
  const valid=ready&&validRange(start,end,today,blocked);
  const date=new Date(month+"T00:00:00Z");
  const locale=lang==="ar"?"ar-MA":lang;
  const length=daysBetween(month,move(month,1));
  const selectEnd=Boolean(fixed||(start&&!end));
  function choose(day:string){
    if(selectEnd&&day>start)set({start,end:day});
    else if(!fixed)set({start:day,end:""});
  }
  return <div className={s.calendar}>
    <div className={s.bar}>
      <button type="button" aria-label={t("Mois précédent","Previous month","الشهر السابق")} disabled={month<=today.slice(0,7)+"-01"} onClick={()=>show(move(month,-1))}>‹</button>
      <b>{date.toLocaleDateString(locale,{month:"long",year:"numeric",timeZone:"UTC"})}</b>
      <button type="button" aria-label={t("Mois suivant","Next month","الشهر التالي")} onClick={()=>show(move(month,1))}>›</button>
    </div>
    <div className={s.grid}>
      {Array.from({length:7},(_,i)=><span key={i}>{new Date(Date.UTC(2024,0,1+i)).toLocaleDateString(locale,{weekday:"short",timeZone:"UTC"})}</span>)}
      {Array.from({length:(date.getUTCDay()+6)%7},(_,i)=><span key={"pad"+i}/>)}
      {Array.from({length},(_,i)=>{
        const day=offset(month,i),busy=blocked.includes(day);
        const drop=selectEnd&&day>start;
        return <button key={day} type="button" aria-label={day} aria-pressed={day===start||day===end}
          data-range={day>start&&day<end} data-busy={busy}
          disabled={!ready||day<today||(fixed&&day<=start)||(busy&&!drop)||(drop&&!validRange(start,day,today,blocked))}
          onClick={()=>choose(day)}>{i+1}</button>;
      })}
    </div>
    <p>{t("Jours barrés indisponibles au départ. Retour possible le premier jour occupé.","Crossed days are unavailable for pickup. Return is possible on the first occupied day.","لا يمكن الاستلام في الأيام المشطوبة. يمكن الإرجاع في أول يوم محجوز.")}</p>
    <div className={s.inputs}>
      <label>{t("Départ","Pickup","الاستلام")}<input type="date" min={today} value={start} disabled={fixed}
        onChange={e=>{const d=e.target.value;set({start:d,end:d<end?end:""});if(d)show(d.slice(0,7)+"-01")}}/></label>
      <label>{t("Retour","Return","الإرجاع")}<input type="date" min={start?offset(start,1):today} max={start?offset(start,365):undefined} value={end}
        onChange={e=>{const d=e.target.value;set({start,end:d});if(d)show(d.slice(0,7)+"-01")}}/></label>
    </div>
    {queries.some(q=>q.isError)?<button type="button" onClick={()=>queries.forEach(q=>void q.refetch())}>{t("Réessayer","Retry","إعادة المحاولة")}</button>:
      !ready?<p>{t("Vérification…","Checking…","جار التحقق…")}</p>:start&&end&&!valid?<p role="alert">{t("Dates indisponibles ou durée hors limite (1–365 jours).","Unavailable dates or duration outside 1–365 days.","التواريخ غير متاحة أو المدة خارج نطاق يوم إلى 365 يوماً.")}</p>:null}
    {children(valid)}
  </div>
}
