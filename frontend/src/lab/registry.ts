/**
 * The Model Lab registry: every AI feature, one entry.
 * The sidebar, the /lab index and the feature pages all read from here.
 */

export type FeatureKind = "ml" | "stats" | "finance" | "simulation" | "optimization" | "bigdata";
export type FeatureMode = "active" | "passive";
export type FeatureStatus = "ready" | "planned";

export interface LabFeature {
  id: string;
  name: string;
  kind: FeatureKind;
  mode: FeatureMode;
  status: FeatureStatus;
  route: string;
  description: string;
}

export const labFeatures: LabFeature[] = [
  {
    id: "resale",
    name: "Resale Value Predictor",
    kind: "ml",
    mode: "active",
    status: "ready",
    route: "/lab/resale",
    description:
      "Predict what a car sells for today and after 1 to 5 years, always with a range.",
  },
  {
    id: "depreciation",
    name: "Depreciation Explorer",
    kind: "stats",
    mode: "passive",
    status: "planned",
    route: "/lab/depreciation",
    description: "How values decay with age and mileage, per segment. Built on feature 1.",
  },
  {
    id: "rental-price",
    name: "Rental Price Estimator",
    kind: "ml",
    mode: "active",
    status: "planned",
    route: "/lab/rental-price",
    description: "Predict the daily rental price of a car (Getaround + Turo).",
  },
  {
    id: "demand",
    name: "Demand Forecaster",
    kind: "stats",
    mode: "passive",
    status: "planned",
    route: "/lab/demand",
    description: "Forecast rental demand per car segment.",
  },
  {
    id: "profitability",
    name: "Car Profitability Card",
    kind: "finance",
    mode: "active",
    status: "planned",
    route: "/lab/profitability",
    description: "Profit per car: purchase, rental income, costs, resale.",
  },
  {
    id: "risk",
    name: "Risk Simulator",
    kind: "simulation",
    mode: "active",
    status: "planned",
    route: "/lab/risk",
    description: "Monte Carlo over the profitability inputs.",
  },
  {
    id: "optimizer",
    name: "Fleet Optimizer",
    kind: "optimization",
    mode: "active",
    status: "planned",
    route: "/lab/optimizer",
    description: "Which vehicles to buy within a budget to maximize profit.",
  },
  {
    id: "market-pulse",
    name: "Market Pulse",
    kind: "bigdata",
    mode: "passive",
    status: "planned",
    route: "/lab/market-pulse",
    description: "Live market trends from the listing stream (Kafka + Spark).",
  },
  {
    id: "platform-monitor",
    name: "Data Platform Monitor",
    kind: "bigdata",
    mode: "passive",
    status: "planned",
    route: "/lab/platform-monitor",
    description: "Health and volumes of the data platform.",
  },
];
