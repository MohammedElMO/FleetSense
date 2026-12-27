import {VehiclePage} from "@/features/journey/vehicle-page";

export default async function CarPage({params}:{params:Promise<{id:string}>}){
  return <VehiclePage id={(await params).id}/>;
}
