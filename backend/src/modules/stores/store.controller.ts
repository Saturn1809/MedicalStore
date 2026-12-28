import { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { sendSuccess } from "../../utils/response";
import { UpdateStoreInput } from "./store.schemas";
import { getStoreForAdmin, updateStoreProfile } from "./store.service";

/**
 * Handles `GET /store`.
 */
export async function handleGetStore(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.authUser) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required");
  }
  const store = await getStoreForAdmin(req.authUser.storeId);
  sendSuccess(res, { store });
}

/**
 * Handles `PATCH /store` (owner only).
 */
export async function handleUpdateStore(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.authUser) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required");
  }
  const store = await updateStoreProfile(
    req.authUser.storeId,
    req.authUser.id,
    req.body as UpdateStoreInput,
    req.ip
  );
  sendSuccess(res, { store });
}
