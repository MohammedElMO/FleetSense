import createClient from "openapi-fetch";

import type { paths } from "./schema";

/**
 * Typed client for the FleetSense AI API.
 * baseUrl "" = same origin: calls go through the Next.js proxy
 * (src/app/api/[...path]/route.ts), never directly to the Python API.
 */
import { sessionFetch } from "../session";

export const api = createClient<paths>({
  baseUrl: "",
  headers: { "X-FleetSense": "1" },
  fetch: sessionFetch,
});

export async function unwrap<T>(promise: Promise<{ data?: T; error?: unknown }>): Promise<T> {
  const { data, error } = await promise;
  if (error !== undefined) {
    if (isApiError(error)) throw new Error(error.error.message);
    throw new Error("Unexpected API error");
  }
  if (data === undefined) throw new Error("Empty API response");
  return data;
}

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
