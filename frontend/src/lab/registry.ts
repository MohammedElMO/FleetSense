/**
 * The Model Lab registry: every AI feature, one entry.
 * The sidebar, the /lab index and the feature pages all read from here.
 */

export type FeatureKind   = "ml" | "stats" | "finance" | "simulation" | "optimization" | "bigdata";
export type FeatureMode   = "active" | "passive";
export type FeatureStatus = "ready" | "planned";
export type FeatureGroup  = "valuation" | "market" | "fleet" | "platform";

export interface FeatureGroupMeta {
  id:          FeatureGroup;
  label:       string;
  description: string;
  accent:      string;   // CSS variable, e.g. "--fs-chart-blue"
}

export const featureGroups: FeatureGroupMeta[] = [
  {
    id:          "valuation",
    label:       "Vehicle Valuation",
    description: "What is a vehicle worth today, and how does value decay over time?",
    accent:      "--fs-chart-blue",
  },
  {
    id:          "market",
    label:       "Market & Pricing",
    description: "What should we charge per day, and when is demand highest?",
    accent:      "--fs-chart-teal",
  },
  {
    id:          "fleet",
    label:       "Fleet Decisions",
    description: "Which vehicles to buy within budget, and what risk does the portfolio carry?",
    accent:      "--fs-chart-yellow",
  },
  {
    id:          "platform",
    label:       "Platform",
    description: "Data health and infrastructure monitoring.",
    accent:      "--fs-chart-neutral",
  },
];

export interface LabFeature {
  id:          string;
  name:        string;
  kind:        FeatureKind;
  mode:        FeatureMode;
  status:      FeatureStatus;
  group:       FeatureGroup;
  route:       string;
  description: string;
}

export const labFeatures: LabFeature[] = [
  {
    id:          "resale",
    name:        "Resale Value Predictor",
    kind:        "ml",
    mode:        "active",
    status:      "ready",
    group:       "valuation",
    route:       "/lab/resale",
    description: "Predict what a car sells for today and after 1–5 years, always with a confidence range.",
  },
  {
    id:          "depreciation",
    name:        "Depreciation Explorer",
    kind:        "stats",
    mode:        "active",
    status:      "ready",
    group:       "valuation",
    route:       "/lab/depreciation",
    description: "Compare up to three vehicles and see how mileage affects their projected value.",
  },
  {
    id:          "profitability",
    name:        "Car Profitability Card",
    kind:        "finance",
    mode:        "active",
    status:      "ready",
    group:       "valuation",
    route:       "/lab/profitability",
    description: "Full P&L per vehicle: purchase cost, rental income, maintenance and resale.",
  },
  {
    id:          "rental-price",
    name:        "Rental Price Estimator",
    kind:        "ml",
    mode:        "active",
    status:      "ready",
    group:       "market",
    route:       "/lab/rental-price",
    description: "Combine Moroccan city medians with vehicle price factors and simulate gross revenue.",
  },
  {
    id:          "demand",
    name:        "Demand Forecaster",
    kind:        "stats",
    mode:        "active",
    status:      "ready",
    group:       "market",
    route:       "/lab/demand",
    description: "Compare Moroccan travel seasons or explore hourly car-sharing forecasts in Turin.",
  },
  {
    id:          "market-pulse",
    name:        "Market Pulse",
    kind:        "bigdata",
    mode:        "passive",
    status:      "planned",
    group:       "market",
    route:       "/lab/market-pulse",
    description: "Live listing trends from the Kafka + Spark streaming pipeline.",
  },
  {
    id:          "risk",
    name:        "Risk Simulator",
    kind:        "simulation",
    mode:        "active",
    status:      "ready",
    group:       "fleet",
    route:       "/lab/risk",
    description: "Explore the chance of a loss and see how lower bookings or higher costs affect one vehicle.",
  },
  {
    id:          "optimizer",
    name:        "Fleet Optimizer",
    kind:        "optimization",
    mode:        "active",
    status:      "planned",
    group:       "fleet",
    route:       "/lab/optimizer",
    description: "Which vehicles to buy within a budget to maximize expected profit.",
  },
  {
    id:          "platform-monitor",
    name:        "Data Platform Monitor",
    kind:        "bigdata",
    mode:        "passive",
    status:      "planned",
    group:       "platform",
    route:       "/lab/platform-monitor",
    description: "Health, latency and volumes of the Kafka + Spark data pipeline.",
  },
];
