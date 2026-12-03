import { ExternalLink } from "lucide-react";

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
    <p className="text-sm text-muted-foreground">
      Data source:{" "}
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
      >
        {name} <ExternalLink className="h-3 w-3" />
      </a>
      {licence ? ` (${licence})` : ""}
      {detail ? ` — ${detail}` : ""}
    </p>
  );
}
