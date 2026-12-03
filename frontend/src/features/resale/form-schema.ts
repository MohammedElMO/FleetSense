import { z } from "zod";

/** Validation of the "Try it" form — mirrors the API's ResaleRequest. */
export const resaleFormSchema = z.object({
  make: z.string().min(1, "Choose a make"),
  model: z.string().min(1, "Choose a model"),
  year: z.number().int().min(1980).max(2030),
  km: z.number().min(0).max(1_500_000),
  fuel: z.string().min(1, "Choose a fuel"),
  gearbox: z.string().min(1, "Choose a gearbox"),
  fiscal_hp: z.number().int().min(1).max(60),
  city: z.string().min(1, "Choose a city"),
  km_per_year: z.number().int().positive().max(200_000).optional(),
});

export type ResaleFormValues = z.infer<typeof resaleFormSchema>;
