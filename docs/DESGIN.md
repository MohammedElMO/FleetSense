# FleetSense — Product Design System & Redesign Brief

**Status:** Product design specification · v1.3  
**Audience:** Product designers and frontend engineers  
**Scope:** The complete existing FleetSense application, including its operational rental-management pages (where present), AI features, model lab and supporting screens.  
**Design direction:** Modern Automotive Intelligence — a high-contrast, automotive-first workspace with a restrained electric-blue secondary identity.

> Build a product people can operate all day, not a dashboard designed only to impress in screenshots. Every action must be understandable from its label, placement, visual hierarchy and interaction feedback. AI should make work easier without making the interface feel like a chatbot or an AI demo.

## 1. How to use this document

- Treat this file as the project-wide visual and interaction contract. Read it before creating or changing a screen.
- Inspect the existing repository, package manifest, routes, components, API contracts, model availability, localization and permissions first. Preserve existing working flows and business logic. Do not replace the application framework for aesthetic reasons.
- The references are **inspiration, not pixel-perfect requirements**. Translate the useful principles into a coherent FleetSense identity. Do not copy their brands, content, layout verbatim or use screenshot assets in production.
- Apply the same design system to all existing screens. New operational pages described here are proposed patterns, not a request to invent unavailable backend features.
- Accessibility, security, real data and business requirements take precedence over aesthetics.

## 2. Reference interpretation

| Reference | Borrow | Do not borrow |
|---|---|---|
| `image(1).webp` — current FleetSense | Existing model names, form groups, Try it / Model card / About concepts, independent AI navigation, prediction range and five-year projection | Tiny labels, clipped navigation, scattered form alignment, excess blank space, developer-centric emphasis on model version, generic empty box |
| `sidebardesign.webp` — operational control center | Light gray navigation and canvas, white cards, charcoal typography, soft pastel chart colors, clear nested navigation, compact operational hierarchy, understated shadows, generous spacing | Oversized KPIs on every page, copying another product's navigation or exact proportions |
| `inspiration.webp` — PrimeCruise | Clean automotive presentation, white surfaces and charcoal typography, intentional whitespace, editorial heading hierarchy, thoughtful vehicle imagery, polished controls and rounded surfaces | Gold branding, consumer booking hero, promotional banners, oversized marketing typography or decorative imagery in operational forms |

| `exmple.webp` — automotive rental marketplace | Bright white navigation and cards, neutral-gray canvas, strong graphite contrast, real vehicle photography, compact filters, crisp price hierarchy and selectively colored signals | Consumer-only distance/rating/favorite controls, shopping-first navigation, or copying its content and brand |

**Visual priority:** The new automotive reference (`exmple.webp`) sets the visual identity: clean white surfaces, a light neutral-gray workspace, near-black typography, strong contrast, and real vehicles as the visual focus. The control-center reference still guides sidebar grouping and operational data density. PrimeCruise remains inspiration for presentation and whitespace only. Google Workspace and Material-style controls inspire geometry, smooth interaction and clear feedback, not branding. FleetSense adds its own restrained electric blue to navigation selection, contextual intelligence and important interactive states. The result should feel like a modern automotive product, not a generic admin dashboard, consumer booking site or AI demo.

## 3. Experience principles

1. **Clarity before novelty.** A user should understand where they are, what is important and what to do next without documentation.
2. **One dominant action per task.** Use labels that describe outcomes: `Estimate resale value`, `Create reservation`, `Save vehicle`, not `Go`, `Submit` or `Run AI`.
3. **Quiet visual confidence, not visual emptiness.** Use crisp graphite hierarchy, purposeful electric-blue accents, real vehicle imagery and strong content composition. Layer a few well-designed surfaces rather than wrapping every element in a card. Prefer alignment, whitespace and typography over heavy borders and decoration.
4. **Smooth means responsive.** Predictable navigation, preserved form data, stable layouts, fast feedback and gentle transitions matter more than animations.
5. **Operational density, not clutter.** Support fast scanning and repetitive tasks. Keep common information visible and advanced technical details progressively disclosed.
6. **AI as a capability, not a theme.** Put insights where decisions happen, identify estimates as estimates, explain uncertainty and leave decisions with authorized staff.
7. **Consistency by construction.** Every page consumes the same tokens, primitives and patterns. Do not create a bespoke button, modal, table or color palette per feature.

## 4. Visual language and design tokens

### 4.1 Palette — graphite, white, gray and electric blue

