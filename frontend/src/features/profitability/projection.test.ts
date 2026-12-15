import { expect, it } from "vitest";
import { example } from "./plan";
import { future } from "./projection";

const panel = Object.fromEntries(["0721","0722","0723","0724"].map(key =>
  [key,{history:[], factors:[1.1,1.2,1.3,1.4,1.5]}]));

it("applies cumulative changes once and preserves unrelated costs", () => {
  const rows = future({...example, parts:1000, fuel:2000, services:3000},panel,2);
  expect(rows[0]).toMatchObject({maintenance:4400, fixed:36000, profit:35000, minRate:155});
  expect(rows[1]).toMatchObject({maintenance:4800, profit:34000, cumulative:69000});
});

it("stops depreciating once the starting value is exhausted", () => {
  const rows = future({...example, purchase:20000,days:0},panel,3);
  expect(rows[1]).toMatchObject({fixed:-20000,minRate:null});
  expect(rows[2]?.fixed).toBe(-15000);
});
