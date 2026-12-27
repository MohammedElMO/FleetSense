import type {Car} from "@/app/page-types";
import {api} from "@/lib/session";
import type {components} from "@/lib/api/schema";
type Schema=components["schemas"];
const clean=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toLowerCase();
const cityOf=(city:string,list:string[])=>list.find(k=>clean(k)===clean(city));
export const defaults={days:240,km:30000,maintenance:4000,fixed:11000,variable:0,unexpected:6000,hp:6};
export type Inputs=typeof defaults;
export async function analysis(c:Pick<Car,"brand"|"model"|"model_year"|"mileage_km"|"fuel"|"gearbox"|"city"|"fiscal_hp"|"doors"|"purchase_mad"> & {daily_rate_mad?:number},p:Inputs,resale:Schema["ResaleOptions"],rental:Schema["RentalOptions"],costCities:string[],years=1) {
  const hp=c.fiscal_hp??p.hp;
  const city=cityOf(c.city,resale.cities)??c.city;
  const market=cityOf(c.city,Object.keys(rental.benchmarks));
  const variant=rental.vehicles.find(v=>clean(v.make)===clean(c.brand)&&clean(v.model)===clean(c.model)&&v.year===c.model_year&&v.automatic===(c.gearbox==="Automatic"));
  const [valuation,quote]=await Promise.allSettled([
    api("ai/resale/predict",{make:c.brand,model:c.model,year:c.model_year,km:c.mileage_km,city,
      fuel:c.fuel,gearbox:c.gearbox,fiscal_hp:hp,doors:c.doors,km_per_year:p.km,years_ahead:5}) as Promise<Schema["ResaleResponse"]>,
    variant&&market?api("ai/rental-price/predict",{...variant,city:market,reference_city:null}) as Promise<Schema["RentalEstimate"]>:Promise.resolve(null)
  ]);
  const value=valuation.status==="fulfilled"?valuation.value:null;
  const predicted=quote.status==="fulfilled"?quote.value?.value:undefined;
  const suggested=predicted??(market?rental.benchmarks[market]?.median_daily_mad:undefined);
  const source=predicted!=null?"AI rate":suggested!=null?"City median":"No local benchmark";
  const base=c.purchase_mad??value?.current.value;
  const year=value?.curve.find(point=>point.years_ahead===1);
  const loss=value&&year?Math.max(0,Math.round(value.current.value-year.value)):null;
  const indexCity=cityOf(c.city,costCities)??"National";
  let risk:Schema["Result"]|null=null;
  const daily=c.daily_rate_mad??suggested;
  if(daily!=null&&base&&loss!=null&&loss<=base){
    const rate=Math.round(daily);
    const plan:Schema["Plan"]={city:indexCity,years,purchase:Math.round(base),loss,
      rate,rate_low:Math.round(rate*.75),rate_high:Math.round(rate*1.25),
      days:p.days,days_low:Math.max(0,p.days-90),days_high:p.days?Math.min(365,p.days+60):0,
      maintenance:p.maintenance,other:p.fixed,variable:p.variable,unexpected:p.unexpected,
      insurance:0,parts:0,fuel:0,services:0,tax:0,lower_demand:false,higher_maintenance:false,
      lower_rate:false,higher_fuel:false,downtime:false};
    risk=await (api("ai/risk/simulate",plan) as Promise<Schema["Result"]>).catch(()=>null);
  }
  return {value,suggested,source,base,loss,risk,hp,indexCity};
}
