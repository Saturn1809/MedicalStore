import { z } from "zod";

export const importIdParamSchema = z
  .object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid import ID"),
  })
  .strict();

export const createImportBodySchema = z
  .object({
    mode: z.enum(["partial", "snapshot"]).default("partial"),
  })
  .strict();

export const commitImportBodySchema = z
  .object({
    confirmSnapshot: z.boolean().optional(),
  })
  .strict();
