import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A titled block within a feature page. Consistent vertical rhythm. */
export function Section({
  title,
  description,
  children,
  className,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("space-y-4", className)}>
      {title ? (
        <div className="space-y-1">
          <h2
            className="text-[17px] font-semibold tracking-tight text-[--fs-text]"
            style={{ fontFamily: "var(--fs-font-heading)" }}
          >
            {title}
          </h2>
          {description ? (
            <p className="text-sm text-[--fs-text-muted] leading-relaxed">{description}</p>
          ) : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}
