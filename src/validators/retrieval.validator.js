import { z } from "zod";

export const semanticSearchSchema = z.object({
  query: z
    .string()
    .trim()
    .min(3, "Query must contain at least 3 characters.")
    .max(2000, "Query cannot exceed 2000 characters."),

  documentId: z.string().optional(),
  limit: z.number().int().min(1).max(20).optional().default(5),
});
