import { expect, it } from "vitest";
import { grossRevenue } from "./revenue";

const rate = { value: 400, low: 250, high: 600 };

it("scales both endpoints with fractional booked days", () => {
  expect(grossRevenue(rate, 7, 50)).toEqual({ booked: 3.5, value: 1400, low: 875, high: 2100 });
});

it("covers empty and fully occupied months", () => {
  expect(grossRevenue(rate, 30, 0)).toEqual({ booked: 0, value: 0, low: 0, high: 0 });
  expect(grossRevenue(rate, 30, 100).value).toBe(12000);
});