Use light mode as the initial target. The palette is a proposed interpretation of the automotive reference, not exact sampled colors. White cards and an almost-white sidebar sit on a neutral-gray canvas; near-black headings and primary actions create strong contrast. Electric blue is the secondary brand color: selected navigation, links, selected controls, contextual AI and primary chart series. As a rough visual balance, aim for 80% light neutral surfaces, 15% graphite content and up to 5% blue emphasis (not literal pixel quotas). Keep other colors semantic or chart-specific. Avoid gold branding, gradients, neon AI effects, glassmorphism and decorative color flooding.
| Token | Hex | Purpose |
|---|---|---|
| `canvas` | `#F3F4F6` | Main application background |
| `sidebar` | `#FAFAFB` | Navigation background |
| `surface` | `#FFFFFF` | Cards, inputs, overlays |
| `surface-subtle` | `#F5F6F8` | Quiet inset surfaces and table hover |
| `surface-hover` | `#E9EBEF` | Neutral interactive hover |
| `border` | `#E2E4E8` | Decorative dividers, card outlines |
| `border-control` | `#858B94` | Control boundaries where needed for contrast |
| `text` | `#17191C` | Primary graphite text |
| `text-secondary` | `#454B54` | Supporting text |
| `text-muted` | `#656B73` | Metadata and placeholders |
| `primary` | `#17191C` | Main action (white text) |
| `primary-hover` | `#30343A` | Primary action hover |
| `primary-pressed` | `#0E1012` | Primary action pressed |
| `primary-soft` | `#EAF0FF` | Selected navigation, subtle emphasis |
| `primary-text` | `#284FBA` | Blue text on selected light-blue surfaces |
| `accent` | `#3567DB` | Secondary brand color, links, interactive states |
| `accent-strong` | `#284FBA` | Dark blue text, selected controls and links on light surfaces |
| `accent-soft` | `#EAF0FF` | Selected state and secondary action tint |
| `accent-hover` | `#203C8F` | Stronger blue on hover/press when appropriate |
| `focus` | `#3567DB` | Visible keyboard focus |
| `ai-soft` | `#EAF0FF` | Soft blue AI context surface |
| `ai-text` | `#284FBA` | Blue AI labels and insight icons |
| `success` / `success-soft` | `#276345` / `#EAF3EE` | Completed, available, positive status |
| `warning` / `warning-soft` | `#79520B` / `#FFF0D2` | Attention, uncertainty, delayed |
| `danger` / `danger-soft` | `#A3353C` / `#FBEAEC` | Errors, cancellations, irreversible actions |
| `info` / `info-soft` | `#284FBA` / `#EAF0FF` | Informational state |
| `chart-blue` | `#3567DB` | Primary chart series; use darker outline when needed |
| `chart-blue-soft` | `#D5E2FF` | Range fill or comparison with distinguishable stroke |
| `chart-teal` | `#79A8A3` | Secondary series |
| `chart-yellow` | `#E7C96F` | Attention series |
| `chart-rose` | `#E4A4AE` | Negative/risk series |
| `chart-neutral` | `#A4ABB7` | Baselines and neutral comparisons |

Use charcoal for the dominant workflow action (e.g. New reservation), and electric blue for secondary emphasis (e.g. Explain estimate, selected filters and active navigation). Blue scale: `#EAF0FF`, `#D5E2FF`, `#ADC5FA`, `#7298F2`, `#3567DB`, `#284FBA`, `#203C8F`. For selected rows use pale blue and dark-blue text/icons; neutral hover remains distinct from selection. Use blue consistently for links, checked controls and meaningful focus. Do not make every button blue or every AI card tinted. Keep white result cards with graphite amounts and selectively colored charts. Green, amber and red retain semantic meanings; use text, icons and labels in addition to color. Pastel chart fills must not be small text colors; use distinguishable strokes and labels. Verify WCAG 2.2 AA contrast for actual states (4.5:1 normal text, 3:1 large text and relevant non-text controls). This palette is not a blanket accessibility guarantee.

### 4.2 Typography

- Recommended: **Inter** for body, tables and forms, with **Manrope** as an optional heading family. If the repository already has a good sans-serif, prefer one family throughout over downloading two new fonts. Self-host licensed WOFF2 fonts where practical, with system sans-serif fallback. No decorative display fonts. Prefer a single clean geometric/humanist sans-serif with Google Workspace-like legibility; do not depend on proprietary Google Sans assets.
- Default text: 14px / 21px; secondary text: 13px / 19px; metadata: 12px / 17px; avoid 12px for main content.
- Page heading: 28–30px / 36px, weight 650–700; section title: 18–20px / 26px, weight 600; card title: 15–16px / 22px, weight 600.
- KPI value: 28–34px, weight 600–700, tabular numerals. Main prediction amount may reach 36px if the layout warrants it. Use `font-variant-numeric: tabular-nums` in comparable values and columns.
- Sentence case, restrained letter spacing, no all-caps headings. Short labels. Avoid low-contrast gray text and multiple font weights in a single sentence.

### 4.3 Spacing, shapes and motion tokens

