import { z } from "zod";

export const mediaSignatureSchema = z
  .object({
    purpose: z.enum(["pharmacist", "medicine"]),
  })
  .strict();

export const cloudinaryAssetRefSchema = z
  .object({
    publicId: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .regex(/^[a-zA-Z0-9/_-]+$/, "Invalid Cloudinary publicId")
      .refine((val) => !val.includes(".."), "Invalid Cloudinary publicId"),
    version: z.number().int().positive(),
  })
  .strict();
