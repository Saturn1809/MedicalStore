import crypto from "node:crypto";
import mongoose from "mongoose";
import { eventBus } from "../../realtime/eventBus";
import { AppError } from "../../utils/AppError";
import { appCache } from "../../utils/cache";
import { recordAudit } from "../audit/audit.service";
import { MedicineModel } from "../medicines/medicine.model";
import { StockMovementModel } from "../stock/stockMovement.model";
import { StoreModel } from "../stores/store.model";
import { IImport, IImportCounts, ImportMode, ImportModel } from "./import.model";
import { parseAndConsolidateImportFile } from "./import.parser";
import { IImportRow, ImportRowModel } from "./importRow.model";

const IMPORT_ROW_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const COMMIT_CHUNK_SIZE = 500;

export interface ImportSummaryDto {
  id: string;
  fileName: string;
  fileHash: string;
  mode: ImportMode;
  status: IImport["status"];
  counts: IImportCounts;
  createdAt: Date;
  updatedAt: Date;
}

export interface ImportRowErrorDto {
  rowNumber: number;
  errors: string[];
}

function toImportSummaryDto(doc: IImport): ImportSummaryDto {
  return {
    id: doc._id.toString(),
    fileName: doc.fileName,
    fileHash: doc.fileHash,
    mode: doc.mode,
    status: doc.status,
    counts: {
      total: doc.counts.total,
      create: doc.counts.create,
      update: doc.counts.update,
      unchanged: doc.counts.unchanged,
      invalid: doc.counts.invalid,
      zeroed: doc.counts.zeroed,
    },
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

/**
 * Parses an uploaded CSV/XLSX buffer, stores importRows for preview, and computes summary counts.
 * Never modifies the medicines collection.
 */
export async function createImportPreview(
  storeId: string,
  userId: string,
  fileName: string,
  buffer: Buffer,
  mode: ImportMode,
  ip?: string
): Promise<{ import: ImportSummaryDto; errors: ImportRowErrorDto[] }> {
  const parsedRows = await parseAndConsolidateImportFile(fileName, buffer);
  const fileHash = crypto.createHash("sha256").update(buffer).digest("hex");

  const validRows = parsedRows.filter((r) => r.data !== null && r.errors.length === 0);
  const invalidRows = parsedRows.filter((r) => r.errors.length > 0);
  const fileSkus = validRows.map((r) => r.data!.sku);

  const existingMeds = await MedicineModel.find({
    storeId,
    sku: mongoose.trusted({ $in: fileSkus }),
  })
    .select("sku quantity")
    .lean();

  const existingBySku = new Map<string, number>();
  for (const med of existingMeds) {
    existingBySku.set(med.sku, med.quantity);
  }

  let createCount = 0;
  let updateCount = 0;
  let unchangedCount = 0;

  for (const row of validRows) {
    const data = row.data!;
    const currentQty = existingBySku.get(data.sku);
    if (currentQty === undefined) {
      createCount += 1;
    } else if (currentQty !== data.quantity) {
      updateCount += 1;
    } else {
      unchangedCount += 1;
    }
  }

  let zeroedCount = 0;
  if (mode === "snapshot") {
    zeroedCount = await MedicineModel.countDocuments({
      storeId,
      sku: mongoose.trusted({ $nin: fileSkus }),
      quantity: mongoose.trusted({ $gt: 0 }),
    });
  }

  const counts: IImportCounts = {
    total: parsedRows.length,
    create: createCount,
    update: updateCount,
    unchanged: unchangedCount,
    invalid: invalidRows.length,
    zeroed: zeroedCount,
  };

  const importDoc = await ImportModel.create({
    storeId,
    userId,
    fileName,
    fileHash,
    mode,
    status: "preview",
    counts,
  });

  const expiresAt = new Date(Date.now() + IMPORT_ROW_TTL_MS);
  const rowDocs = parsedRows.map((row) => ({
    importId: importDoc._id,
    storeId,
    rowNumber: row.rowNumber,
    data: row.data,
    errors: row.errors,
    applied: false,
    expiresAt,
  }));

  await ImportRowModel.insertMany(rowDocs, { ordered: true });

  await recordAudit({
    storeId,
    userId,
    action: "import.preview_created",
    entity: "import",
    entityId: importDoc._id.toString(),
    changes: { fileName, mode, counts },
    ip,
  });

  return {
    import: toImportSummaryDto(importDoc),
    errors: invalidRows.slice(0, 200).map((r) => ({
      rowNumber: r.rowNumber,
      errors: r.errors,
    })),
  };
}

/**
 * Fetches an import summary and its row validation errors scoped to storeId.
 */
export async function getImportById(
  storeId: string,
  importId: string
): Promise<{ import: ImportSummaryDto; errors: ImportRowErrorDto[] }> {
  const importDoc = await ImportModel.findOne({ _id: importId, storeId });
  if (!importDoc) {
    throw new AppError(404, "IMPORT_NOT_FOUND", "Import not found");
  }

  const errorRows = await ImportRowModel.find({
    importId,
    storeId,
    errors: mongoose.trusted({ $exists: true, $ne: [] }),
  })
    .select("rowNumber errors")
    .sort({ rowNumber: 1 })
    .limit(500)
    .lean();

  return {
    import: toImportSummaryDto(importDoc),
    errors: errorRows.map((r) => ({
      rowNumber: r.rowNumber,
      errors: r.errors,
    })),
  };
}

async function applyImportChunk(
  storeId: string,
  userId: string,
  importId: string,
  chunk: IImportRow[]
): Promise<void> {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const skus = chunk.map((r) => r.data!.sku);
      const existingMeds = await MedicineModel.find({
        storeId,
        sku: mongoose.trusted({ $in: skus }),
      }).session(session);

      const existingMap = new Map(existingMeds.map((m) => [m.sku, m]));
      const appliedIds: unknown[] = [];

      for (const row of chunk) {
        const data = row.data!;
        const existing = existingMap.get(data.sku);

        if (!existing) {
          const [created] = await MedicineModel.create(
            [
              {
                storeId,
                sku: data.sku,
                brandName: data.brandName,
                genericName: data.genericName,
                manufacturer: data.manufacturer,
                strength: data.strength,
                form: data.form,
                packSize: data.packSize,
                searchName: data.brandName.toLowerCase(),
                searchGeneric: data.genericName.toLowerCase(),
                quantity: data.quantity,
                ptrPaise: data.ptrPaise,
                ptcPaise: data.ptcPaise,
                active: true,
              },
            ],
            { session }
          );

          await StockMovementModel.create(
            [
              {
                storeId,
                medicineId: created!._id,
                type: "import",
                before: 0,
                after: data.quantity,
                delta: data.quantity,
                reason: "Bulk import create",
                userId,
                importId,
              },
            ],
            { session }
          );
        } else {
          const before = existing.quantity;
          const after = data.quantity;

          existing.brandName = data.brandName;
          existing.genericName = data.genericName;
          existing.manufacturer = data.manufacturer;
          existing.strength = data.strength;
          existing.form = data.form;
          existing.packSize = data.packSize;
          existing.searchName = data.brandName.toLowerCase();
          existing.searchGeneric = data.genericName.toLowerCase();
          existing.quantity = after;
          existing.ptrPaise = data.ptrPaise;
          existing.ptcPaise = data.ptcPaise;
          await existing.save({ session });

          if (before !== after) {
            await StockMovementModel.create(
              [
                {
                  storeId,
                  medicineId: existing._id,
                  type: "import",
                  before,
                  after,
                  delta: after - before,
                  reason: "Bulk import update",
                  userId,
                  importId,
                },
              ],
              { session }
            );
          }
        }

        appliedIds.push(row._id);
      }

      await ImportRowModel.updateMany(
        {
          _id: mongoose.trusted({ $in: appliedIds }),
          storeId,
        },
        { $set: { applied: true } },
        { session }
      );
    });
  } finally {
    await session.endSession();
  }
}