```css
:root {
  --fs-canvas: #F3F4F6;
  --fs-sidebar: #FAFAFB;
  --fs-surface: #FFFFFF;
  --fs-surface-subtle: #F5F6F8;
  --fs-surface-hover: #E9EBEF;
  --fs-border: #E2E4E8;
  --fs-border-control: #858B94;
  --fs-text: #17191C;
  --fs-text-secondary: #454B54;
  --fs-text-muted: #656B73;
  --fs-primary: #17191C;
  --fs-primary-hover: #30343A;
  --fs-primary-pressed: #0E1012;
  --fs-primary-soft: #EAF0FF;
  --fs-primary-text: #284FBA;
  --fs-accent: #3567DB;
  --fs-accent-strong: #284FBA;
  --fs-accent-soft: #EAF0FF;
  --fs-accent-hover: #203C8F;
  --fs-focus: #3567DB;
  --fs-ai-soft: #EAF0FF;
  --fs-ai-text: #284FBA;
  --fs-success: #276345;
  --fs-success-soft: #EAF3EE;
  --fs-warning: #79520B;
  --fs-warning-soft: #FFF0D2;
  --fs-danger: #A3353C;
  --fs-danger-soft: #FBEAEC;
  --fs-info: #284FBA;
  --fs-info-soft: #EAF0FF;
  --fs-chart-blue: #3567DB;
  --fs-chart-blue-soft: #D5E2FF;
  --fs-chart-teal: #79A8A3;
  --fs-chart-yellow: #E7C96F;
  --fs-chart-rose: #E4A4AE;
  --fs-chart-neutral: #A4ABB7;
  --fs-font-body: Inter, system-ui, sans-serif;
  --fs-font-heading: Manrope, Inter, system-ui, sans-serif;
  --fs-space-1: 4px;
  --fs-space-2: 8px;
  --fs-space-3: 12px;
  --fs-space-4: 16px;
  --fs-space-5: 20px;
  --fs-space-6: 24px;
  --fs-space-8: 32px;
  --fs-space-10: 40px;
  --fs-space-12: 48px;
  --fs-radius-sm: 8px;
  --fs-radius-control: 12px;
  --fs-radius-card: 16px;
  --fs-radius-overlay: 20px;
  --fs-radius-pill: 999px;
  --fs-shadow-card: 0 1px 3px rgb(36 38 45 / 4%);
  --fs-shadow-overlay: 0 12px 32px rgb(36 38 45 / 12%);
  --fs-duration-fast: 120ms;
  --fs-duration-normal: 180ms;
  --fs-duration-panel: 220ms;
  --fs-ease: cubic-bezier(.2,.8,.2,1);
  --fs-control-height: 40px;
  --fs-sidebar-width: 264px;
  --fs-header-height: 64px;
}
```

- Cards: 20–24px padding; dense rows 12–16px. Main layout padding 24–32px desktop, 16px mobile. 16–24px between related cards; 32px between major sections.
- Inputs and standard buttons: 40px high; comfortable touch targets 44px on touch layouts; compact table controls may be 32px with adequate spacing and accessible hit areas.
- Cards use a subtle border or tiny shadow, not both aggressively. Use stronger shadow for floating menus/dialogs only. Use Google-inspired pill shapes for prominent action buttons, segmented controls and filter chips; use 12px radii for text fields and ordinary controls, and 16px for cards. Avoid forcing pill shapes onto tables, large panels or all nested surfaces.
- Animate opacity, background color and small transforms only where useful. No cascading entry animations, wobble, gratuitous count-up, looping AI sparkles or animated gradients. Honor `prefers-reduced-motion`; retain all functional feedback.

## 5. Application shell and navigation

The control-center reference informs the shell structure; the new automotive reference informs the brighter white sidebar, light gray workspace, white cards and crisp graphite contrast. The secondary blue brings clear visual orientation without coloring the entire shell. Build a consistent shell with a fixed-width or collapsible sidebar, quiet top bar and main workspace. Avoid placing navigation inside each feature's content.

### 5.1 Sidebar

- Expanded width 256–280px (default 264px); collapsed rail about 64px with labeled tooltips; mobile uses a dismissible drawer with focus management.
- Brand row: FleetSense wordmark and simple logo; optional agency switcher only if supported. `Model Lab` can appear as a secondary workspace label rather than dominate branding.
- Use 18–20px Lucide-style line icons; consistent stroke weight. Row height 38–42px, horizontal padding 12px, 4px gaps, 12px radius.
- Group navigation with small muted sentence-case headings. Active item uses `primary-soft` pale blue with `primary-text` dark-blue icon/text, medium weight and current-page semantics; neutral hover remains visually different from the selected state. Use this same selection pattern on white and gray surfaces. Prefer rounded, Google-style navigation items over heavy borders or a strong left indicator. The sidebar and canvas must feel like two surfaces of the same product, not different themes.
- Keep feature names readable. Allow wrapping or a suitable expanded width; tooltips are a fallback, not a substitute for readable labels. Hide status badges when collapsed. For planned features show muted `Planned` only where useful; no clickable fake functionality. Preserve active routes and expansion during navigation.
- Sidebar can scroll independently; bottom area holds settings/account when available. No unnecessary search command palette unless it solves real navigation needs.

Proposed grouping (adapt to real routes; do not add unimplemented business modules):

