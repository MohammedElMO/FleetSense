import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

export interface MetricRow {
  name: string;
  values: Record<string, string | number>;
  highlight?: boolean;
}

/** Comparison table of submodels; the champion row is highlighted. */
export function MetricTable({
  columns,
  rows,
  highlightLabel = "champion",
}: {
  columns: { key: string; label: string }[];
  rows: MetricRow[];
  highlightLabel?: string;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Model</TableHead>
          {columns.map((c) => (
            <TableHead key={c.key} className="text-right">
              {c.label}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow
            key={row.name}
            className={cn(row.highlight && "bg-primary/5 font-medium border-l-2 border-l-primary")}
          >
            <TableCell>
              {row.name}
              {row.highlight ? (
                <span className="ml-2 text-xs text-primary">({highlightLabel})</span>
              ) : null}
            </TableCell>
            {columns.map((c) => (
              <TableCell key={c.key} className="text-right tabular-nums">
                {row.values[c.key] ?? "—"}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
