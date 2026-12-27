import type { ReactNode } from "react";
import type { StatusBadgeVariant } from "@/design-system/components/status-badge";
export function FeaturePage({description,switcher,tryIt}: {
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
  return <div className="space-y-5"><p>{description}</p>{switcher}{tryIt}</div>;
}
