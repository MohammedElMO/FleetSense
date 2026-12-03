"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatNumber } from "@/design-system/format";

const config = {
  importance: { label: "Importance", color: "var(--chart-2)" },
} satisfies ChartConfig;

export interface BarPoint {
  label: string;
  value: number;
}

/** Horizontal bars — feature importance, distributions. */
export function BarChartH({ data, height = 320 }: { data: BarPoint[]; height?: number }) {
  return (
    <ChartContainer config={config} className="w-full" style={{ height }}>
      <BarChart data={data} layout="vertical" margin={{ top: 8, right: 16, bottom: 8, left: 8 }}>
        <CartesianGrid horizontal={false} strokeDasharray="3 3" />
        <XAxis type="number" hide />
        <YAxis
          type="category"
          dataKey="label"
          tickLine={false}
          axisLine={false}
          width={180}
          tickFormatter={(v: string) => (v.length > 26 ? `${v.slice(0, 24)}…` : v)}
        />
        <ChartTooltip
          content={<ChartTooltipContent formatter={(value) => [formatNumber(Number(value), 3), "Importance"]} />}
        />
        <Bar dataKey="value" fill="var(--color-importance)" radius={4} />
      </BarChart>
    </ChartContainer>
  );
}
