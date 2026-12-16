// Run against a disposable local Compose project only. Requires Node 22+.
import assert from "node:assert/strict";
const base = process.env.TEST_URL || "http://localhost:13000";
const inbox = process.env.TEST_MAIL || "http://localhost:18025";
const suffix = crypto.randomUUID();
const password = crypto.randomUUID();
function client() {
  const cookies = {};
  return async (path, data, status = 200) => {
    const r = await fetch(base + "/api/" + path, {
      method: data === undefined ? "GET" : "POST",
      headers: {"X-FleetSense":"1","Content-Type":Buffer.isBuffer(data)?"image/png":"application/json",
        Cookie:Object.entries(cookies).map(([k,v])=>k+"="+v).join("; ")},
      body: Buffer.isBuffer(data)?data:JSON.stringify(data)
    });
    assert.equal(r.status,status,path+" returned "+r.status+" expected "+status);
    for(const line of r.headers.getSetCookie()){
      const [name,value]=line.split(";")[0].split("=");
      cookies[name]=value;
    }
    if (r.ok && path.startsWith("photos/")) {
      assert.equal(r.headers.get("content-type"),"image/jpeg");
      assert.equal(Buffer.from(await r.arrayBuffer()).readUInt16BE(0),0xffd8);
      return;
    }
    const text=await r.text();
    return text && r.ok ? JSON.parse(text):null;
  };
}
const admin=client(), customer=client(), agency=client(), other=client();
const email = "customer"+suffix+"@example.com";
await customer("me",undefined,401);
await customer("auth/register",{name:"Test",email,password,role:"ADMIN"},400);
await admin("auth/login",{email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD});
assert.equal((await admin("me")).role,"ADMIN");
for(const [i,call] of [agency,other].entries()) {
  const login={email:"agency"+i+suffix+"@example.com",password};
  await call("auth/register",{...login,role:"AGENCY",name:"Rent "+i,city:"Rabat"});
  await call("auth/login",login,403);
  const row=(await admin("admin/agencies")).find(a=>a.email===login.email);
  await admin("admin/agencies/"+row.id+"/approve",{});
  await call("auth/login",login);
}
await customer("auth/register",{name:"Test",email,password,role:"CUSTOMER"});
await customer("auth/login",{email,password},403);
const messages=await (await fetch(inbox+"/api/v1/messages")).json();
const msg=messages.messages.find(m=>m.To[0].Address===email);
const body=await (await fetch(inbox+"/api/v1/message/"+msg.ID)).json();
const code=body.Text.match(/[a-f0-9]{64}/)[0];
await customer("auth/verify",{code});
await customer("auth/verify",{code},400);
await customer("auth/login",{email,password});
await customer("admin/agencies",undefined,403);
await customer("ai/health",undefined,403);
await agency("ai/health");
await customer("manage/vehicles",{},403);
const car={brand:"Dacia",model:"Logan",registration:"45821-A-6",model_year:2023,
  category:"Economy",seats:5,doors:4,purchase_mad:140000,purchase_date:"2024-01-15",
  mileage_km:100,fuel:"Diesel",gearbox:"Manual",daily_rate_mad:350};
const id=await agency("manage/vehicles",car);
await agency("manage/vehicles",{...car,registration:"INVALID"},400);
await agency("manage/vehicles",{...car,registration:"234-ب-6",doors:0},400);
assert.equal((await agency("manage/cities"))[0].city,"Rabat");
const saved=(await agency("vehicles"))[0];
for(const key of ["category","doors","seats","purchase_mad","purchase_date"]) assert.equal(saved[key],car[key]);
assert.equal(saved.status,"Available");
assert.ok(!("purchase_mad" in (await customer("vehicles")).find(v=>v.id===id)));
const service="manage/vehicles/"+id+"/maintenance?start=";
await other(service+"true",{},404);
await agency(service+"true",{});
assert.equal((await agency("vehicles"))[0].status,"Maintenance");
assert.ok(!(await customer("vehicles")).some(v=>v.id===id));
await agency(service+"false",{});
const photoPath="manage/vehicles/"+id+"/photo";
const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=","base64");
const cover=async()=> "photos/"+(await agency("vehicles"))[0].photo;
await customer(photoPath,png,403);
await other(photoPath,png,404);
await agency(photoPath,Buffer.from("invalid"),415);
await agency(photoPath,png);
const original=await cover();
await customer(original);
await agency(photoPath+"?position=1",png);
await agency(photoPath+"?position=6",png,400);
assert.equal((await agency("vehicles"))[0].photos.split(",").length,2);
await agency("manage/vehicles/"+id+"/remove-photo?position=1",{});
assert.equal(await cover(),original);
await other(original,undefined,404);
await agency(photoPath,png);
await customer(original,undefined,404);
const replaced=await cover();
await admin(replaced);
await agency("manage/vehicles/"+id,{...car,mileage_km:200});
await other("manage/vehicles/"+id,car,404);
assert.equal((await other("vehicles")).length,0);
assert.equal((await agency("vehicles"))[0].mileage_km,200);
const date=n=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Africa/Casablanca"}).format(new Date(Date.now()+86400000*n));
const request={vehicle:id,start:date(1),end:date(4),rate:350};
await customer("reservations",{...request,rate:1},409);
const booking=await customer("reservations",request);
await agency(service+"true",{},409);
await customer("reservations",request,409);
assert.equal((await agency("reservations"))[0].quoted_mad,1050);
assert.equal((await other("reservations")).length,0);
await agency("manage/vehicles/"+id+"/toggle",{},409);
await other("reservations/"+booking+"/CANCELLED",{},409);
await customer("reservations/"+booking+"/CANCELLED",{});
const active=await agency("reservations",{...request,email,start:date(0)});
await agency("reservations/"+active+"/ACTIVE",{});
assert.equal((await agency("vehicles"))[0].status,"Rented");
await agency("reservations/"+active+"/COMPLETED",{});
await agency("manage/vehicles/"+id+"/toggle",{});
await customer(replaced,undefined,404);
await agency("manage/vehicles/"+id+"/remove-photo",{});
await agency(replaced,undefined,404);
assert.ok(!(await customer("vehicles")).some(c=>c.id===id));
await customer("auth/refresh",{});
await customer("me");
await customer("auth/logout",{});
await customer("me",undefined,401);
await customer("auth/refresh",{},401);
console.log("Passed account, role, AI, agency isolation, vehicle, pricing, calendar and session checks.");
