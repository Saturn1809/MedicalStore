import { z } from "zod";
import { safeSearchQuerySchema } from "../../utils/validation";

export const storeSlugParamSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(1)
      .max(80)
      .regex(/^[a-z0-9-]+$/, "Invalid store slug"),
  })
  .strict();

export const publicMedicinesQuerySchema = z
  .object({
    q: safeSearchQuerySchema.optional(),
    cursor: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, "Invalid cursor")
      .optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export type PublicMedicinesQuery = z.infer<typeof publicMedicinesQuerySchema>;
