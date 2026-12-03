import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Section, StatusBadge } from "@/design-system";
import { labFeatures } from "@/lab/registry";

/** Feature index: one card per AI feature, straight from the registry. */
export default function LabPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Model Lab</h1>
        <p className="text-muted-foreground max-w-2xl">
          FleetSense answers one question: which vehicles should a Moroccan car-rental agency buy,
          within a budget, to maximize profit? Each feature below is a model or calculation with
          its own test screen.
        </p>
      </header>
      <Section>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {labFeatures.map((feature) => (
            <Link key={feature.id} href={feature.route}>
              <Card className="h-full transition-colors hover:border-primary/50">
                <CardHeader className="space-y-2">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-base flex-1">{feature.name}</CardTitle>
                    <StatusBadge variant={feature.status} />
                  </div>
                  <div className="flex gap-1.5">
                    <StatusBadge variant={feature.mode} />
                    <StatusBadge variant={feature.kind} />
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </Section>
    </div>
  );
}