```text
FleetSense                         [collapse]

Workspace
  Overview
  Reservations
  Fleet
  Customers
  Maintenance

AI intelligence
  Resale value predictor
  Depreciation explorer
  Rental price estimator
  Demand forecaster
  Car profitability card
  Risk simulator
  Fleet optimizer
  Market pulse

System / reference (if relevant)
  Data platform monitor
  Design system
  Settings
```

Keep existing AI feature names and destinations unless there is an explicit copy improvement or product decision. If this is currently only a Model Lab, keep the AI group and reference/system routes and do not introduce placeholder operational routes. A grouped, collapsible AI area must remain easy to discover; it is a first-class capability, not a separate visual product.

### 5.2 Header and main canvas

- Header includes breadcrumb/context on the left; agency/location switcher, date range or profile only if applicable. Avoid a second page title or duplicate primary action.
- Main page header: title, one concise sentence describing value, then primary action right-aligned where applicable. Context metadata and model details should not compete with this hierarchy.
- Use 12-column responsive grid with 24px gutters; main content max width around 1440–1600px on large monitors, with full-width table exceptions. Fill the available space intentionally rather than centering tiny forms on a huge canvas.
- Main overview: a compact operational summary, useful work queue, and optionally one focused trend chart. Use a compact vehicle availability strip with real vehicle thumbnails where supported; a small automotive visual can enhance a relevant empty state. Do not turn the workspace into a marketing landing page.
- For ordinary pages, use consistent `PageHeader`, `SectionHeader`, `Toolbar`, `ContentGrid`, `EmptyState` and `PageActions` patterns.

## 6. Action hierarchy and interaction grammar

A button should be predictable without needing an icon legend. Combine position, text, emphasis and surrounding context; color is supplementary.

| Variant | Visual | Placement and use |
|---|---|---|
| Primary | Solid near-black/charcoal, white text; rounded pill silhouette | One dominant task in page/section/form; top right for list creation, bottom right or natural end for form completion |
| Secondary | White or light-gray surface, dark text, thin border; rounded silhouette | Alternative next to primary; edit, compare, export where relevant |
| Ghost | Transparent, neutral text, hover tint | Filters, small toolbar actions, close/back, low-priority controls |
| Link | Dark-blue text, recognizable underline or link treatment | Navigation, view details, contextual help; use links for actual navigation |
| Destructive | Red text or solid red only in final confirmation | Cancel reservation/delete record if supported; isolate from ordinary actions, state consequences |
| AI action | Same primary/secondary system; soft-blue contextual variant with dark-blue text and optional small sparkle/trend icon and explicit verb | Near the data it acts on; e.g. `Estimate resale value`, `Forecast demand`, `Explain estimate` |
| Icon only | Neutral 32–40px control with accessible name and tooltip | Familiar repeat actions: close, overflow, expand; never for ambiguous business actions |

- For a form footer: `Cancel` / `Reset` on the secondary side and primary completion on the trailing side. No reset unless useful; warn when it would discard edits. Keep actions in the same order across screens and localize direction if needed.
- Table actions: visible high-frequency action where warranted; overflow for less common operations; clicking vehicle name may open details, but do not make an entire row compete with nested controls. Bulk actions only appear when selection exists.
- Modal: explicit title, plain-language consequence, secondary cancel, final primary/destructive confirmation. Prevent duplicate submission; preserve user input on retry.
- Buttons have default, hover, active, focus-visible, loading and disabled states. Loading replaces label with a contextual verb such as `Estimating…` without resizing the control. Disabled state must not be a dead end: explain missing prerequisites near the control.
- A change of state must be communicated: selected filters, expanded navigation, saved state, error with recovery. Do not rely on a toast for an error that requires action. Use a toast for brief success, not for critical information.

## 7. Reusable UI component contract

Use accessible headless primitives for interaction semantics and compose FleetSense components on top. Simple static elements can use semantic HTML/CSS; do not create unnecessary abstractions. Components should expose intentional variants, not arbitrary per-page styling overrides.

| Layer | Components/patterns |
|---|---|
| Primitives | Button, IconButton, Input, NumberInput, Select, Combobox, Checkbox, RadioGroup, Switch, Textarea, Tabs, Tooltip, Popover, DropdownMenu, Dialog, Drawer, Badge, Separator, Skeleton, Toast |
| Composites | Field (label/help/error), CurrencyInput, MileageInput, DatePicker, DateRangePicker, SearchInput, FilterBar, DataTable, Pagination, VehicleIdentity, StatusBadge, StatCard, ChartCard, EmptyState, ErrorState |
| Application | AppShell, Sidebar, NavGroup, NavItem, PageHeader, SectionHeader, PageActions, FormSection, DetailPanel, ActivityList, WorkQueue |
| Intelligence | AIAction, AIInsight, ModelStatus, PredictionRange, EstimateSummary, ProjectionChart, AssumptionsPanel, ExplanationPanel, ModelMetadata, StaleResultNotice |

