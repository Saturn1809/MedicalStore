import { AppError } from "../../utils/AppError";
import { appCache } from "../../utils/cache";
import { recordAudit } from "../audit/audit.service";
import { IStore, StoreModel } from "./store.model";
import { UpdateStoreInput } from "./store.schemas";

const STALE_STOCK_MS = 5 * 24 * 60 * 60 * 1000; // 5 days

export interface AdminStoreDto {
  id: string;
  slug: string;
  name: string;
  type: "retail" | "hospital";
  licences: Array<{ number: string; form: string; validUntil: Date }>;
  licenceHolder: { name: string };
  address: {
    line1: string;
    line2?: string;
    city: string;
    district: string;
    pincode: string;
  };
  phone: string;
  websiteUrl?: string;
  settings: { showQuantity: boolean };
  stockVerifiedAt: Date | null;
  staleStock: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export function isStockStale(stockVerifiedAt?: Date | null): boolean {
  if (!stockVerifiedAt) {
    return true;
  }
  return Date.now() - new Date(stockVerifiedAt).getTime() > STALE_STOCK_MS;
}

function toAdminStoreDto(
  store: Pick<
    IStore,
    | "_id"
    | "slug"
    | "name"
    | "type"
    | "licences"
    | "licenceHolder"
    | "address"
    | "phone"
    | "websiteUrl"
    | "settings"
    | "stockVerifiedAt"
    | "createdAt"
    | "updatedAt"
  >
): AdminStoreDto {
  return {
    id: store._id.toString(),
    slug: store.slug,
    name: store.name,
    type: store.type,
    licences: store.licences.map((lic) => ({
      number: lic.number,
      form: lic.form,
      validUntil: lic.validUntil,
    })),
    licenceHolder: { name: store.licenceHolder.name },
    address: {
      line1: store.address.line1,
      line2: store.address.line2,
      city: store.address.city,
      district: store.address.district,
      pincode: store.address.pincode,
    },
    phone: store.phone,
    websiteUrl: store.websiteUrl,
    settings: { showQuantity: store.settings.showQuantity },
    stockVerifiedAt: store.stockVerifiedAt ?? null,
    staleStock: isStockStale(store.stockVerifiedAt),
    createdAt: store.createdAt,
    updatedAt: store.updatedAt,
  };
}

/**
 * Fetches the authenticated user's store with the 5-day stale-stock flag.
 */
export async function getStoreForAdmin(storeId: string): Promise<AdminStoreDto> {
  const store = await StoreModel.findById(storeId).lean();
  if (!store) {
    throw new AppError(404, "STORE_NOT_FOUND", "Store not found");
  }
  return toAdminStoreDto(store);
}

/**
 * Updates explicit writable store profile, licences, and settings fields (owner only).
 */
export async function updateStoreProfile(
  storeId: string,
  actorUserId: string,
  input: UpdateStoreInput,
  ip?: string
): Promise<AdminStoreDto> {
  const setFields: Record<string, unknown> = {};

  if (input.name !== undefined) setFields.name = input.name;
  if (input.type !== undefined) setFields.type = input.type;
  if (input.licences !== undefined) setFields.licences = input.licences;
  if (input.licenceHolder !== undefined) {
    setFields.licenceHolder = { name: input.licenceHolder.name };
  }
  if (input.address !== undefined) {
    setFields.address = {
      line1: input.address.line1,
      line2: input.address.line2,
      city: input.address.city,
      district: input.address.district,
      pincode: input.address.pincode,
    };
  }
  if (input.phone !== undefined) setFields.phone = input.phone;
  if (input.websiteUrl !== undefined) setFields.websiteUrl = input.websiteUrl;
  if (input.settings !== undefined) {
    setFields["settings.showQuantity"] = input.settings.showQuantity;
  }

  const updated = await StoreModel.findOneAndUpdate(
    { _id: storeId },
    { $set: setFields },
    { new: true, runValidators: true }
  ).lean();

  if (!updated) {
    throw new AppError(404, "STORE_NOT_FOUND", "Store not found");
  }

  await recordAudit({
    storeId,
    userId: actorUserId,
    action: "store.updated",
    entity: "store",
    entityId: storeId,
    changes: setFields,
    ip,
  });

  appCache.invalidatePrefix("public:");
  return toAdminStoreDto(updated);
}
