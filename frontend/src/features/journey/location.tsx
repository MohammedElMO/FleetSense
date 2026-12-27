"use client";
import {useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {api} from "@/lib/session";
import {useLanguage} from "./language";
import s from "./journey.module.css";

type Branch={id:string;city:string;agency:string;name:string;latitude:number|null;longitude:number|null};
// City references from GeoNames, never presented as a branch address.
const cities:Record<string,[number,number]>={
  casablanca:[33.588,-7.611],rabat:[34.013,-6.833],fes:[34.033,-5],tanger:[35.767,-5.8],
  marrakech:[31.634,-8],agadir:[30.42,-9.598],meknes:[33.893,-5.548],kenitra:[34.261,-6.58]
};
export function Location({place}:{place:Pick<Branch,"city"|"agency"|"latitude"|"longitude">}){
  const {t}=useLanguage();
  const [show,set]=useState(false);
  const exact=place.latitude!=null&&place.longitude!=null;
  const point=exact?[place.latitude!,place.longitude!]:cities[place.city.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim()];
  const [lat,lon]=point??[0,0],span=exact ? 0.007 : 0.06;
  const params=new URLSearchParams({bbox:[lon-span,lat-span,lon+span,lat+span].join(","),layer:"mapnik"});
  if(exact)params.set("marker",lat+","+lon);
  return <div className={s.place}>
    <h3>{place.agency} · {place.city}</h3>
    <p>{exact?t("Position indiquée par l’agence","Agency-provided location","الموقع المحدد من الوكالة"):
      t("Adresse à confirmer avec l’agence. La carte indique uniquement la ville.","Confirm the pickup address with the agency. Map shows the city only.","أكد مكان الاستلام مع الوكالة. الخريطة تعرض المدينة فقط.")}</p>
    {point?<><button type="button" onClick={()=>set(!show)}>{show?t("Masquer la carte","Hide map","إخفاء الخريطة"):t("Afficher la carte interactive","Show interactive map","عرض الخريطة التفاعلية")}</button>
      {show&&<iframe title={place.agency+" · "+place.city} referrerPolicy="no-referrer" src={"https://www.openstreetmap.org/export/embed.html?"+params}/>}
      <a href={"https://www.openstreetmap.org/"+(exact?"?mlat="+lat+"&mlon="+lon:"")+"#map="+(exact?16:12)+"/"+lat+"/"+lon} target="_blank" rel="noreferrer">OpenStreetMap ↗</a>
      {!exact&&<a href="https://www.geonames.org/MA/largest-cities-in-morocco.html">GeoNames</a>}</>:
      <a target="_blank" rel="noreferrer" href={"https://www.openstreetmap.org/search?query="+encodeURIComponent(place.city+", Maroc")}>OpenStreetMap ↗</a>}
  </div>
}

export function BranchEditor(){
  const branches=useQuery({queryKey:["branches"],queryFn:()=>api<Branch[]>("manage/branches")});
  const [choice,pick]=useState("");
  const [message,tell]=useState("");
  const branch=branches.data?.find(b=>b.id===choice)??branches.data?.[0];
  if(!branch)return null;
  return <details><summary>Point de retrait sur la carte</summary>
    <label>Agence<select value={branch.id} onChange={e=>{pick(e.target.value);tell("")}}>
      {branches.data?.map(b=><option key={b.id} value={b.id}>{b.agency} · {b.city} · {b.name}</option>)}</select></label>
    <form key={branch.id} onSubmit={async e=>{
      e.preventDefault();
      const form=new FormData(e.currentTarget);
      try{await api("manage/branches/"+branch.id+"/pin",{latitude:Number(form.get("lat")),longitude:Number(form.get("lon"))});
        await branches.refetch();tell("Position publiée.");}catch{tell("Position non enregistrée.")}
    }}>
      <label>Latitude<input type="number" name="lat" min="-90" max="90" step="any" required defaultValue={branch.latitude??""}/></label>
      <label>Longitude<input type="number" name="lon" min="-180" max="180" step="any" required defaultValue={branch.longitude??""}/></label>
      <button>Publier le point de retrait</button>
    </form>
    <p role="status">{message}</p><Location place={branch}/>
  </details>;
}