async function applySnapshotZeroing(
  storeId: string,
  userId: string,
  importId: string
): Promise<number> {
  const validRows = await ImportRowModel.find({
    importId,
    storeId,
    data: mongoose.trusted({ $ne: null }),
  })
    .select("data.sku")
    .lean();

  const fileSkus = validRows
    .map((r) => r.data?.sku)
    .filter((sku): sku is string => Boolean(sku));

  const session = await mongoose.startSession();
  let zeroed = 0;

  try {
    await session.withTransaction(async () => {
      const missingMeds = await MedicineModel.find({
        storeId,
        sku: mongoose.trusted({ $nin: fileSkus }),
        quantity: mongoose.trusted({ $gt: 0 }),
      }).session(session);

      for (const med of missingMeds) {
        const before = med.quantity;
        med.quantity = 0;
        await med.save({ session });

        await StockMovementModel.create(
          [
            {
              storeId,
              medicineId: med._id,
              type: "import",
              before,
              after: 0,
              delta: -before,
              reason: "Snapshot import zeroed missing SKU",
              userId,
              importId,
            },
          ],
          { session }
        );
        zeroed += 1;
      }
    });
  } finally {
    await session.endSession();
  }

  return zeroed;
}

/**
 * Commits a previewed import in retry-safe 500-row transactions.
 * Repeating commit after status is `done` is a safe no-op.
 */
