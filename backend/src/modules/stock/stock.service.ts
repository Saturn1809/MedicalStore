import mongoose, { Types } from "mongoose";
import { eventBus } from "../../realtime/eventBus";
import { AppError } from "../../utils/AppError";
import { appCache } from "../../utils/cache";
import { recordAudit } from "../audit/audit.service";
import { MedicineModel } from "../medicines/medicine.model";
import { AdminMedicineDto, toAdminMedicineDto } from "../medicines/medicine.service";
import { StoreModel } from "../stores/store.model";
import { ListMovementsQuery, StockUpdateInput } from "./stock.schemas";
import {
  IStockMovement,
  StockMovementModel,
  StockMovementType,
} from "./stockMovement.model";

export interface StockMovementDto {
  id: string;
  medicineId: string;
  type: StockMovementType;
  before: number;
  after: number;
  delta: number;
  reason?: string;
  userId: string;
  importId?: string;
  idempotencyKey?: string;
  createdAt: Date;
}

function toStockMovementDto(
  doc: Pick<
    IStockMovement,
    | "_id"
    | "medicineId"
    | "type"
    | "before"
    | "after"
    | "delta"
    | "reason"
    | "userId"
    | "importId"
    | "idempotencyKey"
    | "createdAt"
  >
): StockMovementDto {
  return {
    id: doc._id.toString(),
    medicineId: doc.medicineId.toString(),
    type: doc.type,
    before: doc.before,
    after: doc.after,
    delta: doc.delta,
    ...(doc.reason ? { reason: doc.reason } : {}),
    userId: doc.userId.toString(),
    ...(doc.importId ? { importId: doc.importId.toString() } : {}),
    ...(doc.idempotencyKey ? { idempotencyKey: doc.idempotencyKey } : {}),
    createdAt: doc.createdAt,
  };
}

export interface StockChangeResult {
  medicine: AdminMedicineDto | null;
  movement: StockMovementDto;
  replayed: boolean;
}

/**
 * Applies a single-medicine stock change inside a MongoDB transaction with idempotency.
 */
