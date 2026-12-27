# Design system

One design system, reused by every feature screen. **shadcn/ui is the base** —
we compose its primitives. The living style guide is `/lab/design-system`; this
document is the contract.

## Visual identity

**Automotive intelligence workspace.** The UI should feel like a precision tool
for professionals, not a generic SaaS dashboard or an AI demo. The key
personality choices:

- **Canvas = light gray** (`#F3F4F6`), **cards = white** — depth without dark mode.
- **Primary actions = graphite** (`#17191C`) — pill buttons, near-black, not blue.
- **Electric blue = accent only** (`#3567DB`) — selected nav, links, focus rings,
  AI context badges. Never for the main CTA button.
- **Typography = Manrope** (headings) + **Inter** (body/data) — geometric precision
  with warmth.

## Tokens (`frontend/src/app/globals.css`)

All tokens use the `--fs-*` namespace. Shadcn-compatible aliases (`--background`,
`--primary`, etc.) map to them so Tailwind utilities still work.

| Group | Token | Value | Use |
|---|---|---|---|
| Surfaces | `--fs-canvas` | `#F3F4F6` | Workspace background |
| | `--fs-sidebar` | `#FAFAFB` | Navigation panel |
| | `--fs-surface` | `#FFFFFF` | Cards, inputs, overlays |
| | `--fs-surface-subtle` | `#F5F6F8` | Inset areas, table rows |
| Borders | `--fs-border` | `#E2E4E8` | Decorative dividers |
| | `--fs-border-control` | `#858B94` | Form control borders |
| Text | `--fs-text` | `#17191C` | Primary graphite |
| | `--fs-text-secondary` | `#454B54` | Supporting content |
| | `--fs-text-muted` | `#656B73` | Labels, metadata |
| Action | `--fs-primary` | `#17191C` | Graphite button fill |
| | `--fs-accent` | `#3567DB` | Blue — links, focus, AI, selected nav |
| | `--fs-accent-soft` | `#EAF0FF` | Selected nav background |
| | `--fs-accent-strong` | `#284FBA` | Dark blue text on soft surfaces |
| Semantic | `--fs-success` | `#276345` | Ready, positive |
| | `--fs-warning` | `#79520B` | Attention |
| | `--fs-danger` | `#A3353C` | Errors, destructive |
| Charts | `--fs-chart-blue` | `#3567DB` | Primary series, champion |
| | `--fs-chart-teal` | `#79A8A3` | Secondary series |
| | `--fs-chart-yellow` | `#E7C96F` | Attention series |
| | `--fs-chart-rose` | `#E4A4AE` | Negative/risk |
| | `--fs-chart-neutral` | `#A4ABB7` | Baselines |
| Shapes | `--fs-radius-control` | `10px` | Inputs, buttons |
| | `--fs-radius-card` | `14px` | Cards, tables |
| | `--fs-radius-pill` | `999px` | Submit button, badges |

## Typography

- **Headings:** Manrope — page titles 28px/700, section titles 17px/600.
- **Body:** Inter — 14px/21px, sentence case.
- **Data:** `tabular-nums` for all numbers everywhere.
- **Labels:** 11-12px uppercase tracking-wider for column headers and KPI labels.

Avoid all-caps for headings. Use `tracking-tight` on large Manrope titles.

## Components (`frontend/src/design-system/`)

Import everything from `@/design-system`. shadcn primitives live in
`src/components/ui/` — do not edit them by hand.

### Layout
- **`AppShell`** — fixed sidebar + main canvas. Sidebar built from `lab/registry.ts`.
  Feature icons are per-kind (not all the same icon). Active nav = pale blue pill.
- **`FeaturePage`** — breadcrumb + 28px Manrope title + tab strip (underline active state).
  The optional `switcher` slot above the tabs switches between independent
  datasets on the same screen. Demand uses it for Morocco and Turin. Each
  view has its own Try it, Model card and About content.
  Every AI feature uses exactly this.
- **`Section`** — titled content block with 17px Manrope heading + muted description.
- **`Callout`** — info / warning / destructive inline note. Border-left accent, icon, title.

