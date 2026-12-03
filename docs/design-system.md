# Design system

One design system, reused by every feature screen. **shadcn/ui is the base** —
we compose its primitives, we do not build components from scratch. The living
style guide is the `/lab/design-system` page; this document is the contract.

## Tokens (`frontend/src/app/globals.css`)

CSS variables in the shadcn theme, light and dark. Token names are fixed:

| Token | Use | Light value |
|---|---|---|
| `--background` / `--foreground` | page and text | white / slate 900 |
| `--primary` | main actions, active nav, champion highlight | deep blue `#1f4e79` |
| `--accent` | subtle highlights, hover | light blue-grey `#e8eef5` |
| `--muted` / `--muted-foreground` | secondary surfaces and text | slate 100 / slate 500 |
| `--success` / `--warning` / `--destructive` | good, caution, error | green / amber / red |
| `--chart-1 … --chart-5` | series colours | blue, teal, amber, violet, slate |
| `--chart-band` | prediction range fill | primary at ~15% opacity |

Font: Inter (`--font-inter`), tabular figures for numbers (`tnum`).
Radius: shadcn default (`--radius: 0.5rem`).

## Components (`frontend/src/design-system/`)

Import everything from `@/design-system`. shadcn primitives live in
`src/components/ui/` (generated — do not edit by hand).

- **Layout**: `AppShell` (sidebar from `lab/registry.ts`), `FeaturePage`
  (header + badges + model version + tabs Try it | Model card | About),
  `Section`, `Callout`.
- **Data**: `KpiCard`, `PredictionCard` (value + range — the only way a
  prediction is shown), `MetricTable` (champion row highlighted), `ModelCard` +
  `FactList`, `StatusBadge` (active/passive, ready/planned, kind),
  `DataSourceNote`.
- **Charts**: `RangeLineChart` (line + shaded range band), `BarChartH`
  (horizontal bars, e.g. SHAP importances).
- **Forms**: `SelectField`, `NumberField` (unit suffix: MAD, km, CV),
  `SubmitBar` — all bound to react-hook-form, options come from the API.
- **States**: `LoadingState`, `EmptyState`, `ErrorState` (message + retry).
- **`format.ts`**: `formatMAD`, `formatKm`, `formatPercent`, `formatDate`,
  `formatNumber`. **Numbers are always formatted through these** — never
  inside components.

## Rules

1. Feature screens compose design-system components; they do not define styles.
2. A component needed by two features moves into the design system.
3. shadcn has it → use shadcn; do not build it from scratch.
4. New generic component → add it here + show it on `/lab/design-system`.
