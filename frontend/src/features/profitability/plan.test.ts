import { expect, it } from "vitest";
import { example, project } from "./plan";

it("separates operating cash from depreciation", () => {
  expect(project(example)).toMatchObject({revenue:72000, cash:57000, profit:42000, roi:0.28, minDays:100, minRate:125});
});
it("allows idle vehicles and handles negative margins", () => {
  expect(project({...example, days:0})).toMatchObject({profit:-30000, payback:null, minRate:null});
  expect(project({...example, variable:301})?.minDays).toBeNull();
  expect(project({...example, variable:10})?.minDays).toBe(104);
});
it("rejects incomplete or impossible plans", () => {
  for (const change of [{purchase:0},{days:366},{loss:160000},{rate:NaN},{insurance:-1}])
    expect(project({...example, ...change})).toBeNull();
});
