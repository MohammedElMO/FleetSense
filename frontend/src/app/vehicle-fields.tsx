"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/session";
import type { components } from "@/lib/api/schema";
import { formatMAD } from "@/design-system/format";
import styles from "./rentals.module.css";

type Schema = components["schemas"];
export type Details = {
  fiscal_hp?:number|null;
  brand:string; model:string; model_year:number; registration:string; mileage_km:number;
  fuel:string; gearbox:string; daily_rate_mad:number; category:string|null;
  seats:number|null; doors:number|null; purchase_mad?:number|null; purchase_date?:string|null;
};
type City = {agency_id:string; city:string};
const categories = ["Economy","Compact","Sedan","SUV","Luxury","Van","Pickup","Other"];
const clean = (value:string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toLowerCase();

function choices(values:string[], current?:string) {
  return [...new Set(current?[current,...values]:values)].sort().map(v=><option key={v}>{v}</option>);
}

export function VehicleFields({car,agency,admin,today}:{
  car:Details|null; agency?:string; admin:boolean; today:string;
}) {
  const [brand,setBrand]=useState(car?.brand??"");
  const [model,setModel]=useState(car?.model??"");
  const [year,setYear]=useState(String(car?.model_year??""));
  const [gear,setGear]=useState(car?.gearbox??"");
  const [rate,setRate]=useState(String(car?.daily_rate_mad??""));
  const [reference,setReference]=useState("");
  const catalog=useQuery({queryKey:["inventory-catalog"],queryFn:()=>api<Schema["ResaleOptions"]>("ai/resale/options")});
  const rental=useQuery({queryKey:["inventory-pricing"],queryFn:()=>api<Schema["RentalOptions"]>("ai/rental-price/options")});
  const cities=useQuery({queryKey:["inventory-cities"],queryFn:()=>api<City[]>("manage/cities")});
  const city=cities.data?.find(c=>!admin || c.agency_id===agency)?.city??"";
  const market=rental.data?.cities.find(c=>clean(c)===clean(city));
  const benchmarks=rental.data?.benchmarks??{};
  const local=market && benchmarks[market] ? market : "";
  const target=local||reference;
  const benchmark=benchmarks[target];
  const match=rental.data?.vehicles.find(v=>clean(v.make)===clean(brand) && clean(v.model)===clean(model)
    && v.year===Number(year) && !!gear && v.automatic===(gear==="Automatic"));
  const request=match && target ? {...match,city:market||target,reference_city:local || !market ? null:target}:null;
  const prediction=useQuery({
    queryKey:["inventory-price",request],
    queryFn:()=>api("ai/rental-price/predict",request) as Promise<Schema["RentalEstimate"]>,
    enabled:!!request,retry:false,
  });
  const estimate=request?prediction.data?.value:undefined;
  const price=estimate??benchmark?.median_daily_mad;
  const makes=catalog.data?.makes??[];
  const models=catalog.data?.models_by_make[brand]??[];
  return <>
    <h3 className={styles.full}>Vehicle details</h3>
    {catalog.isError && <p className={styles.full}>Catalog unavailable. Enter the make and model manually.</p>}
    <label>Brand{catalog.isError?<input name="brand" required value={brand} onChange={e=>setBrand(e.target.value)}/>:
      <select name="brand" required value={brand} onChange={e=>{setBrand(e.target.value);setModel("");}}>
        <option value="">Select brand</option>{choices(makes,car?.brand)}</select>}</label>
    <label>Model{catalog.isError?<input name="model" required value={model} onChange={e=>setModel(e.target.value)}/>:
      <select name="model" required value={model} onChange={e=>setModel(e.target.value)}>
        <option value="">{brand?"Select model":"Select brand first"}</option>
        {choices(models,car?.brand===brand?car.model:undefined)}</select>}</label>
    <label>Registration<input name="registration" dir="ltr" required placeholder="45821-A-6" defaultValue={car?.registration}
      title="1–5 digits, one Arabic or Latin letter, then 1–2 digits. Use hyphens, e.g. 45821-A-6."
      pattern="[1-9][0-9]{0,4}-[A-Za-zء-غف-ي]-[1-9][0-9]?" /></label>
    <label>Model year<input required name="model_year" type="number" min="1900" max="2200" value={year} onChange={e=>setYear(e.target.value)}/></label>
    <label>Category<select required name="category" defaultValue={car?.category??""}><option value="">Select category</option>{choices(categories)}</select></label>
    <label>Mileage (km)<input required name="mileage_km" type="number" min="0" defaultValue={car?.mileage_km}/></label>
    <label>Fuel<select name="fuel" required defaultValue={car?.fuel??""}><option value="">Select fuel</option>
      {choices(catalog.data?.fuels??["Diesel","Petrol","Electrique","Hybrid","LPG"])}</select></label>
    <label>Gearbox<select required name="gearbox" value={gear} onChange={e=>setGear(e.target.value)}>
      <option value="">Select gearbox</option>{choices(catalog.data?.gearboxes??["Automatic","Manual"])}</select></label>
    <label>Fiscal horsepower (CV)<input name="fiscal_hp" type="number" min="1" max="60" placeholder="Optional" defaultValue={car?.fiscal_hp??""}/></label>
    <label>Seats<input name="seats" type="number" min="1" max="20" required defaultValue={car?.seats??""}/></label>
    <label>Doors<input name="doors" type="number" min="1" max="8" required defaultValue={car?.doors??""}/></label>
    <label>Purchase price (MAD, optional)<input name="purchase_mad" type="number" min="0.01" step="0.01" defaultValue={car?.purchase_mad??""}/></label>
    <label>Purchase date (optional)<input name="purchase_date" type="date" max={today} defaultValue={car?.purchase_date??""}/></label>
    <div className={styles.suggestion} aria-live="polite">
      <small>Daily pricing {city && " · "+city}</small>
      {rental.isError ? <p>Pricing is unavailable. Enter a daily rate manually.</p> : <>
        {!local && rental.data && <label>Comparison city<select value={reference} onChange={e=>setReference(e.target.value)}>
          <option value="">Choose a city with pricing data</option>{choices(Object.keys(benchmarks))}</select></label>}
        {!brand || !model || !year || !gear ? <p>Choose a brand, model, year and gearbox to check AI coverage.</p> :
          request && prediction.isPending ? <p>Estimating daily rate…</p> :
          price!=null && <div className={styles.row}>
            <strong>{formatMAD(price)} / day</strong>
            <span>{estimate!=null?"AI estimate using "+target+" prices":target+" city median"}</span>
            <button type="button" onClick={()=>setRate(String(Math.round(price*100)/100))}>
              {estimate!=null?"Apply AI rate":"Apply city median"}</button>
          </div>}
        {brand && model && year && gear && benchmark &&
          <p>{estimate!=null?"Experimental estimate based on historical Turo prices and a Moroccan city median.":
            !match?"No exact model match. This median covers all vehicles in the comparison city.":
            prediction.isError?"AI estimate unavailable. Only the city median is shown.":""}</p>}
      </>}
    </div>
    <label>Daily rate (MAD)<input name="daily_rate_mad" required type="number" min="0.01" step="0.01"
      value={rate} onChange={e=>setRate(e.target.value)}/></label>
  </>;
}
