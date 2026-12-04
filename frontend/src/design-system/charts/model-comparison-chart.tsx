"use client";

import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

export interface SubmodelEntry {
  name: string;
  mae: number;
  mape: number;
  r2: number;
  groupkfold_mae: number;
  coverage: number;
  isChampion: boolean;
}

interface MetricChartProps {
  data: SubmodelEntry[];
  dataKey: keyof SubmodelEntry;
  label: string;
  unit?: string;
  lowerIsBetter?: boolean;
  formatValue?: (v: number) => string;
  config: ChartConfig;
}

function MetricBar({
  data,
  dataKey,
  label,
  unit = "",
  lowerIsBetter = true,
  formatValue = (v) => v.toFixed(0),
  config,
}: MetricChartProps) {
  const sorted = [...data].sort((a, b) =>
    lowerIsBetter
      ? (a[dataKey] as number) - (b[dataKey] as number)
      : (b[dataKey] as number) - (a[dataKey] as number),
  );

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <ChartContainer config={config} className="w-full" style={{ height: 160 }}>
        <BarChart
          data={sorted}
          layout="vertical"
          margin={{ top: 4, right: 48, bottom: 4, left: 8 }}
        >
          <CartesianGrid horizontal={false} strokeDasharray="3 3" />
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="name"
            tickLine={false}
            axisLine={false}
            width={120}
            tick={{ fontSize: 12 }}
            tickFormatter={(v: string) => (v.length > 18 ? `${v.slice(0, 16)}…` : v)}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                formatter={(value) => [
                  `${formatValue(Number(value))}${unit}`,
                  label,
                ]}
              />
            }
          />
          <Bar dataKey={dataKey as string} radius={4}>
            {sorted.map((entry) => (
              <Cell
                key={entry.name}
                fill={
                  entry.isChampion
                    ? "var(--fs-chart-blue)"
                    : "var(--fs-chart-neutral)"
                }
                opacity={entry.isChampion ? 1 : 0.6}
              />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>
    </div>
  );
}

const chartConfig = {
  value: { label: "Value", color: "var(--primary)" },
} satisfies ChartConfig;

/** Four-panel visual comparison of all submodels — champion highlighted in primary colour. */
export function ModelComparisonChart({ models }: { models: SubmodelEntry[] }) {
  if (!models || models.length === 0) return null;

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
      <MetricBar
        data={models}
        dataKey="mae"
        label="Test MAE (MAD) — lower is better"
        lowerIsBetter
        formatValue={(v) => Math.round(v).toLocaleString("fr-MA")}
        config={chartConfig}
      />
      <MetricBar
        data={models}
        dataKey="mape"
        label="Test MAPE — lower is better"
        unit="%"
        lowerIsBetter
        formatValue={(v) => (v * 100).toFixed(1)}
        config={chartConfig}
      />
      <MetricBar
        data={models}
        dataKey="r2"
        label="R² — higher is better"
        lowerIsBetter={false}
        formatValue={(v) => v.toFixed(3)}
        config={chartConfig}
      />
      <MetricBar
        data={models}
        dataKey="coverage"
        label="Interval coverage — target 90%"
        unit="%"
        lowerIsBetter={false}
        formatValue={(v) => (v * 100).toFixed(1)}
        config={chartConfig}
      />
    </div>
  );
}
