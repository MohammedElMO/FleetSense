import { describe, expect, it } from "vitest";

import { formatDate, formatKm, formatMAD, formatNumber, formatPercent } from "./format";

describe("formatMAD", () => {
  it("formats with thousands separators and the MAD suffix", () => {
    expect(formatMAD(123456)).toMatch(/123.?456\sMAD/);
  });
  it("rounds to whole dirhams", () => {
    expect(formatMAD(100.4)).toMatch(/100\sMAD/);
  });
  it("handles nullish", () => {
    expect(formatMAD(null)).toBe("—");
    expect(formatMAD(undefined)).toBe("—");
    expect(formatMAD(NaN)).toBe("—");
  });
});

describe("formatKm", () => {
  it("formats with the km suffix", () => {
    expect(formatKm(85000)).toMatch(/85.?000\skm/);
  });
});

describe("formatPercent", () => {
  it("converts fractions to percentages", () => {
    expect(formatPercent(0.903)).toBe("90.3 %");
    expect(formatPercent(0.9, 0)).toBe("90 %");
  });
});

describe("formatDate", () => {
  it("formats ISO dates", () => {
    expect(formatDate("2026-12-03T14:00:00")).not.toBe("—");
  });
  it("handles invalid input", () => {
    expect(formatDate("not a date")).toBe("—");
    expect(formatDate(null)).toBe("—");
  });
});

describe("formatNumber", () => {
  it("keeps requested decimals", () => {
    expect(formatNumber(0.8123, 2)).toBe("0,81");
  });
});