export async function commitImport(
  storeId: string,
  userId: string,
  importId: string,
  options: { confirmSnapshot?: boolean } = {},
  ip?: string
): Promise<{ import: ImportSummaryDto; alreadyDone: boolean }> {
  const existing = await ImportModel.findOne({ _id: importId, storeId });
  if (!existing) {
    throw new AppError(404, "IMPORT_NOT_FOUND", "Import not found");
  }

  if (existing.status === "done") {
    return {
      import: toImportSummaryDto(existing),
      alreadyDone: true,
    };
  }

  if (existing.mode === "snapshot") {
    if (existing.counts.invalid > 0) {
      throw new AppError(
        400,
        "SNAPSHOT_HAS_INVALID_ROWS",
        "Snapshot import cannot be committed while invalid rows exist"
      );
    }
    if (options.confirmSnapshot !== true) {
      throw new AppError(
        400,
        "SNAPSHOT_CONFIRMATION_REQUIRED",
        "Snapshot import requires explicit confirmSnapshot: true"
      );
    }
  }

  // Atomically claim `preview` -> `applying`, or allow resuming an interrupted `applying` import
  let importDoc = await ImportModel.findOneAndUpdate(
    { _id: importId, storeId, status: "preview" },
    { $set: { status: "applying" } },
    { new: true }
  );

  if (!importDoc) {
    importDoc = await ImportModel.findOne({
      _id: importId,
      storeId,
      status: mongoose.trusted({ $in: ["applying", "done"] }),
    });

    if (!importDoc) {
      throw new AppError(
        409,
        "IMPORT_NOT_COMMITTABLE",
        "Import cannot be committed in its current state"
      );
    }

    if (importDoc.status === "done") {
      return {
        import: toImportSummaryDto(importDoc),
        alreadyDone: true,
      };
    }
  }

  try {
    // Apply remaining valid unapplied rows in chunks of 500
    while (true) {
      const chunk = await ImportRowModel.find({
        importId,
        storeId,
        applied: false,
        data: mongoose.trusted({ $ne: null }),
        errors: mongoose.trusted({ $size: 0 }),
      })
        .sort({ rowNumber: 1 })
        .limit(COMMIT_CHUNK_SIZE);

      if (chunk.length === 0) {
        break;
      }

      await applyImportChunk(storeId, userId, importId, chunk);
    }

    let zeroedCount = importDoc.counts.zeroed;
    if (importDoc.mode === "snapshot") {
      zeroedCount = await applySnapshotZeroing(storeId, userId, importId);
    }

    await StoreModel.updateOne(
      { _id: storeId },
      { $set: { stockVerifiedAt: new Date() } }
    );

    const finished = await ImportModel.findOneAndUpdate(
      { _id: importId, storeId },
      {
        $set: {
          status: "done",
          "counts.zeroed": zeroedCount,
        },
      },
      { new: true }
    );

    await recordAudit({
      storeId,
      userId,
      action: "import.committed",
      entity: "import",
      entityId: importId,
      changes: { mode: importDoc.mode, counts: finished!.counts },
      ip,
    });

    appCache.invalidatePrefix("public:");
    eventBus.publish({
      type: "stock.refresh",
      storeId,
      occurredAt: new Date().toISOString(),
    });

    return {
      import: toImportSummaryDto(finished!),
      alreadyDone: false,
    };
  } catch (err) {
    await ImportModel.updateOne(
      { _id: importId, storeId, status: "applying" },
      { $set: { status: "failed" } }
    );
    throw err;
  }
}
