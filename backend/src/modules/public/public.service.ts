import mongoose, { Types } from "mongoose";
import { AppError } from "../../utils/AppError";
import { appCache } from "../../utils/cache";
import { escapeRegex } from "../../utils/validation";
import { buildCloudinaryImageUrl } from "../media/media.service";
import { IMedicine, MedicineModel } from "../medicines/medicine.model";
import { PharmacistModel } from "../pharmacists/pharmacist.model";
import { StoreModel } from "../stores/store.model";
import { PublicMedicinesQuery } from "./public.schemas";

export interface PublicPharmacistDto {
  name: string;
  registrationNumber: string;
  photo: {
    publicId: string;
    version: number;
    url: string | null;
  } | null;
}

export interface PublicStoreDisclosureDto {
  slug: string;
  name: string;
  type: "retail" | "hospital";
  licences: Array<{
    number: string;
    form: string;
    validUntil: Date;
  }>;
  licenceHolder: {
    name: string;
  };
  address: {
    line1: string;
    line2?: string;
    city: string;
    district: string;
    pincode: string;
  };
  phone: string;
  websiteUrl?: string;
  settings: {
    showQuantity: boolean;
  };
  stockVerifiedAt: Date | null;
  pharmacist: PublicPharmacistDto | null;
}

export interface PublicMedicineDto {
  id: string;
  sku: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  strength: string;
  form: string;
  packSize: string;
  inStock: boolean;
  quantity?: number;
  ptrPaise?: number | null;
  ptcPaise?: number | null;
  image: {
    publicId: string;
    version: number;
    url: string | null;
  } | null;
}

/**
 * Maps a raw medicine document to the public disclosure shape respecting store visibility rules.
 */
export function toPublicMedicineDto(
  doc: Pick<
    IMedicine,
    | "_id"
    | "sku"
    | "brandName"
    | "genericName"
    | "manufacturer"
    | "strength"
    | "form"
    | "packSize"
    | "quantity"
    | "ptrPaise"
    | "ptcPaise"
    | "image"
  >,
  options: {
    storeType: "retail" | "hospital";
    showQuantity: boolean;
    cloudName?: string;
  }
): PublicMedicineDto {
  const dto: PublicMedicineDto = {
    id: doc._id.toString(),
    sku: doc.sku,
    brandName: doc.brandName,
    genericName: doc.genericName,
    manufacturer: doc.manufacturer,
    strength: doc.strength,
    form: doc.form,
    packSize: doc.packSize,
    inStock: doc.quantity > 0,
    image: doc.image
      ? {
          publicId: doc.image.publicId,
          version: doc.image.version,
          url: buildCloudinaryImageUrl(
            doc.image.publicId,
            doc.image.version,
            options.cloudName
          ),
        }
      : null,
  };

  if (options.showQuantity) {
    dto.quantity = doc.quantity;
  }

  if (options.storeType === "hospital") {
    dto.ptrPaise = doc.ptrPaise ?? null;
    dto.ptcPaise = doc.ptcPaise ?? null;
  }

  return dto;
}

/**
 * Retrieves public UP FSDA disclosure fields for a store slug using an explicit field allow-list.
 */
