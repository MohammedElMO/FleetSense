import {describe, expect, it, vi} from "vitest";
import {illustration} from "./store";
import type {Car} from "@/app/page-types";

vi.mock("./store.module.css",()=>({default:{}}));

describe("model illustrations",()=>{
  it("matches make and model, never guessing a different generation",()=>{
    const car={brand:"Volkswagen",model:"Golf_8"} as Car;
    expect(illustration(car)).toBe("/maroc/5.jpg");
    expect(illustration({...car,model:"GOLF 7"})).toBeNull();
    expect(illustration({...car,brand:"Dacia"})).toBeNull();
  });
});
