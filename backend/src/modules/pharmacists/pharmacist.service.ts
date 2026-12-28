import { appCache } from "../../utils/cache";
import { recordAudit } from "../audit/audit.service";
import { MediaVerifier } from "../media/media.service";
import { PharmacistModel } from "./pharmacist.model";
import { PutPharmacistInput } from "./pharmacist.schemas";

export interface AdminPharmacistDto {
  id: string;
  name: string;
  registrationNumber: string;
  photo: { publicId: string; version: number } | null;
  photoConsentAt: Date | null;
  active: boolean;
  updatedAt: Date;
}

/**
 * Creates or updates the store's active pharmacist and photo consent metadata (owner only).
 */
export async function upsertActivePharmacist(
  storeId: string,
  actorUserId: string,
  input: PutPharmacistInput,
  mediaVerifier: MediaVerifier,
  ip?: string
): Promise<AdminPharmacistDto> {
  if (input.photo) {
    await mediaVerifier.verifyAsset(
      storeId,
      "pharmacist",
      input.photo.publicId,
      input.photo.version
    );
  }

  const existing = await PharmacistModel.findOne({ storeId, active: true }).lean();

  let nextConsentAt: Date | null = existing?.photoConsentAt ?? null;
  if (input.photo === null || input.photoConsentGiven === false) {
    nextConsentAt = null;
  } else if (input.photoConsentGiven === true) {
    nextConsentAt = existing?.photoConsentAt ?? new Date();
  }

  const nextPhoto =
    input.photo === undefined ? (existing?.photo ?? null) : input.photo;

  const updated = await PharmacistModel.findOneAndUpdate(
    { storeId, active: true },
    {
      $set: {
        storeId,
        name: input.name,
        registrationNumber: input.registrationNumber,
        photo: nextPhoto,
        photoConsentAt: nextConsentAt,
        active: true,
      },
    },
    { upsert: true, new: true, runValidators: true }
  ).lean();

  await recordAudit({
    storeId,
    userId: actorUserId,
    action: "pharmacist.updated",
    entity: "pharmacist",
    entityId: updated._id.toString(),
    changes: {
      name: updated.name,
      registrationNumber: updated.registrationNumber,
      hasPhoto: Boolean(updated.photo),
      hasPhotoConsent: Boolean(updated.photoConsentAt),
    },
    ip,
  });

  appCache.invalidatePrefix("public:");
  return {
    id: updated._id.toString(),
    name: updated.name,
    registrationNumber: updated.registrationNumber,
    photo: updated.photo
      ? { publicId: updated.photo.publicId, version: updated.photo.version }
      : null,
    photoConsentAt: updated.photoConsentAt ?? null,
    active: updated.active,
    updatedAt: updated.updatedAt,
  };
}
