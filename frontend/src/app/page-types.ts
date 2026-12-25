import type { Details } from "./vehicle-fields";

export type Car = Details & {
  photos:string; status:string; id:string; agency_id:string; agency:string; city:string; active:boolean;
};
export type Booking = {
  deposit_due:number;deposit_status:string|null;deduction:number|null;reason:string|null;
  payment_status:string|null;method:string|null;cin:boolean;licence:boolean;mileage_km:number;
  pickup_km:number|null;pickup_fuel:number|null;pickup_notes:string|null;
  return_km:number|null;return_fuel:number|null;return_notes:string|null;
  id:string; car:string; full_name:string; registration:string; agency:string;
  start:string; finish:string; quoted_mad:number; status:string;stars:number|null;comment:string|null;
};
