import { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { sendSuccess } from "../../utils/response";
import {
  idempotencyKeySchema,
  ListMovementsQuery,
  StockUpdateInput,
} from "./stock.schemas";
import {
  applyStockChange,
  listMedicineMovements,
  verifyStoreStock,
} from "./stock.service";

/**
 * Handles `POST /medicines/:id/stock` with required `Idempotency-Key` header.
 */
export async function handleUpdateMedicineStock(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.authUser) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required");
  }

  const rawKey = req.headers["idempotency-key"];
  const parsedKey = idempotencyKeySchema.safeParse(rawKey);
  if (!parsedKey.success) {
    throw new AppError(
      400,
      "MISSING_IDEMPOTENCY_KEY",
      parsedKey.error.issues[0]?.message ?? "Idempotency-Key header is required"
    );
  }

  const { id } = req.params as { id: string };
  const result = await applyStockChange(
    req.authUser.storeId,
    req.authUser.id,
    id,
    parsedKey.data,
    req.body as StockUpdateInput
  );

  sendSuccess(
    res,
    {
      medicine: result.medicine,
      movement: result.movement,
    },
    { replayed: result.replayed }
  );
}

/**
 * Handles `GET /medicines/:id/movements`.
 */
export async function handleListMedicineMovements(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.authUser) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required");
  }

  const { id } = req.params as { id: string };
  const query = res.locals.validated?.query as ListMovementsQuery;
  const result = await listMedicineMovements(req.authUser.storeId, id, query);

  sendSuccess(
    res,
    { movements: result.movements },
    { nextCursor: result.nextCursor, limit: query.limit }
  );
}

/**
 * Handles `POST /stock/verify`.
 */
export async function handleVerifyStock(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.authUser) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required");
  }

  const result = await verifyStoreStock(
    req.authUser.storeId,
    req.authUser.id,
    req.ip
  );
  sendSuccess(res, result);
}
