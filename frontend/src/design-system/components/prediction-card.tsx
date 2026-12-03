import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { formatMAD } from "@/design-system/format";

/** A predicted value with its range — the way every prediction is shown. */
export function PredictionCard({
  title,
  value,
  low,
  high,
  caption,
}: {
  title: string;
  value: number;
  low: number;
  high: number;
  caption?: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        <div className="text-3xl font-bold tabular-nums text-primary">{formatMAD(value)}</div>
        <div className="text-sm text-muted-foreground tabular-nums">
          range {formatMAD(low)} – {formatMAD(high)}
        </div>
        {caption ? <p className="text-xs text-muted-foreground pt-2">{caption}</p> : null}
      </CardContent>
    </Card>
  );
}