- Centralize styling/variants, class merging, keyboard behavior and loading patterns. Never create parallel `AiButton`, `BlueButton`, `PredictorButton` copies when one shared Button with variants suffices.
- Inputs: persistent visible labels, optional indicators, suffixes like `km` and `CV` aligned inside control, helper text below, error directly below and associated with the input. Placeholder is not the label.
- Tables: stable header, alignment, tabular numeric values, text left and numeric right, sorting indicator, meaningful empty/loading/error, sticky header only when it helps, no heavy full-grid borders. Maintain horizontal scrolling for complex tables, rather than clipping columns.
- Dropdowns use accessible keyboard selection, search for long lists, clear selected state, no forced custom scrollbar. Dependent selections (make/model) reset only invalid values and communicate what changed.
- Cards should communicate purpose via header and content; avoid every field and every KPI being separately boxed. Use skeletons that match final dimensions.
- Add a shared component preview or Storybook if useful. Show all variants and edge states; use it as a visual regression target.

### 7.1 Google-inspired component styling (custom FleetSense identity)

Use the interaction quality of Google Workspace and Material-style components as a reference, not their exact visual implementation. Build these patterns with the existing framework and customizable headless primitives, not by imposing an entire third-party theme.

| Component | FleetSense treatment |
|---|---|
| Primary button | 40–44px high; pill radius; graphite fill, white label, 18px optional icon, comfortable 16–20px horizontal padding. |
| Secondary button | Outlined or soft-gray pill; graphite text; no heavy shadow. |
| Icon button | Circular 40px target, transparent resting state, soft neutral hover/pressed state, visible keyboard focus and accessible name. |
| Search | Rounded field with leading search icon and contextual clear button when populated; quiet light-gray surface. |
| Text / number field | 12px radius, quiet outline, visible label, stable helper/error area; stronger outline on focus without shifting layout. |
| Select / combobox | Same field geometry, clear chevron and selected value; floating rounded menu with subtle elevation, keyboard navigation and checked selected row. |
| Tabs / segmented control | Rounded neutral track or simple text tabs; selected segment in pale blue with dark-blue text; never use several competing selection styles. |
| Filter chips | Compact rounded pills; selected state in pale blue with dark-blue text and checkmark or explicit label; dismiss icon only when removal is supported. |
| Checkbox / radio / switch | Consistent geometry, blue selected indicator, visible state and focus; accessible label and touch target. |
| Menu / popover | 16px radius, restrained elevation, grouped actions, consistent icon/text alignment and quiet state layers. |
| Dialog / drawer | 20px corners where appropriate, clear title and actions, calm overlay, predictable dismissal and focus restoration. |
| Card / table | White surfaces, gentle outlines, readable spacing and subtle hover. Never round every internal row or cell. |

- Use quiet state layers (neutral gray hover, slightly deeper pressed tint) rather than large shadows, flashing effects, heavy outlines or movement. Preserve high-contrast focus and non-color state indicators.
- Favor concise sentence-case labels, consistent 18–20px icons, aligned baselines, and a single rhythm for control height, padding and grouping.
- AI actions follow exactly the same component geometry and feedback. Use the soft-blue surface, dark-blue text and an explicit label such as `Explain estimate` to distinguish contextual intelligence; use graphite primary buttons for the main AI task. Do not use a separate AI theme.
- Maintain one shared component API with token-backed variants; styling must remain reusable across screens. Do not import proprietary Google components or brand assets to achieve this look.

## 8. AI features integrated into everyday work

### 8.1 Design pattern

- Dedicated AI pages remain in the sidebar for discovery, but contextual entry points belong in existing operational screens too: vehicle detail → resale estimate; reservation pricing → suggested rate; fleet overview → demand forecast or optimization. Add these only if supported by the current product/data/permissions.
- Prefer a small inline insight card, related-action link, or right-side detail panel to a large chat widget. Reserve conversational interfaces for genuinely conversational tasks.
- Use one consistent subtle AI marker (`AI estimate` or `Forecast`) with a small icon where it clarifies provenance. Do not label all UI as AI. Use the same graphite/gray/electric-blue color system, not a separate purple aesthetic. Distinguish contextual AI with a soft-blue state, explicit label and small icon; use the same blue for non-AI interactions too.
- Keep prediction output distinct from observed values and manually entered business data. Never silently replace a rental price, vehicle valuation or operational decision with a model output. Show `Apply suggestion` only if supported, with preview, authorization and confirmation where consequential.
- Show sources or evidence, data freshness, assumptions and limitations when provided. If explanations, confidence, training coverage or model metrics are unavailable, label them unavailable; do not fabricate them. Do not imply a prediction interval is a guarantee or call it confidence unless its statistical meaning is known.
- Make model state explicit: ready, loading, unavailable, stale, insufficient data, failed. Planned capabilities should be discoverable only if meaningful and cannot produce fake results.
- Keep technical details (model version, algorithm, metrics) in Model card/About or collapsible metadata; show user-relevant limitations near results. Respect existing permissions and do not expose internal model details to unauthorized users.

