"use client";

import {
  BarChartH,
  Callout,
  EmptyState,
  ErrorState,
  FactList,
  KpiCard,
  LoadingState,
  MetricTable,
  ModelCard,
  PredictionCard,
  RangeLineChart,
  Section,
  StatusBadge,
} from "@/design-system";
import { Button } from "@/components/ui/button";
import { formatDate, formatKm, formatMAD, formatPercent } from "@/design-system/format";

/** Living style guide: every design-system component, so teammates reuse them. */
export default function DesignSystemPage() {
  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Design system</h1>
        <p className="text-muted-foreground">
          Every shared component. Feature screens are built ONLY from these — see{" "}
          <code className="text-sm">frontend/src/design-system/</code> and{" "}
          <code className="text-sm">docs/design-system.md</code>.
        </p>
      </header>

      <Section title="Badges" description="StatusBadge: mode, status and kind of a feature.">
        <div className="flex flex-wrap gap-2">
          {(["active", "passive", "ready", "planned", "ml", "stats", "finance", "simulation", "optimization", "bigdata"] as const).map(
            (v) => (
              <StatusBadge key={v} variant={v} />
            ),
          )}
        </div>
      </Section>

      <Section title="Numbers" description="format.ts — the only way numbers are formatted.">
        <ModelCard title="Formatters">
          <FactList
            facts={[
              { label: "formatMAD(123456)", value: formatMAD(123456) },
              { label: "formatKm(85000)", value: formatKm(85000) },
              { label: "formatPercent(0.903)", value: formatPercent(0.903) },
              { label: "formatDate('2026-12-03')", value: formatDate("2026-12-03") },
            ]}
          />
        </ModelCard>
      </Section>

      <Section title="KPI & prediction">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <KpiCard label="Test MAE" value={formatMAD(18234)} hint="champion metric" />
          <KpiCard label="Coverage" value={formatPercent(0.903)} />
          <PredictionCard title="Estimated value today" value={132000} low={104000} high={167000} />
        </div>
      </Section>

      <Section title="Charts" description="RangeLineChart (line + range band) and BarChartH.">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <RangeLineChart
            data={[
              { label: "Today", value: 132000, low: 104000, high: 167000 },
              { label: "+1 y", value: 118000, low: 92000, high: 151000 },
              { label: "+2 y", value: 105000, low: 81000, high: 136000 },
              { label: "+3 y", value: 94000, low: 71000, high: 123000 },
            ]}
            height={260}
          />
          <BarChartH
            data={[
              { label: "cat__model", value: 21000 },
              { label: "num__age", value: 12000 },
              { label: "num__km", value: 8000 },
              { label: "cat__city", value: 3000 },
            ]}
            height={260}
          />
        </div>
      </Section>

      <Section title="Table" description="MetricTable highlights the champion row.">
        <MetricTable
          columns={[
            { key: "mae", label: "Test MAE" },
            { key: "r2", label: "R²" },
          ]}
          rows={[
            { name: "catboost", highlight: true, values: { mae: "18 234", r2: "0.81" } },
            { name: "lightgbm", values: { mae: "18 900", r2: "0.80" } },
            { name: "baseline_median", values: { mae: "24 080", r2: "0.57" } },
          ]}
        />
      </Section>

      <Section title="Callouts">
        <div className="space-y-3">
          <Callout variant="info" title="Info">Neutral explanation.</Callout>
          <Callout variant="warning" title="Warnings from the API go here">
            e.g. a make never seen in training.
          </Callout>
          <Callout variant="destructive" title="Something failed">API errors surface here.</Callout>
        </div>
      </Section>

      <Section title="States" description="Every async view has loading, empty and error states.">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <LoadingState rows={2} />
          <EmptyState title="Nothing yet" hint="Do something to fill this view." />
          <ErrorState message="The API did not answer." onRetry={() => {}} />
        </div>
      </Section>

      <Section title="Buttons">
        <div className="flex gap-2">
          <Button>Primary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructive</Button>
        </div>
      </Section>
    </div>
  );
}
