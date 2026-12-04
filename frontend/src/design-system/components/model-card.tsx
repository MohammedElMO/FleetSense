import type { ReactNode } from "react";

export function ModelCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-[var(--fs-radius-card)] border border-[--fs-border] bg-[--fs-surface] shadow-[var(--fs-shadow-card)]">
      <div className="border-b border-[--fs-border] px-5 py-4">
        <h3
          className="text-[14px] font-semibold text-[--fs-text]"
          style={{ fontFamily: "var(--fs-font-heading)" }}
        >
          {title}
        </h3>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

export function FactList({ facts }: { facts: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="divide-y divide-[--fs-border]">
      {facts.map((f) => (
        <div
          key={f.label}
          className="flex items-center justify-between gap-6 py-2.5"
        >
          <dt className="text-[13px] text-[--fs-text-muted]">{f.label}</dt>
          <dd className="text-[13px] font-medium tabular-nums text-[--fs-text] text-right">
            {f.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