### 8.2 Interaction states

| State | User-facing behavior |
|---|---|
| Initial | Show what inputs are needed and what output the model produces; no fake values |
| Ready to run | Primary estimate action available when required inputs are valid |
| Running | Preserve form and result layout; contextual loading label and quiet skeleton/progress, no invented percentage |
| Success | Present result and range with units, time context, assumptions and next relevant action |
| Inputs changed | Keep last result clearly labeled as stale with an explicit `Update estimate` action; do not show old results as current |
| Low coverage | Explain limitation if backend supplies evidence; avoid false precision and suggest a useful next step |
| No result / failed | Inline actionable explanation and retry, keep inputs intact |
| Unavailable | Explain model not ready or unavailable; do not simulate success |

## 9. Reference screen — Resale Value Predictor

Use this page to establish the design language before migrating others. The current screen has Identity, Technical and Market fields, a Try it / Model card / About navigation and an empty prediction area. Preserve those capabilities and the range-based contract; improve hierarchy, grouping, spacing and result presentation.

### 9.1 Layout and hierarchy

```text
AI intelligence / Resale value predictor

Resale value predictor                          [Model details] (optional)
Estimate what a vehicle could sell for today and over the next five years.
[ Try it ] [ Model card ] [ About ]

┌─ Vehicle details (5 cols) ──────┐  ┌─ Estimated resale value (7 cols) ──────────┐
│ Vehicle identity              │  │ Current estimate                            │
│ Make          Model           │  │ [range, not bare point estimate]             │
│ Registration  Mileage      km │  │ Market context • generated time, if known     │
│                               │  │                                             │
│ Technical details             │  │ 5-year projection                           │
│ Fuel          Transmission    │  │ [line and uncertainty band if supplied]       │
│ Fiscal power               CV │  │                                             │
│                               │  │ Selected horizon / accessible values         │
│ Market and usage              │  │ Assumptions and limitations                  │
│ City          Annual km       │  │ [View model details]                         │
│ [Reset if needed] [Estimate]  │  │                                             │
└───────────────────────────────┘  └─────────────────────────────────────────────┘
```

- Desktop: approximately 5/7 grid split with 24px gap; on narrower screens use 1 column with form followed by results. Keep result area aligned with form top; optionally use sticky result panel on tall desktop screens only when it remains fully reachable and does not cause scroll traps.
- Form card with three clear groups, section spacing and two-column controls where room allows. Align labels and control heights. Use `First registration year`, `Current mileage`, `Annual mileage` instead of terse ambiguous wording. If `Gearbox` is existing localized terminology, keep it or use `Transmission` consistently. Preserve valid model inputs and existing unit conventions.
- Make/model: searchable dependent selections. Registration year and mileage: numeric/appropriate input mode, clear format and realistic backend-supported validation (do not invent hard limits). Fuel, gearbox, fiscal power, city: consistent controls. Annual mileage: default remains 30,000 km if current application behavior, visible editable assumption for projections.
- Put the `Estimate resale value` action at the end of the form. Do not put a duplicate main action in the page header. On first visit show a compact empty state in results with one sentence on what will appear and a subtle line icon; not a large dashed empty rectangle or disabled-looking chart. On mobile after success, offer a clear jump to results without forcibly stealing focus.
- Existing `Try it`, `Model card`, `About` tabs remain if routes/content exist. Do not duplicate Model card in a header button unless it serves a clear navigation shortcut. Place a model readiness status only if useful; raw version string moves into metadata.

### 9.2 Result presentation

1. **Estimated resale value today:** use the actual returned lower/upper range as the dominant value. A point estimate may be secondary only if returned and clearly labeled. Use appropriate market currency; for Morocco, `MAD` or `DH` consistently according to locale and current product configuration.
2. **5-year projection:** readable line chart with actual values and a range band when provided. Label axes and currency, use muted gridlines, accessible tooltip and a compact year-by-year table or list. Do not invent missing horizons/bounds or present scenario extrapolations as guaranteed forecasts. Keep dates and relative year labels understandable.
3. **Assumptions:** registration year, current and annual mileage, market/city and other inputs relevant to the projection. Provide `Edit assumptions` if it returns focus to the relevant form, not a dead button.
4. **Interpretation:** a short factual summary derived from model output (e.g. estimated difference between today and a chosen year), using consistent rounding. Explain unavailable inputs/uncertainty. No fabricated comparable sales or AI-generated rationales masquerading as model explanations.
5. **Next actions:** `View model details` if available; `Save estimate` / `Compare scenarios` / `Export` only if existing backend or explicitly approved implementation supports them. Do not build fake action buttons for visual balance.

### 9.3 Example of visual tone (illustrative fixture only)

```text
Estimated resale value today
145,000 – 162,000 MAD     AI estimate
Based on the selected vehicle and market inputs.

5-year projection
[electric-blue line + pale blue range band, if the API supplies one]

Assumptions
Annual mileage: 30,000 km · Market: selected city
```

