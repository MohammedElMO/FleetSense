import { cn } from "@/lib/utils";

export interface MetricRow {
  name: string;
  values: Record<string, string | number>;
  highlight?: boolean;
}

/** Model comparison table — champion row gets an accent left-border + blue text. */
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
    <div className="w-full overflow-x-auto rounded-[var(--fs-radius-card)] border border-[--fs-border] bg-[--fs-surface] shadow-[var(--fs-shadow-card)]">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-[--fs-border] bg-[--fs-surface-subtle]">
            <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[--fs-text-muted]">
              Model
            </th>
            {columns.map((c) => (
              <th
                key={c.key}
                className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[--fs-text-muted]"
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.name}
              className={cn(
                "border-b border-[--fs-border] transition-colors last:border-0",
                row.highlight
                  ? "border-l-2 border-l-[--fs-accent] bg-[--fs-accent-soft]/20"
                  : "hover:bg-[--fs-surface-subtle]",
              )}
            >
              <td className="px-4 py-3 font-medium text-[--fs-text]">
                <span className={cn(row.highlight && "text-[--fs-accent-strong]")}>
                  {row.name}
                </span>
                {row.highlight ? (
                  <span className="ml-2 text-[10px] font-semibold text-[--fs-accent] bg-[--fs-accent-soft] rounded-full px-2 py-0.5">
                    {highlightLabel}
                  </span>
                ) : null}
              </td>
              {columns.map((c) => (
                <td
                  key={c.key}
                  className={cn(
                    "px-4 py-3 text-right tabular-nums",
                    row.highlight
                      ? "text-[--fs-text] font-semibold"
                      : "text-[--fs-text-secondary]",
                  )}
                >
                  {row.values[c.key] ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
