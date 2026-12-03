import createClient from "openapi-fetch";

import type { paths } from "./schema";

/**
 * Typed client for the FleetSense AI API.
 * baseUrl "" = same origin: calls go through the Next.js proxy
 * (src/app/api/[...path]/route.ts), never directly to the Python API.
 */
export const api = createClient<paths>({ baseUrl: "" });

export interface ApiError {
  error: { code: string; message: string; details?: unknown };
}

export function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof (value as ApiError).error?.message === "string"
  );
}
