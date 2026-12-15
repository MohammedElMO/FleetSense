import type { ReactNode } from "react";
import { StatusBadge, type StatusBadgeVariant } from "@/design-system/components/status-badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

/**
 * Standard feature screen: breadcrumb + title + badges + three tabs.
 * Every AI feature uses this layout — do not add one-off wrappers.
 */
export function FeaturePage({
  title,
  description,
  badges,
  modelVersion,
  switcher,
  tryIt,
  modelCard,
  cardLabel = "Model card",
  about,
}: {
  title: string;
  description: string;
  badges: StatusBadgeVariant[];
  modelVersion?: string;
  switcher?: ReactNode;
  tryIt: ReactNode;
  modelCard: ReactNode;
  cardLabel?: string;
  about: ReactNode;
}) {
  return (
    <div className="max-w-[1440px]">
      {/* Page header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {badges.map((b) => (
              <StatusBadge key={b} variant={b} />
            ))}
          </div>
          <h1
            className="text-[28px] font-bold leading-tight tracking-tight text-[--fs-text]"
            style={{ fontFamily: "var(--fs-font-heading)" }}
          >
            {title}
          </h1>
          <p className="text-sm text-[--fs-text-secondary] max-w-xl leading-relaxed">
            {description}
          </p>
        </div>

        {modelVersion ? (
          <div className="shrink-0 rounded-lg border border-[--fs-border] bg-[--fs-surface] px-3 py-2 text-right">
            <p className="text-[10px] font-medium text-[--fs-text-muted] uppercase tracking-wider">
              Serving
            </p>
            <p className="mt-0.5 font-mono text-xs text-[--fs-text-secondary]">
              {modelVersion}
            </p>
          </div>
        ) : null}
      </div>

      {switcher}
      {/* Tabs */}
      <Tabs defaultValue="try">
        <TabsList
          className="h-auto rounded-none border-b border-[--fs-border] bg-transparent p-0 gap-0 w-full justify-start"
        >
          {(["try", "card", "about"] as const).map((val) => (
            <TabsTrigger
              key={val}
              value={val}
              className={[
                "relative h-10 rounded-none bg-transparent px-4 text-sm font-medium",
                "text-[--fs-text-muted] transition-colors",
                "hover:text-[--fs-text]",
                "data-[state=active]:text-[--fs-accent-strong]",
                "data-[state=active]:after:absolute data-[state=active]:after:bottom-0 data-[state=active]:after:left-0",
                "data-[state=active]:after:h-[2px] data-[state=active]:after:w-full",
                "data-[state=active]:after:bg-[--fs-accent] data-[state=active]:after:rounded-full",
                "data-[state=active]:shadow-none data-[state=active]:bg-transparent",
              ].join(" ")}
            >
              {val === "try" ? "Try it" : val === "card" ? cardLabel : "About"}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="try" className="mt-6">
          {tryIt}
        </TabsContent>
        <TabsContent value="card" className="mt-6">
          {modelCard}
        </TabsContent>
        <TabsContent value="about" className="mt-6">
          {about}
        </TabsContent>
      </Tabs>
    </div>
  );
}
