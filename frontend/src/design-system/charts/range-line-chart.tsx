"use client";

import { Area, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatMAD } from "@/design-system/format";

const config = {
  value: { label: "Predicted value", color: "var(--chart-1)" },
  range: { label: "90% range", color: "var(--chart-band)" },
} satisfies ChartConfig;

export interface RangePoint {
  label: string;
  value: number;
  low: number;
  high: number;
}

/** Line + shaded prediction-range band — the standard "value over time" chart. */
export function RangeLineChart({ data, height = 320 }: { data: RangePoint[]; height?: number }) {
  const chartData = data.map((d) => ({ ...d, range: [d.low, d.high] as [number, number] }));
  return (
    <ChartContainer config={config} className="w-full" style={{ height }}>
      <ComposedChart data={chartData} margin={{ top: 8, right: 16, bottom: 8, left: 16 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={90}
          tickFormatter={(v: number) => new Intl.NumberFormat("fr-MA").format(v)}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              formatter={(value, name) => {
                if (name === "range" && Array.isArray(value)) {
                  return [`${formatMAD(value[0])} – ${formatMAD(value[1])}`, "90% range"];
                }
                return [formatMAD(Number(value)), "Predicted value"];
              }}
            />
          }
        />
        <ChartLegend content={<ChartLegendContent />} />
        <Area
          dataKey="range"
          stroke="none"
          fill="var(--color-range)"
          fillOpacity={1}
          isAnimationActive={false}
          legendType="none"
          tooltipType="none"
        />
        <Line
          type="monotone"
          dataKey="value"
          stroke="var(--color-value)"
          strokeWidth={2}
          dot={{ r: 3 }}
        />
      </ComposedChart>
    </ChartContainer>
  );
}
