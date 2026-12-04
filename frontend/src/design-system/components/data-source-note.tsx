import { ExternalLink, Database } from "lucide-react";

/** Where the data behind a model comes from — always shown on the About tab. */
export function DataSourceNote({
  name,
  url,
  licence,
  detail,
}: {
  name: string;
  url: string;
  licence?: string;
  detail?: string;
}) {
  return (
    <div className="flex gap-3 rounded-[var(--fs-radius-card)] border border-[--fs-border] bg-[--fs-surface] p-4 shadow-[var(--fs-shadow-card)]">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[--fs-surface-subtle]">
        <Database className="h-4 w-4 text-[--fs-text-muted]" />
      </div>
      <div className="min-w-0">
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-sm font-semibold text-[--fs-accent-strong] hover:underline underline-offset-4"
        >
          {name}
          <ExternalLink className="h-3 w-3 shrink-0" />
        </a>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          {licence ? (
            <span className="text-[11px] font-medium text-[--fs-text-muted] bg-[--fs-surface-subtle] rounded-full px-2 py-0.5">
              {licence}
            </span>
          ) : null}
          {detail ? (
            <span className="text-[12px] text-[--fs-text-muted]">{detail}</span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