export async function getPublicStoreDisclosure(
  slug: string,
  cloudName?: string
): Promise<PublicStoreDisclosureDto> {
  const normalizedSlug = slug.toLowerCase();
  const cacheKey = `public:store:${normalizedSlug}`;
  const cached = appCache.get(cacheKey) as PublicStoreDisclosureDto | undefined;
  if (cached) {
    return cached;
  }

  const store = await StoreModel.findOne({ slug: normalizedSlug })
    .select(
      "_id slug name type licences licenceHolder address phone websiteUrl settings stockVerifiedAt"
    )
    .lean();

  if (!store) {
    throw new AppError(404, "STORE_NOT_FOUND", "Store not found");
  }

  const pharmacist = await PharmacistModel.findOne({
    storeId: store._id,
    active: true,
  })
    .select("name registrationNumber photo photoConsentAt")
    .lean();

  let publicPharmacist: PublicPharmacistDto | null = null;
  if (pharmacist) {
    const hasConsentedPhoto =
      Boolean(pharmacist.photoConsentAt) &&
      Boolean(pharmacist.photo?.publicId);

    publicPharmacist = {
      name: pharmacist.name,
      registrationNumber: pharmacist.registrationNumber,
      photo:
        hasConsentedPhoto && pharmacist.photo
          ? {
              publicId: pharmacist.photo.publicId,
              version: pharmacist.photo.version,
              url: buildCloudinaryImageUrl(
                pharmacist.photo.publicId,
                pharmacist.photo.version,
                cloudName
              ),
            }
          : null,
    };
  }

  const result: PublicStoreDisclosureDto = {
    slug: store.slug,
    name: store.name,
    type: store.type,
    licences: store.licences.map((lic) => ({
      number: lic.number,
      form: lic.form,
      validUntil: lic.validUntil,
    })),
    licenceHolder: {
      name: store.licenceHolder.name,
    },
    address: {
      line1: store.address.line1,
      ...(store.address.line2 ? { line2: store.address.line2 } : {}),
      city: store.address.city,
      district: store.address.district,
      pincode: store.address.pincode,
    },
    phone: store.phone,
    ...(store.websiteUrl ? { websiteUrl: store.websiteUrl } : {}),
    settings: {
      showQuantity: store.settings.showQuantity,
    },
    stockVerifiedAt: store.stockVerifiedAt ?? null,
    pharmacist: publicPharmacist,
  };

  appCache.set(cacheKey, result, 60_000);
  return result;
}

/**
 * Searches public active medicines for a store using anchored prefix queries and cursor pagination.
 */
export async function searchPublicStoreMedicines(
  slug: string,
  query: PublicMedicinesQuery,
  cloudName?: string
): Promise<{ medicines: PublicMedicineDto[]; nextCursor: string | null }> {
  const normalizedSlug = slug.toLowerCase();
  const cacheKey = `public:meds:${normalizedSlug}:${query.q ?? ""}:${query.cursor ?? ""}:${query.limit}`;
  const cached = appCache.get(cacheKey) as
    | { medicines: PublicMedicineDto[]; nextCursor: string | null }
    | undefined;
  if (cached) {
    return cached;
  }

  const store = await StoreModel.findOne({ slug: normalizedSlug })
    .select("_id type settings")
    .lean();

  if (!store) {
    throw new AppError(404, "STORE_NOT_FOUND", "Store not found");
  }

  const filter: Record<string, unknown> = {
    storeId: store._id,
    active: true,
  };

  if (query.q && query.q.length > 0) {
    const prefix = new RegExp(`^${escapeRegex(query.q.toLowerCase())}`);
    filter.$or = mongoose.trusted([
      { searchName: prefix },
      { searchGeneric: prefix },
    ]);
  }

  if (query.cursor) {
    filter._id = mongoose.trusted({ $gt: new Types.ObjectId(query.cursor) });
  }

  const docs = await MedicineModel.find(filter)
    .select(
      "_id sku brandName genericName manufacturer strength form packSize quantity ptrPaise ptcPaise image"
    )
    .sort({ _id: 1 })
    .limit(query.limit + 1)
    .lean();

  const hasMore = docs.length > query.limit;
  const page = hasMore ? docs.slice(0, query.limit) : docs;
  const lastDoc = page[page.length - 1];

  const payload = {
    medicines: page.map((doc) =>
      toPublicMedicineDto(doc, {
        storeType: store.type,
        showQuantity: store.settings.showQuantity,
        cloudName,
      })
    ),
    nextCursor: hasMore && lastDoc ? lastDoc._id.toString() : null,
  };

  appCache.set(cacheKey, payload, 15_000);
  return payload;
}