The numbers are fictional for design review and must never be used as fallback predictions or production data.

## 10. Extend the system across the product

For modules that already exist, use these patterns and map to real data. Where a page is planned, apply the pattern when the capability is built rather than faking its behavior.

| Area | Preferred layout | AI integration when available |
|---|---|---|
| Overview | Compact KPIs, work queue, focused trend and upcoming reservations | Small contextual forecast/insight with relevant action |
| Fleet | Search/filter toolbar, vehicle card grid and/or data table where supported, vehicle detail drawer/page | Resale estimate, depreciation or profitability near vehicle economics |
| Reservations | List/calendar toggle if supported, clear dates and statuses, creation form | Suggested price or demand context near rental terms |
| Vehicle details | Identity, image if available, status, rental/maintenance data | Dedicated estimate/projection panel, not intrusive chat |
| Depreciation explorer | Scenario controls and projection, comparable assumptions | Range and horizon labels |
| Rental price estimator | Vehicle/period inputs, estimated rate and context | Explicit AI estimate with unit/day and uncertainty |
| Demand forecaster | Scope and horizon filters, forecast vs observed series | Distinct line styles, known limitations |
| Car profitability card | Revenue/cost breakdown and readable key values | Label assumptions and projected vs realized results |
| Risk simulator | Scenario form, result summary, explanation and limitations | No unsupported risk probability; human review |
| Fleet optimizer | Current state and proposed alternatives, differences | Preview and explicit approval; no autonomous destructive changes |
| Market pulse | Compact trend summaries, filter and evidence | Source/date and freshness if available |
| Data platform monitor | Data freshness, jobs, health and errors | Technical model metadata belongs here or Model card, not everywhere |
| Design system | Component catalog and token examples | Reusable visual states for all AI patterns |

Charts are for decisions, not decoration. Use one clear question per chart, consistent legend semantics, readable axes and accessible data equivalents. Avoid 3D/pie clutter, overly colorful dashboards and charts with no real data. Use tables when exact comparison matters more than trend shape.

### 10.1 Automotive character without clutter

- **Fleet browsing:** prefer a polished vehicle card grid when visual identification helps, with a compact list/table option for high-volume operations if supported. Use real, authorized vehicle photographs on a consistent 16:9 or 3:2 frame, neutral background, no unnecessary gradients, and `object-fit: contain` for isolated vehicle imagery. Maintain stable image dimensions and accessible text alternatives. Use a simple vehicle silhouette if a photo is missing; never substitute an unrelated model.
- **Card hierarchy:** image first, make/model and registration second, compact specifications (transmission, fuel, mileage), availability with a labeled semantic indicator, then daily rate in strong graphite typography when relevant. Put the frequent action (e.g. View vehicle) at a predictable location; secondary actions use overflow only when needed. Avoid marketplace-specific distance, ratings and favorites unless the agency workflow actually uses them.
- **Operational filtering:** a compact toolbar or optional filter rail with brand/model, availability, price and transmission when supported. Selected filters are blue; unselected filters remain white/gray. Show result count and reset filters near each other. Keep the AI sidebar independent from contextual fleet filters.
- **Dashboard:** use a few strong numbers, real availability/work queues and a targeted chart, rather than a wall of identical gray cards. A horizontal fleet preview can add automotive character without decorative stock photos or large hero banners.
- **AI screens:** show a small vehicle identity preview when useful and actual vehicle information is available. Keep main prediction values in graphite; use blue for the forecast line, range and explain/compare affordances. No generic illustration competing with a form or chart.
- **Density and movement:** give cards and sections a distinct visual rhythm (strong headings, clear alignment, 16–24px gaps). Use 120–180ms hover/state transitions and a subtle image/card hover only on interactive cards. No bouncing, excessive rounding, large shadows or ornament. Never hide operational information just to make a screenshot look cleaner.

## 11. Technical implementation — choose libraries with purpose

**First inspect the existing stack.** Reuse mature libraries already present if they meet these goals. Do not install every suggested dependency. Check framework and package compatibility, licensing, bundle size, SSR behavior and accessibility. Add a library only when it reduces real complexity or improves behavior. No parallel headless libraries for the same primitive unless a documented gap demands it.

