import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RangeLineChart } from "./range-line-chart";

const data = [
  { label: "Today", value: 132000, low: 104000, high: 167000 },
  { label: "+1 y", value: 118000, low: 92000, high: 151000 },
  { label: "+2 y", value: 105000, low: 81000, high: 136000 },
];

describe("RangeLineChart", () => {
  it("renders the chart container with the series", () => {
    const { container } = render(<RangeLineChart data={data} />);
    expect(container.querySelector(".recharts-responsive-container")).toBeInTheDocument();
  });

  it("renders an empty chart without crashing", () => {
    const { container } = render(<RangeLineChart data={[]} />);
    expect(container.firstChild).toBeInTheDocument();
  });
});
