import crypto from "node:crypto";
import mongoose, { Types } from "mongoose";
import { AppError } from "../../utils/AppError";
import { escapeRegex } from "../../utils/validation";
import { recordAudit } from "../audit/audit.service";
import { MediaVerifier } from "../media/media.service";
import { IMedicine, MedicineModel } from "./medicine.model";
import {
  CreateMedicineInput,
  ListMedicinesQuery,
  UpdateMedicineInput,
} from "./medicine.schemas";

export interface AdminMedicineDto {
  id: string;
  sku: string;
  brandName: string;
  genericName: string;
  manufacturer: string;
  strength: string;
  form: string;
  packSize: string;
  quantity: number;
  ptrPaise: number | null;
  ptcPaise: number | null;
  image: { publicId: string; version: number } | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export function toAdminMedicineDto(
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
    | "active"
    | "createdAt"
    | "updatedAt"
  >
): AdminMedicineDto {
  return {
    id: doc._id.toString(),
    sku: doc.sku,
    brandName: doc.brandName,
    genericName: doc.genericName,
    manufacturer: doc.manufacturer,
    strength: doc.strength,
    form: doc.form,
    packSize: doc.packSize,
    quantity: doc.quantity,
    ptrPaise: doc.ptrPaise ?? null,
    ptcPaise: doc.ptcPaise ?? null,
    image: doc.image
      ? { publicId: doc.image.publicId, version: doc.image.version }
      : null,
    active: doc.active,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function generateSku(): string {
  return `MED-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
}

/**
 * Lists medicines for a store using cursor pagination and safe prefix search.
 */
export async function listStoreMedicines(
  storeId: string,
  query: ListMedicinesQuery
): Promise<{ medicines: AdminMedicineDto[]; nextCursor: string | null }> {
  const filter: Record<string, unknown> = { storeId };

  if (query.active !== undefined) {
    filter.active = query.active;
  }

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
    .sort({ _id: 1 })
    .limit(query.limit + 1)
    .lean();

  const hasMore = docs.length > query.limit;
  const page = hasMore ? docs.slice(0, query.limit) : docs;
  const lastDoc = page[page.length - 1];

  return {
    medicines: page.map(toAdminMedicineDto),
    nextCursor: hasMore && lastDoc ? lastDoc._id.toString() : null,
  };
}

/**
 * Creates a new medicine catalog record with initial quantity 0 (owner only).
 */
export async function createMedicine(
  storeId: string,
  actorUserId: string,
  input: CreateMedicineInput,
  mediaVerifier: MediaVerifier,
  ip?: string
): Promise<AdminMedicineDto> {
  if (input.image) {
    await mediaVerifier.verifyAsset(
      storeId,
      "medicine",
      input.image.publicId,
      input.image.version
    );
  }

  const sku = input.sku ?? generateSku();
  const existingSku = await MedicineModel.findOne({ storeId, sku })
    .select("_id")
    .lean();
  if (existingSku) {
    throw new AppError(409, "DUPLICATE_SKU", "A medicine with this SKU already exists");
  }

  const created = await MedicineModel.create({
    storeId,
    sku,
    brandName: input.brandName,
    genericName: input.genericName,
    manufacturer: input.manufacturer,
    strength: input.strength,
    form: input.form,
    packSize: input.packSize,
    searchName: input.brandName.toLowerCase(),
    searchGeneric: input.genericName.toLowerCase(),
    quantity: 0,
    ptrPaise: input.ptrPaise ?? null,
    ptcPaise: input.ptcPaise ?? null,
    image: input.image ?? null,
    active: input.active,
  });

  await recordAudit({
    storeId,
    userId: actorUserId,
    action: "medicine.created",
    entity: "medicine",
    entityId: created._id.toString(),
    changes: { sku: created.sku, brandName: created.brandName },
    ip,
  });

  return toAdminMedicineDto(created);
}

/**
 * Updates medicine metadata fields only; never modifies stock quantity (owner only).
 */
export async function updateMedicineDetails(
  storeId: string,
  actorUserId: string,
  medicineId: string,
  input: UpdateMedicineInput,
  mediaVerifier: MediaVerifier,
  ip?: string
): Promise<AdminMedicineDto> {
  if (input.image) {
    await mediaVerifier.verifyAsset(
      storeId,
      "medicine",
      input.image.publicId,
      input.image.version
    );
  }

  const setFields: Record<string, unknown> = {};
  if (input.sku !== undefined) setFields.sku = input.sku;
  if (input.brandName !== undefined) {
    setFields.brandName = input.brandName;
    setFields.searchName = input.brandName.toLowerCase();
  }
  if (input.genericName !== undefined) {
    setFields.genericName = input.genericName;
    setFields.searchGeneric = input.genericName.toLowerCase();
  }
  if (input.manufacturer !== undefined) setFields.manufacturer = input.manufacturer;
  if (input.strength !== undefined) setFields.strength = input.strength;
  if (input.form !== undefined) setFields.form = input.form;
  if (input.packSize !== undefined) setFields.packSize = input.packSize;
  if (input.ptrPaise !== undefined) setFields.ptrPaise = input.ptrPaise;
  if (input.ptcPaise !== undefined) setFields.ptcPaise = input.ptcPaise;
  if (input.image !== undefined) setFields.image = input.image;
  if (input.active !== undefined) setFields.active = input.active;

  try {
    const updated = await MedicineModel.findOneAndUpdate(
      { _id: medicineId, storeId },
      { $set: setFields },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      throw new AppError(404, "MEDICINE_NOT_FOUND", "Medicine not found");
    }

    await recordAudit({
      storeId,
      userId: actorUserId,
      action: "medicine.updated",
      entity: "medicine",
      entityId: medicineId,
      changes: setFields,
      ip,
    });

    return toAdminMedicineDto(updated);
  } catch (err) {
    if (
      err &&
      typeof err === "object" &&
      "code" in err &&
      (err as { code?: number }).code === 11000
    ) {
      throw new AppError(409, "DUPLICATE_SKU", "A medicine with this SKU already exists");
    }
    throw err;
  }
}
