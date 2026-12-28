import { z } from "zod";
import { safeSearchQuerySchema, safeText } from "../../utils/validation";
import { cloudinaryAssetRefSchema } from "../media/media.schemas";

export const medicineIdParamSchema = z
  .object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid medicine ID"),
  })
  .strict();

export const listMedicinesQuerySchema = z
  .object({
    q: safeSearchQuerySchema.optional(),
    cursor: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, "Invalid cursor")
      .optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    active: z
      .enum(["true", "false"])
      .transform((val) => val === "true")
      .optional(),
  })
  .strict();

export const createMedicineSchema = z
  .object({
    sku: safeText(64).optional(),
    brandName: safeText(120),
    genericName: safeText(120),
    manufacturer: safeText(120),
    strength: safeText(60, 0).default(""),
    form: safeText(60, 0).default(""),
    packSize: safeText(60, 0).default(""),
    ptrPaise: z.number().int().min(0).max(100_000_000).nullable().optional(),
    ptcPaise: z.number().int().min(0).max(100_000_000).nullable().optional(),
    image: cloudinaryAssetRefSchema.nullable().optional(),
    active: z.boolean().default(true),
  })
  .strict();

export const updateMedicineSchema = z
  .object({
    sku: safeText(64).optional(),
    brandName: safeText(120).optional(),
    genericName: safeText(120).optional(),
    manufacturer: safeText(120).optional(),
    strength: safeText(60, 0).optional(),
    form: safeText(60, 0).optional(),
    packSize: safeText(60, 0).optional(),
    ptrPaise: z.number().int().min(0).max(100_000_000).nullable().optional(),
    ptcPaise: z.number().int().min(0).max(100_000_000).nullable().optional(),
    image: cloudinaryAssetRefSchema.nullable().optional(),
    active: z.boolean().optional(),
  })
  .strict()
  .refine((val) => Object.keys(val).length > 0, {
    message: "At least one updatable field must be provided",
  });

export type CreateMedicineInput = z.infer<typeof createMedicineSchema>;
export type UpdateMedicineInput = z.infer<typeof updateMedicineSchema>;
export type ListMedicinesQuery = z.infer<typeof listMedicinesQuerySchema>;
