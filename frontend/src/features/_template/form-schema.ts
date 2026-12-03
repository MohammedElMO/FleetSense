import { z } from "zod";

// The zod schema of your "Try it" form. Mirror the API request schema.
export const templateFormSchema = z.object({
  example: z.string().min(1),
});

export type TemplateFormValues = z.infer<typeof templateFormSchema>;
