// Read-only rehearsal against an isolated, seeded local stack. Node 22+.
import assert from "node:assert/strict";
const root=new URL(process.env.TEST_URL || "http://localhost:18871");
assert(["localhost","127.0.0.1"].includes(root.hostname));
let cookie="";
async function request(path,data){
  const r=await fetch(new URL("/api/"+path,root),{method:data?"POST":"GET",redirect:"error",
    headers:{"X-FleetSense":"1","Content-Type":"application/json",Cookie:cookie},
    body:data?JSON.stringify(data):undefined});
  assert.equal(r.status,200,path+" HTTP "+r.status);
  if(path==="auth/login"){
    cookie=r.headers.getSetCookie().map(c=>c.split(";")[0]).join("; ");
    return;
  }
  return r.json();
}
await request("auth/login",{email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD});
const city="Casablanca";
const car={make:"Dacia",model:"Sandero",year:2019,km:85000,fuel:"Diesel",gearbox:"Manual",city,fiscal_hp:6,km_per_year:30000,years_ahead:5};
const validRange=r=>r.low<=r.value&&r.value<=r.high;
const resale=await request("ai/resale/predict",car);
assert(validRange(resale.current)&&resale.curve.length>=5&&resale.curve.every(validRange));
const dep=await request("ai/depreciation/predict",{...car,purchase_price:150000});
assert(dep.length>1&&dep.every(x=>Number.isFinite(x.loss)));
console.log("Resale and depreciation",resale.current.value,dep.length);
const options=await request("ai/rental-price/options");
const rental=await request("ai/rental-price/predict",{...options.vehicles[0],city,reference_city:null});
assert(validRange(rental)&&rental.value>0);
const demand=await request("ai/demand/forecast");
assert(demand.cities.length&&demand.cities.every(c=>c.points.length===12));
assert((await request("ai/demand/hourly")).points.length);
const costs=await request("ai/profitability/inflation");
assert(Object.values(costs.cities[city]).every(c=>c.factors.length===5));
console.log("Rental, demand, costs",rental.value,demand.cities.length,Object.keys(costs.cities).length);
const risk=await request("ai/risk/simulate",{city,years:3,purchase:150000,rate:350,rate_low:300,rate_high:400,days:240,days_low:150,days_high:300,loss:15000,maintenance:4000,other:11000,variable:0,unexpected:6000,insurance:0,parts:0,fuel:0,services:0,tax:0,lower_demand:false,higher_maintenance:false,lower_rate:false,higher_fuel:false,downtime:false});
assert(risk.loss>=0&&risk.loss<=1&&Number.isFinite(risk.roi)&&risk.periods.length===3);
console.log("Simulation checked");
const {items}=await request("manage/market/shortlist?budget=800000&portfolio=true");
assert(items.length>0);
for (const caution of [25,0]){
 const {portfolio:r}=await request("ai/optimizer/market",{city,budget:800000,years:3,maximum:7,roi:15,days:240,maintenance:4000,fixed:11000,variable:0,unexpected:6000,caution,listings:items});
 assert(r.allocations.length>0&&r.allocations.length<=7&&r.invested<=800000);
 assert.equal(r.allocations.reduce((sum,a)=>sum+a.invested,0),r.invested);
 console.log({caution,screened:items.length,selected:r.allocations.length,invested:r.invested,expected:Math.round(r.expected),loss:r.loss_probability});
}
console.log("Delivery checks passed");
