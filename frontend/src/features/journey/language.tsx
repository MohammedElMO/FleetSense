"use client";
import {createContext,useContext,useEffect,useState,type ReactNode} from "react";

type Lang="fr"|"en"|"ar";
export type Translate=(fr:string,en:string,ar:string)=>string;
const Language=createContext<{lang:Lang;t:Translate;change:(value:Lang)=>void}>({lang:"fr",t:f=>f,change:()=>{}});
export const useLanguage=()=>useContext(Language);
export function LanguageProvider({children}:{children:ReactNode}){
  const [lang,set]=useState<Lang>("fr");
  useEffect(()=>{
    const saved=localStorage.getItem("fleet-language");
    if(saved==="ar"||saved==="en")set(saved);
  },[]);
  useEffect(()=>{
    document.documentElement.lang=lang;
    document.documentElement.dir=lang==="ar"?"rtl":"ltr";
  },[lang]);
  const t:Translate=(fr,en,ar)=>({fr,en,ar})[lang];
  return <Language.Provider value={{lang,t,change:value=>{localStorage.setItem("fleet-language",value);set(value)}}}>{children}</Language.Provider>;
}
export function Languages(){
  const {lang,change,t}=useLanguage();
  return <select aria-label={t("Langue","Language","اللغة")} value={lang} onChange={e=>change(e.target.value as Lang)}
    style={{width:"auto",maxWidth:94,padding:"7px 8px",border:"1px solid #ccd6e6",borderRadius:10,background:"white",color:"#14294d",fontSize:13}}>
    <option value="fr">FR</option><option value="en">EN</option><option value="ar">العربية</option>
  </select>;
}
export function spec(value:string,t:Translate){
  return ({Manual:t("Manuelle","Manual","يدوي"),Automatic:t("Automatique","Automatic","أوتوماتيكي"),
    Petrol:t("Essence","Petrol","بنزين"),Diesel:t("Diesel","Diesel","ديزل"),Hybrid:t("Hybride","Hybrid","هجين"),
    Electrique:t("Électrique","Electric","كهربائي"),Economy:t("Économique","Economy","اقتصادية"),
    Compact:t("Compacte","Compact","مدمجة"),Sedan:t("Berline","Sedan","سيدان")} as Record<string,string>)[value]??value;
}
