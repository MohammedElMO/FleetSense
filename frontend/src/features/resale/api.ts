"use client";

import { useMutation, useQuery } from "@tanstack/react-query";

import { api, isApiError } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";

export type ResaleRequest = components["schemas"]["ResaleRequest"];
export type ResaleResponse = components["schemas"]["ResaleResponse"];
export type ResaleOptions = components["schemas"]["ResaleOptions"];
export type ModelCard = components["schemas"]["ModelCardResponse"];

export async function unwrap<T>(promise: Promise<{ data?: T; error?: unknown }>): Promise<T> {
  const { data, error } = await promise;
  if (error !== undefined) {
    if (isApiError(error)) throw new Error(error.error.message);
    throw new Error("unexpected API error");
  }
  return data as T;
}

/** Dropdown values (makes, models per make, fuels, ...). */
export function useResaleOptions() {
  return useQuery({
    queryKey: ["resale", "options"],
    queryFn: () => unwrap<ResaleOptions>(api.GET("/api/ai/resale/options")),
  });
}

/** The champion's model card (metrics, comparison, SHAP, data stats). */
export function useResaleModelCard() {
  return useQuery({
    queryKey: ["resale", "model-card"],
    queryFn: () => unwrap<Record<string, unknown>>(api.GET("/api/ai/resale/model-card")),
  });
}

/** Estimate a car's value today and over the coming years. */
export function usePredictResale() {
  return useMutation({
    mutationFn: (car: ResaleRequest) =>
      unwrap<ResaleResponse>(api.POST("/api/ai/resale/predict", { body: car })),
  });
}
