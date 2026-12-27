import {describe,it,expect} from "vitest";
import {validRange,daysBetween,offset} from "./dates";
describe("Rental dates",()=>{
  const start="2028-02-28";
  it("counts calendar days through leap day",()=>{
    expect(daysBetween(start,"2028-03-01")).toBe(2);
    expect(offset(start,1)).toBe("2028-02-29");
  });
  it("allows a handoff on the next pickup day but rejects overlapping nights",()=>{
    expect(validRange(start,"2028-03-01",start,["2028-03-01"])).toBe(true);
    expect(validRange(start,"2028-03-01",start,["2028-02-29"])).toBe(false);
  });
  it("enforces 1–365 days and disallows past starts",()=>{
    expect(validRange(start,start,start,[])).toBe(false);
    expect(validRange(start,offset(start,365),start,[])).toBe(true);
    expect(validRange(start,offset(start,366),start,[])).toBe(false);
    expect(validRange(start,offset(start,2),offset(start,1),[])).toBe(false);
  });
});
