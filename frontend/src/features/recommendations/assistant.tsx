"use client";

import {useLanguage} from "@/features/journey/language";
import {useState} from "react";
import {Sparkles} from "lucide-react";
import {api} from "@/lib/session";
import {grounded} from "./criteria";
import s from "./recommend.module.css";

export type Criteria={city?:string;brand?:string;budget?:number;years?:number;seats?:number;
  gearbox?:string;fuel?:string;category?:string};
export function match(options:string[],value?:string){
  return value?options.find(x=>x.localeCompare(value,"fr",{sensitivity:"base"})===0):undefined;
}
export function Assistant({invest=false,apply}:{invest?:boolean;apply:(values:Criteria)=>string}){
  const {t}=useLanguage();
  const [text,setText]=useState("");
  const [pending,setPending]=useState(false);
  const [message,setMessage]=useState("");
  const example=invest?"Investir 800 000 MAD à Casablanca sur 3 ans":t("À Rabat, automatique pour 5 personnes, 400 MAD par jour","Automatic car in Rabat, 5 seats, 400 MAD per day","سيارة أوتوماتيكية في الرباط، 5 مقاعد، 400 درهم في اليوم");
  async function ask(){
    setPending(true);
    try{
      const values=grounded(text,await api("recommendations/criteria",{text}) as Criteria);
      setMessage(Object.keys(values).length?apply(values):t("Précisez une ville et un budget en MAD.","Enter a city and budget in MAD.","حدد المدينة والميزانية بالدرهم."));
    }catch{
      setMessage(t("Assistant indisponible. Les filtres manuels restent accessibles.","Assistant unavailable. You can still use the filters.","المساعد غير متاح. يمكنك استخدام الفلاتر."));
    }finally{setPending(false)}
  }
  return <details className={s.box}>
    <summary><Sparkles size={19}/> {invest?"Remplir le plan à partir d’une phrase":t("Remplir les filtres par une phrase","Fill filters from a sentence","تعبئة الفلاتر من جملة")}</summary>
    <small>{t("Votre demande peut être envoyée à Groq. Évitez les données personnelles.","Your request may be sent to Groq. Avoid personal data.","قد يُرسل طلبك إلى Groq. لا تدخل بيانات شخصية.")}</small>
    <form className={s.ask} onSubmit={event=>{event.preventDefault();void ask()}}>
      <input aria-label={t("Demande à FleetSense","Ask FleetSense","اسأل FleetSense")} placeholder={example} maxLength={500} value={text}
        onChange={e=>setText(e.target.value)} disabled={pending}/>
      <button disabled={!text.trim()||pending}>{pending?t("Analyse…","Analyzing…","جار التحليل…"):t("Recommander","Recommend","اقترح")}</button>
    </form>
    <small role="status">{message||t("Exemple · ","Example · ","مثال ·")+example}</small>
  </details>;
}
