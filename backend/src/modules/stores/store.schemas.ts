import { z } from "zod";
import { safeText } from "../../utils/validation";

const licenceItemSchema = z
  .object({
    number: safeText(60),
    form: safeText(40),
    validUntil: z.coerce.date(),
  })
  .strict();

const addressSchema = z
  .object({
    line1: safeText(150),
    line2: safeText(150, 0).optional(),
    city: safeText(80),
    district: safeText(80),
    pincode: z
      .string()
      .trim()
      .regex(/^[1-9][0-9]{5}$/, "Invalid Indian 6-digit pincode"),
  })
  .strict();

export const updateStoreSchema = z
  .object({
    name: safeText(120).optional(),
    type: z.enum(["retail", "hospital"]).optional(),
    licences: z.array(licenceItemSchema).max(20).optional(),
    licenceHolder: z
      .object({
        name: safeText(120),
      })
      .strict()
      .optional(),
    address: addressSchema.optional(),
    phone: z
      .string()
      .trim()
      .regex(/^[+0-9 -]{7,20}$/, "Invalid phone number")
      .optional(),
    websiteUrl: z
      .string()
      .trim()
      .url("Invalid website URL")
      .refine((u) => u.startsWith("https://") || u.startsWith("http://"), {
        message: "Website URL must use http or https",
      })
      .optional(),
    settings: z
      .object({
        showQuantity: z.boolean(),
      })
      .strict()
      .optional(),
  })
  .strict()
  .refine((val) => Object.keys(val).length > 0, {
    message: "At least one updatable field must be provided",
  });

export type UpdateStoreInput = z.infer<typeof updateStoreSchema>;
