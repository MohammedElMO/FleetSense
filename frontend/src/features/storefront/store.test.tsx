import {describe, expect, it, vi} from "vitest";
import {studioIndex} from "@/design-system/components/vehicle-visual";
import {illustration} from "./store";
import type {Car} from "@/app/page-types";

vi.mock("../recommendations/recommend.module.css",()=>({default:{}}));
vi.mock("../journey/journey.module.css",()=>({default:{}}));
vi.mock("./store.module.css",()=>({default:{}}));

describe("model illustrations",()=>{
  it("assigns stable studio images by vehicle and body type",()=>{
    const van={id:"car-a",brand:"Renault",model:"Trafic",model_year:2020};
    expect(studioIndex(van)).toBe(13);
    expect(studioIndex({...van,model:"Hilux"})).toBe(14);
    expect(studioIndex({...van,model:"Duster"})).toBeGreaterThanOrEqual(8);
    for(const category of ["SUV","Van","Pickup","Sedan","Other",null]){
      const v={...van,model:"Example",category};
      expect(studioIndex(v)).toBe(studioIndex({...v}));
      expect(studioIndex(v)).toBeLessThan(16);
    }
  });
  it("matches make and model, never guessing a different generation",()=>{
    const car={brand:"Volkswagen",model:"Golf_8"} as Car;
    expect(illustration(car)).toBe("/maroc/5.jpg");
    expect(illustration({...car,model:"GOLF 7"})).toBeNull();
    expect(illustration({...car,brand:"Dacia"})).toBeNull();
    expect(illustration({...car,model_year:2011})).toBeNull();
  });
});
