import type { Details } from "./vehicle-fields";

export type Car = Details & {
  photos:string; status:string; id:string; agency_id:string; agency:string; city:string; active:boolean;
};
export type Booking = {
  daily_rate_mad:number;proposed_start:string|null;proposed_end:string|null;proposed_total:number|null;
  signed:boolean;extension_of:string|null;extended:boolean;
  vehicle_id:string;brand:string;model:string;model_year:number;category:string|null;vehicle_image:string|null;
  deposit_due:number;deposit_status:string|null;deduction:number|null;reason:string|null;
  payment_status:string|null;method:string|null;cin:boolean;licence:boolean;mileage_km:number;
  pickup_km:number|null;pickup_fuel:number|null;pickup_notes:string|null;
  return_km:number|null;return_fuel:number|null;return_notes:string|null;
  id:string; car:string; full_name:string; registration:string; agency:string;
  start:string; finish:string; quoted_mad:number; status:string;stars:number|null;comment:string|null;
};