| Concern | Recommended option | Notes / alternatives |
|---|---|---|
| Headless UI (React) | [Base UI](https://base-ui.com/react/overview/quick-start), `@base-ui/react` | Preferred when starting or refactoring React primitives: unstyled, flexible, accessible interaction foundations; own the styling. Radix UI or Headless UI are reasonable if already in use. |
| Headless UI (Vue) | [Reka UI](https://reka-ui.com/) or [Headless UI](https://headlessui.com/) Vue | Base UI is React-specific; do not introduce React to a Vue app. Use framework-native equivalents. |
| Styling | CSS variables + existing Tailwind or CSS Modules | Semantic tokens as source of truth; do not hard-code hex colors in feature code. Tailwind is optional, not a framework mandate. |
| Variants | `class-variance-authority` or existing variant utility | Standardized Button/Badge/Input sizes and variants; `clsx`/`tailwind-merge` only where useful. |
| Icons | [Lucide](https://lucide.dev/) framework package | One consistent icon set, no mixing emoji or filled icons for everyday actions. |
| Tables | [TanStack Table](https://tanstack.com/table/latest) | Headless sorting/filtering/pagination/selection; integrate with existing server-side paging and filtering. |
| Charts | [Recharts](https://recharts.org/) for React; [Apache ECharts](https://echarts.apache.org/) or existing charting library where appropriate | Choose based on uncertainty bands, tooltips, responsive rendering and accessible data alternatives. Do not use both by default. |
| Dates | Native `Intl.DateTimeFormat`; [date-fns](https://date-fns.org/) for date arithmetic | Use explicit locale/time zone when required; React DayPicker or framework-native calendar for custom pickers if needed. |
| Numbers/currency | Native `Intl.NumberFormat` | Central formatter for money, %, km, CV; preserve raw numeric data for computation. |
| Forms | React Hook Form + Zod, or existing framework-native forms/schema solution | Reuse API/domain validation. Do not duplicate competing schema rules. |
| Server state | Existing query solution or TanStack Query | Preserve caching, stale state, request cancellation and correct query keys. Do not introduce global state for local UI. |
| Motion | CSS transitions first | Add Motion or framework-native transitions only for a proven need. |
| Testing | Playwright + existing unit/component tests, axe-core where useful | Keyboard, responsive, real flow, accessibility and screenshot regressions. |
| Component documentation | Storybook or existing internal design-system route | Optional when component growth justifies it. |

Keep business logic and model calls out of visual primitives. Shared UI must not import feature modules. Centralize formatting and store canonical numeric/date values separately from display strings; respect configured agency locale, currency and time zone, and distinguish date-only values from pickup/dropoff instants. Use native HTML controls when they are sufficient. A headless primitive is not a substitute for application-level accessibility testing. Base UI provides interaction foundations, not a ready-made FleetSense design: wrap it with owned components and tokens.

## 12. Responsive behavior, accessibility and performance

| Width (guideline) | Behavior |
|---|---|
| 1440px+ | Expanded sidebar, comfortable spacing, split detail layouts |
| 1024–1439px | Sidebar remains usable/collapsible; reduce grid columns where needed |
| 768–1023px | Collapsed rail or drawer; one/two column content as appropriate |
| <768px | Drawer navigation, one-column forms, touch-friendly actions, scrollable tables |

- Test at 1920, 1440, 1280, 1024, 768, 390 and 320px; avoid page-level horizontal overflow at small widths, except bounded data-table scrolling. At 200% zoom, core operations must remain usable.
- Use visible keyboard focus, logical tab order, proper headings and landmark regions, accessible form labels, clear invalid states and live regions for meaningful async updates. Focus traps only in modal contexts and restore focus after closing. Tooltips must not contain essential information unavailable to keyboard/touch users.
- Use meaningful icons and text together for status. Check contrast for all states including placeholder, navigation selected, danger, charts and focus rings. Test reduced motion. Do not claim accessibility compliance without actual testing.
- Lazy-load expensive charts/routes where appropriate. Prevent loading layout shifts; preserve scroll and filters across normal navigation when feasible. Debounce only expensive queries; cancel/ignore out-of-order responses so stale predictions cannot overwrite newer ones.
- No production user/customer data in screenshots, stories or logs. Preserve authorization and agency boundaries. Avoid unsafe automatic model actions. Keep errors helpful without exposing sensitive internals.

## 13. Definition of done — apply to every screen

- [ ] The page has an obvious purpose, a meaningful heading and a clear primary action when relevant.
- [ ] Visual identity follows shared tokens; no new page-specific hex palette, unrelated fonts or repeated bespoke components.
- [ ] Navigation is readable, predictable, responsive and correctly marks current location.
- [ ] Actions use consistent wording, placement, hierarchy and real functionality. No misleading placeholders or ornamental controls.
- [ ] All relevant loading, empty, disabled, success, error, stale and long-content states are designed and tested.
- [ ] Forms have labels, units, validation, keyboard support and preserve entered values on failed requests.
- [ ] Data uses locale-aware formatting; dates and money are unambiguous; table and chart information is accessible.
- [ ] AI outputs are clearly identified, show supported uncertainty/assumptions, and do not fabricate data or override staff decisions.
- [ ] Desktop/mobile layouts, focus, reduced motion and contrast are checked; record any unresolved issues.
- [ ] Existing routes, model APIs, authorization and user workflows still work; no fake operational data introduced.
- [ ] New dependencies and deviations are justified; shared components and the design-system showcase are updated.
- [ ] Representative viewport screenshots and actual test outcomes confirm the interface works as designed.
