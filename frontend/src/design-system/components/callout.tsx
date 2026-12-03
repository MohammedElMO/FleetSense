import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle, Info, XCircle } from "lucide-react";
import type { ReactNode } from "react";

const ICONS = {
  info: <Info className="h-4 w-4" />,
  warning: <AlertTriangle className="h-4 w-4" />,
  destructive: <XCircle className="h-4 w-4" />,
} as const;

/** Highlighted note: warnings from the API, limits, explanations. */
export function Callout({
  variant = "info",
  title,
  children,
}: {
  variant?: keyof typeof ICONS;
  title?: string;
  children: ReactNode;
}) {
  return (
    <Alert variant={variant === "destructive" ? "destructive" : "default"}>
      {ICONS[variant]}
      {title ? <AlertTitle>{title}</AlertTitle> : null}
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}
