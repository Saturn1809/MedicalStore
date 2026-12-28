import { z } from "zod";
import { safeText } from "../../utils/validation";

export const stockUpdateBodySchema = z
  .object({
    type: z.enum(["set", "adjust"]),
    value: z.number().int().min(-1_000_000).max(1_000_000),
    reason: safeText(200).optional(),
  })
  .strict()
  .superRefine((val, ctx) => {
    if (val.type === "set" && val.value < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["value"],
        message: "Stock quantity for 'set' must be >= 0",
      });
    }
    if (val.type === "adjust" && val.value === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["value"],
        message: "Stock adjustment value cannot be 0",
      });
    }
  });

export const idempotencyKeySchema = z
  .string()
  .trim()
  .min(1, "Idempotency-Key header is required")
  .max(128, "Idempotency-Key header is too long");

export const listMovementsQuerySchema = z
  .object({
    cursor: z
      .string()
      .regex(/^[0-9a-fA-F]{24}$/, "Invalid cursor")
      .optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export type StockUpdateInput = z.infer<typeof stockUpdateBodySchema>;
export type ListMovementsQuery = z.infer<typeof listMovementsQuerySchema>;
