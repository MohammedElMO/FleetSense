/** Every number in the UI goes through these formatters. Never format inline. */

export function formatMAD(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  return `${new Intl.NumberFormat("fr-MA", { maximumFractionDigits: 0 }).format(
    Math.round(value),
  )} MAD`;
}

export function formatKm(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  return `${new Intl.NumberFormat("fr-MA", { maximumFractionDigits: 0 }).format(
    Math.round(value),
  )} km`;
}

export function formatPercent(value: number | null | undefined, digits = 1): string {
  if (value == null || Number.isNaN(value)) return "—";
  return `${(value * 100).toFixed(digits)} %`;
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-MA", { dateStyle: "medium" }).format(date);
}

export function formatNumber(value: number | null | undefined, digits = 0): string {
  if (value == null || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("fr-MA", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}
