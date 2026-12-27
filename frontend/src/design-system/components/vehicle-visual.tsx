"use client";
import Image from "next/image";
import {useState} from "react";

type Vehicle={id:string;brand:string;model:string;model_year:number;category?:string|null};
const photos:[string,number][]=[["renault clio",2019],["dacia duster",2024],["peugeot 208",2020],["hyundai tucson",2021],["volkswagen golf 8",2020]];
export function illustration(v:Vehicle){
  const name=(v.brand+" "+v.model).replaceAll("_"," ").trim().toLowerCase();
  const i=photos.findIndex(([title,year])=>title===name&&!(v.model_year<year));
  return i<0?null:"/maroc/"+(i+1)+".jpg";
}

export function studioIndex(v:Vehicle){
  const variant=Array.from(v.id||v.model).reduce((n,c)=>(n*31+c.charCodeAt(0))%4,0);
  const model=v.model.toLowerCase().replaceAll("_"," ");
  if(v.category==="Pickup"||/hilux|ranger|navara|amarok|l200/.test(model))return 14;
  if(/partner|transit|boxer|ducato|caddy|kangoo|dokker|express|berlingo|sprinter|trafic/.test(model))return 13;
  if(v.category==="Van"||/lodgy|touran|scenic|picasso|sharan/.test(model))return 12;
  if(/coupe|coupé|cayman|911|mustang/.test(model))return 15;
  if(v.category==="SUV"||/duster|qashqai|sportage|tiguan|touareg|tucson|rav4|3008|2008|captur|kuga|evoque|range rover|x[13567]\b/.test(model))return 8+variant;
  if(v.category==="Sedan"||v.category==="Luxury"||/logan|passat|jetta|accord|corolla|octavia|megane|classe|série|serie|508|symbol|superb/.test(model)||/bmw|mercedes/i.test(v.brand))return 4+variant;
  return variant;
}

export function VehicleVisual({car,upload,compact=false}:{car:Vehicle;upload?:string;compact?:boolean}){
  const [failed,setFailed]=useState<string[]>([]);
  const model=illustration(car);
  const src=[upload,model].find(x=>x&&!failed.includes(x));
  const i=studioIndex(car);
  const label=src===upload&&!!upload?"":src?"Photo de modèle":"Illustration IA";
  return <div style={{position:"relative",width:"100%",aspectRatio:"3 / 2",overflow:"hidden",borderRadius:compact?10:16,background:"#f8f3ef"}}>
    {src?<Image unoptimized fill src={src} alt={car.brand+" "+car.model} style={{objectFit:"cover"}}
      onError={()=>setFailed(prev=>[...prev,src])}/>:
    <div role="img" aria-label="Illustration générique par IA" style={{position:"absolute",inset:0,
      backgroundImage:"url(/maroc/studio.png)",backgroundSize:"400% 400%",
      backgroundPosition:(i%4)*100/3+"% "+Math.floor(i/4)*100/3+"%"}}/>}
    {label&&<span title={label} style={{position:"absolute",top:compact?3:9,left:compact?3:9,
      background:"#ffffffed",borderRadius:12,fontSize:compact?9:11,fontWeight:650,color:"#324865",
      padding:compact?"1px 5px":"3px 9px",lineHeight:1.4}}>{compact&&!src?"IA":label}</span>}
  </div>;
}
