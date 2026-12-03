"use client";

import {
  Callout,
  PredictionCard,
  RangeLineChart,
  Section,
  type RangePoint,
} from "@/design-system";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatKm, formatMAD } from "@/design-system/format";
import type { ResaleResponse } from "../api";

/** Today's value + range, the resale curve with its band, and the curve table. */
export function ResaleResult({ result }: { result: ResaleResponse }) {
  const points: RangePoint[] = result.curve.map((p) => ({
    label: p.years_ahead === 0 ? "Today" : `+${p.years_ahead} y`,
    value: p.value,
    low: p.low,
    high: p.high,
  }));

  return (
    <div className="space-y-6">
      {result.warnings.length > 0 ? (
        <Callout variant="warning" title="Read this prediction with care">
          <ul className="list-disc pl-4">
            {result.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </Callout>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <PredictionCard
          title="Estimated value today"
          value={result.current.value}
          low={result.current.low}
          high={result.current.high}
          caption="90% prediction interval"
        />
      </div>

      <Section
        title="Resale curve"
        description="The same car, older and with more kilometres, year after year."
      >
        <RangeLineChart data={points} />
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Year</TableHead>
              <TableHead className="text-right">Age</TableHead>
              <TableHead className="text-right">Mileage</TableHead>
              <TableHead className="text-right">Value</TableHead>
              <TableHead className="text-right">Range</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.curve.map((p) => (
              <TableRow key={p.years_ahead}>
                <TableCell>{p.years_ahead === 0 ? "Today" : `+${p.years_ahead} year${p.years_ahead > 1 ? "s" : ""}`}</TableCell>
                <TableCell className="text-right tabular-nums">{p.age} y</TableCell>
                <TableCell className="text-right tabular-nums">{formatKm(p.km)}</TableCell>
                <TableCell className="text-right tabular-nums font-medium">
                  {formatMAD(p.value)}
                </TableCell>
                <TableCell className="text-right tabular-nums text-muted-foreground">
                  {formatMAD(p.low)} – {formatMAD(p.high)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>
    </div>
  );
}
