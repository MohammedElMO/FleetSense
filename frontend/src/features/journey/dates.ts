export const localDay=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Africa/Casablanca"}).format(new Date());
export const daysBetween=(a:string,b:string)=>(Date.parse(b)-Date.parse(a))/86400000;
export function offset(day:string,n:number){
  const d=new Date(day+"T00:00:00Z");
  d.setUTCDate(d.getUTCDate()+n);
  return d.toISOString().slice(0,10);
}
export function validRange(start:string,end:string,today:string,blocked:string[]){
  const days=daysBetween(start,end);
  return start>=today&&days>0&&days<=365&&!blocked.some(d=>d>=start&&d<end);
}
export function carURL(id:string,start:string,end:string){
  return "/cars/"+encodeURIComponent(id)+"?"+new URLSearchParams({depart:start,retour:end});
}
