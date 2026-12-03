import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PredictionCard } from "./prediction-card";

describe("PredictionCard", () => {
  it("shows the value and its range", () => {
    render(<PredictionCard title="Today" value={132000} low={104000} high={167000} />);
    expect(screen.getByText("Today")).toBeInTheDocument();
    expect(screen.getByText(/132.?000\sMAD/)).toBeInTheDocument();
    expect(screen.getByText(/104.?000\sMAD/)).toBeInTheDocument();
    expect(screen.getByText(/167.?000\sMAD/)).toBeInTheDocument();
  });

  it("never shows a bare number: the range is always there", () => {
    render(<PredictionCard title="Today" value={100} low={80} high={120} />);
    expect(screen.getByText(/range/i)).toBeInTheDocument();
  });
});
