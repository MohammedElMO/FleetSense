import type { ReactNode } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/** Free-form model card section (facts about the served model). */
export function ModelCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export function FactList({ facts }: { facts: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
      {facts.map((f) => (
        <div key={f.label} className="flex justify-between gap-4 border-b border-dashed py-1">
          <dt className="text-sm text-muted-foreground">{f.label}</dt>
          <dd className="text-sm font-medium tabular-nums text-right">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}
