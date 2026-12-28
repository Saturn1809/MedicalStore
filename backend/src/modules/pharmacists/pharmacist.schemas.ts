import { z } from "zod";
import { safeText } from "../../utils/validation";
import { cloudinaryAssetRefSchema } from "../media/media.schemas";

export const putPharmacistSchema = z
  .object({
    name: safeText(120),
    registrationNumber: safeText(60),
    photo: cloudinaryAssetRefSchema.nullable().optional(),
    photoConsentGiven: z.boolean().optional(),
  })
  .strict();

export type PutPharmacistInput = z.infer<typeof putPharmacistSchema>;
