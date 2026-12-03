/** FleetSense design system — import everything from "@/design-system". */

// tokens & formatting
export * from "./format";

// layout
export { AppShell } from "./components/app-shell";
export { FeaturePage } from "./components/feature-page";
export { Section } from "./components/section";
export { Callout } from "./components/callout";

// data
export { KpiCard } from "./components/kpi-card";
export { PredictionCard } from "./components/prediction-card";
export { MetricTable, type MetricRow } from "./components/metric-table";
export { ModelCard, FactList } from "./components/model-card";
export { StatusBadge, type StatusBadgeVariant } from "./components/status-badge";
export { DataSourceNote } from "./components/data-source-note";

// charts
export { RangeLineChart, type RangePoint } from "./charts/range-line-chart";
export { BarChartH, type BarPoint } from "./charts/bar-chart-h";
export { ModelComparisonChart, type SubmodelEntry } from "./charts/model-comparison-chart";

// forms
export { SelectField, NumberField, SubmitBar } from "./components/fields";

// states
export { LoadingState, EmptyState, ErrorState } from "./components/states";
