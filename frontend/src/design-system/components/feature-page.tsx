import type { ReactNode } from "react";

import { StatusBadge, type StatusBadgeVariant } from "@/design-system/components/status-badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

/**
 * The standard feature screen: header (title, one-line purpose, badges,
 * model version) + the three tabs every feature has: Try it | Model card | About.
 */
export function FeaturePage({
  title,
  description,
  badges,
  modelVersion,
  tryIt,
  modelCard,
  about,
}: {
  title: string;
  description: string;
  badges: StatusBadgeVariant[];
  modelVersion?: string;
  tryIt: ReactNode;
  modelCard: ReactNode;
  about: ReactNode;
}) {
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {badges.map((b) => (
            <StatusBadge key={b} variant={b} />
          ))}
          {modelVersion ? (
            <span className="ml-auto text-xs text-muted-foreground font-mono">
              {modelVersion}
            </span>
          ) : null}
        </div>
        <p className="text-muted-foreground">{description}</p>
      </header>
      <Tabs defaultValue="try">
        <TabsList>
          <TabsTrigger value="try">Try it</TabsTrigger>
          <TabsTrigger value="card">Model card</TabsTrigger>
          <TabsTrigger value="about">About</TabsTrigger>
        </TabsList>
        <TabsContent value="try" className="pt-4">
          {tryIt}
        </TabsContent>
        <TabsContent value="card" className="pt-4">
          {modelCard}
        </TabsContent>
        <TabsContent value="about" className="pt-4">
          {about}
        </TabsContent>
      </Tabs>
    </div>
  );
}