### Data display
- **`KpiCard`** — 28px Manrope value, 11px uppercase label. `accent` prop = blue tint.
- **`PredictionCard`** — dominant 36px value, AI badge and range bar. The default label is “90% range”. Pass `rangeLabel="Illustrative range"` for transferred bounds without local coverage validation, as in the Moroccan rental simulator.
  **Always use this to show any ML prediction — never a bare number.**
- **`MetricTable`** — custom table (not shadcn Table) with champion left-border accent.
- **`ModelCard`** + **`FactList`** — titled info card with divider rows.
- **`StatusBadge`** — 10px pill badge for status/kind/mode.
- **`DataSourceNote`** — dataset card with icon, name, licence, detail.

### Charts
- **`RangeLineChart`** — line + shaded band. Uses `--chart-1` for line, `--chart-band` for band.
- **`BarChartH`** — horizontal bars. Used for SHAP feature importances.
- **`ModelComparisonChart`** — four horizontal bar panels. Champion = `--fs-chart-blue`.

### Forms (custom fluid fields — `fields.tsx`)
Not shadcn defaults. Use `.fs-input`, `.fs-select`, `.fs-field-label` CSS classes from `globals.css`.

- **`SelectField`** — native `<select>` with custom chevron, same 40px height as number inputs.
- **`NumberField`** — number input with optional suffix inside the right edge.
- **`SubmitBar`** — graphite pill button (`rounded-full`, primary fill).

All form components bind to `react-hook-form` via `useFormContext()`.

### States
- **`LoadingState`** — staggered skeleton rows (no spinner).
- **`EmptyState`** — icon + title + hint, dashed border.
- **`ErrorState`** — red surface + message + retry button.

### format.ts
`formatMAD`, `formatKm`, `formatPercent`, `formatDate`, `formatNumber`.
**All numbers must pass through these — never format inline in components.**

## Rules

1. Feature screens compose design-system components. No page-specific styles.
2. A component needed by two features moves to the design system.
3. Numbers only via `format.ts`. Dates only via `formatDate`.
4. Blue (`--fs-accent`) is for selection, links, focus, AI context. NOT for primary buttons.
5. New generic component → add it here + show it on `/lab/design-system`.
6. Never hard-code a hex value in a component — always use `--fs-*` tokens.

## Sidebar navigation pattern

```
FleetSense  ←  brand wordmark (Manrope 15px/600)
  AI Intelligence  ←  section label (11px uppercase muted)
    Resale Value Predictor   [● ready]   ←  active = pale-blue pill
    Depreciation Explorer    [Soon]       ←  planned = muted + "Soon" label
  Reference
    Feature index
    Design system
```

Kind-specific icons (Lucide, 16px): `BrainCircuit` ML · `TrendingDown` stats ·
`Banknote` finance · `Shuffle` simulation · `Target` optimization · `Database` bigdata.

Selected item: `bg-[--fs-accent-soft] text-[--fs-accent-strong]`, icon = `text-[--fs-accent]`.

## Definition of done (any screen)

Same as `AGENTS.md` section 7, plus:
- All design tokens come from `--fs-*` variables.
- Numbers formatted via `format.ts`.
- Loading, empty, error states present.
- Mobile layout: sidebar collapses to drawer, one-column forms.
- Typecheck (`pnpm typecheck`) and lint (`pnpm lint`) pass.

### FleetSense identity and vehicle visuals

Use FleetLogo for branded navigation and FleetMark for compact headers. The browser icon uses the same navy, white and gold road mark. Dashboard base colors are navy and gold. Teal denotes agency operations, blue denotes administration and warm gold denotes customer trips.

VehicleVisual accepts a car and an optional authorized upload URL. Prefer the agency photo. On missing or broken images use the year-gated licensed model example then the stable 4×4 AI illustration sheet. Keep illustrative labels visible. Never claim that the generated vehicle depicts the individual registration. Storefront comparison, results, vehicle details and dashboard cards share this component.

## Dashboard simulations
FeaturePage renders the business explanation, optional view switcher and interactive calculator in the existing role shell. Keep model cards and training diagnostics in technical reports. Use the scenario registry for staff tools. No separate design system or Lab route is exposed.

### Copilot and catalog

Keep the source and consent text visible beside the Copilot question. Use a compact checkbox and separate the expandable filters from the question form. Keep the risk caveat visible when two investment scenarios produce the same selection.
