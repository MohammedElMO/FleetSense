import { AlertTriangle, Info, XCircle } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const STYLES = {
  info: {
    wrap: "border-[--fs-accent-soft] bg-[--fs-info-soft]",
    icon: <Info className="h-4 w-4 shrink-0 mt-0.5 text-[--fs-info]" />,
    title: "text-[--fs-info]",
  },
  warning: {
    wrap: "border-[--fs-warning-soft] bg-[--fs-warning-soft]",
    icon: <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[--fs-warning]" />,
    title: "text-[--fs-warning]",
  },
  destructive: {
    wrap: "border-[--fs-danger-soft] bg-[--fs-danger-soft]",
    icon: <XCircle className="h-4 w-4 shrink-0 mt-0.5 text-[--fs-danger]" />,
    title: "text-[--fs-danger]",
  },
} as const;

export function Callout({
  variant = "info",
  title,
  children,
  className,
}: {
  variant?: keyof typeof STYLES;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const s = STYLES[variant];
  return (
    <div
      className={cn(
        "flex gap-3 rounded-[var(--fs-radius-card)] border p-4 text-sm",
        s.wrap,
        className,
      )}
    >
      {s.icon}
      <div className="space-y-1 leading-relaxed">
        {title ? (
          <p className={cn("font-semibold text-[13px]", s.title)}>{title}</p>
        ) : null}
        <div className="text-[--fs-text-secondary]">{children}</div>
      </div>
    </div>
  );
}