export async function applyStockChange(
  storeId: string,
  userId: string,
  medicineId: string,
  idempotencyKey: string,
  input: StockUpdateInput
): Promise<StockChangeResult> {
  const session = await mongoose.startSession();
  let result: StockChangeResult | undefined;

  try {
    await session.withTransaction(async () => {
      const existingMovement = await StockMovementModel.findOne({
        storeId,
        idempotencyKey,
      })
        .session(session)
        .lean();

      if (existingMovement) {
        if (existingMovement.medicineId.toString() !== medicineId) {
          throw new AppError(
            409,
            "IDEMPOTENCY_KEY_CONFLICT",
            "Idempotency-Key was already used for another medicine"
          );
        }

        const currentMed = await MedicineModel.findOne({
          _id: medicineId,
          storeId,
        })
          .session(session)
          .lean();

        result = {
          medicine: currentMed ? toAdminMedicineDto(currentMed) : null,
          movement: toStockMovementDto(existingMovement),
          replayed: true,
        };
        return;
      }

      let beforeDoc;
      if (input.type === "adjust" && input.value < 0) {
        const decrement = Math.abs(input.value);
        beforeDoc = await MedicineModel.findOneAndUpdate(
          {
            _id: medicineId,
            storeId,
            quantity: mongoose.trusted({ $gte: decrement }),
          },
          { $inc: { quantity: input.value } },
          { new: false, session }
        ).lean();
      } else if (input.type === "adjust") {
        beforeDoc = await MedicineModel.findOneAndUpdate(
          { _id: medicineId, storeId },
          { $inc: { quantity: input.value } },
          { new: false, session }
        ).lean();
      } else {
        beforeDoc = await MedicineModel.findOneAndUpdate(
          { _id: medicineId, storeId },
          { $set: { quantity: input.value } },
          { new: false, session }
        ).lean();
      }

      if (!beforeDoc) {
        const exists = await MedicineModel.exists({
          _id: medicineId,
          storeId,
        }).session(session);
        if (!exists) {
          throw new AppError(404, "MEDICINE_NOT_FOUND", "Medicine not found");
        }
        throw new AppError(
          409,
          "INSUFFICIENT_STOCK",
          "Stock quantity cannot go below 0"
        );
      }

      const before = beforeDoc.quantity;
      const after = input.type === "set" ? input.value : before + input.value;
      const delta = after - before;

      const [movementDoc] = await StockMovementModel.create(
        [
          {
            storeId,
            medicineId,
            type: input.type,
            before,
            after,
            delta,
            reason: input.reason,
            userId,
            idempotencyKey,
          },
        ],
        { session }
      );

      await StoreModel.updateOne(
        { _id: storeId },
        { $set: { stockVerifiedAt: new Date() } },
        { session }
      );

      const updatedMed = await MedicineModel.findOne({
        _id: medicineId,
        storeId,
      })
        .session(session)
        .lean();

      result = {
        medicine: updatedMed ? toAdminMedicineDto(updatedMed) : null,
        movement: toStockMovementDto(movementDoc!),
        replayed: false,
      };
    });
  } catch (err) {
    if (
      err &&
      typeof err === "object" &&
      "code" in err &&
      (err as { code?: number }).code === 11000
    ) {
      const existing = await StockMovementModel.findOne({
        storeId,
        idempotencyKey,
      }).lean();

      if (existing) {
        if (existing.medicineId.toString() !== medicineId) {
          throw new AppError(
            409,
            "IDEMPOTENCY_KEY_CONFLICT",
            "Idempotency-Key was already used for another medicine"
          );
        }
        const currentMed = await MedicineModel.findOne({
          _id: medicineId,
          storeId,
        }).lean();
        return {
          medicine: currentMed ? toAdminMedicineDto(currentMed) : null,
          movement: toStockMovementDto(existing),
          replayed: true,
        };
      }
    }
    throw err;
  } finally {
    await session.endSession();
  }

  if (!result) {
    throw new AppError(500, "INTERNAL_ERROR", "Stock transaction did not complete");
  }

  if (!result.replayed && result.medicine) {
    appCache.invalidatePrefix("public:");
    eventBus.publish({
      type: "stock.changed",
      storeId,
      medicineId: result.medicine.id,
      inStock: result.medicine.quantity > 0,
      quantity: result.medicine.quantity,
      occurredAt: new Date().toISOString(),
    });
  }

  return result;
}

/**
 * Lists append-only stock movements for a medicine scoped by storeId.
 */
export async function listMedicineMovements(
  storeId: string,
  medicineId: string,
  query: ListMovementsQuery
): Promise<{ movements: StockMovementDto[]; nextCursor: string | null }> {
  const exists = await MedicineModel.exists({ _id: medicineId, storeId });
  if (!exists) {
    throw new AppError(404, "MEDICINE_NOT_FOUND", "Medicine not found");
  }

  const filter: Record<string, unknown> = { storeId, medicineId };
  if (query.cursor) {
    filter._id = mongoose.trusted({ $lt: new Types.ObjectId(query.cursor) });
  }

  const docs = await StockMovementModel.find(filter)
    .sort({ _id: -1 })
    .limit(query.limit + 1)
    .lean();

  const hasMore = docs.length > query.limit;
  const page = hasMore ? docs.slice(0, query.limit) : docs;
  const lastDoc = page[page.length - 1];

  return {
    movements: page.map(toStockMovementDto),
    nextCursor: hasMore && lastDoc ? lastDoc._id.toString() : null,
  };
}

/**
 * Marks store stock as verified without modifying quantities.
 */
export async function verifyStoreStock(
  storeId: string,
  userId: string,
  ip?: string
): Promise<{ stockVerifiedAt: Date }> {
  const now = new Date();
  const updated = await StoreModel.findOneAndUpdate(
    { _id: storeId },
    { $set: { stockVerifiedAt: now } },
    { new: true }
  ).lean();

  if (!updated) {
    throw new AppError(404, "STORE_NOT_FOUND", "Store not found");
  }

  await recordAudit({
    storeId,
    userId,
    action: "stock.verified",
    entity: "store",
    entityId: storeId,
    changes: { stockVerifiedAt: now.toISOString() },
    ip,
  });

  return { stockVerifiedAt: now };
}
