export type Activity={vehicle:string;kind:string;status:string;start:string;finish:string|null};
const day=(date:string)=>Date.parse(date)/86400000;
export function history(events:Activity[],today:string){
  const trips=events.filter(e=>e.kind==="RENTAL"&&e.status==="COMPLETED"&&e.start<today);
  const end=day(today);
  const start=Math.max(end-365,Math.min(end,...trips.map(e=>day(e.start))));
  const days=end-start;
  const busy=new Set<number>();
  for(const e of trips){
    const stop=Math.min(end,Math.max(day(e.start)+1,day(e.finish??today)));
    for(let d=Math.max(start,day(e.start));d<stop;d++)busy.add(d);
  }
  return {trips:trips.length,days,share:days>=90&&trips.length>=3?busy.size/days:null};
}

export function capacity(events:Activity[],year:number,month:number){
  const start=Date.UTC(year,month-1,1)/86400000;
  const end=Date.UTC(year,month,1)/86400000;
  let available=end-start,booked=0;
  for(const event of events){
    const overlap=Math.max(0,Math.min(day(event.finish??"9999-12-31"),end)-Math.max(day(event.start),start));
    if(event.kind==="RENTAL")booked+=overlap;
    else available-=overlap;
  }
  available=Math.max(0,available);
  return {available,booked:Math.min(available,booked)};
}

export function adjust(anchor:number,factor:number,booked:number,expected:number){
  const adjustment=(factor-1)*.5+Math.max(0,booked-expected)*.3;
  return Math.max(1,Math.round(anchor*(1+Math.max(-.2,Math.min(.2,adjustment)))));
}
