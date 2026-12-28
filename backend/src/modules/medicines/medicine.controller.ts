import { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { sendSuccess } from "../../utils/response";
import { MediaVerifier } from "../media/media.service";
import {
  CreateMedicineInput,
  ListMedicinesQuery,
  UpdateMedicineInput,
} from "./medicine.schemas";
import {
  createMedicine,
  listStoreMedicines,
  updateMedicineDetails,
} from "./medicine.service";

/**
 * Handles `GET /medicines`.
 */
export async function handleListMedicines(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.authUser) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required");
  }

  const query = res.locals.validated?.query as ListMedicinesQuery;
  const result = await listStoreMedicines(req.authUser.storeId, query);
  sendSuccess(
    res,
    { medicines: result.medicines },
    { nextCursor: result.nextCursor, limit: query.limit }
  );
}

/**
 * Creates the `POST /medicines` handler (owner only).
 */
export function createCreateMedicineHandler(mediaVerifier: MediaVerifier) {
  return async (req: Request, res: Response): Promise<void> => {
    if (!req.authUser) {
      throw new AppError(401, "UNAUTHORIZED", "Authentication required");
    }

    const medicine = await createMedicine(
      req.authUser.storeId,
      req.authUser.id,
      req.body as CreateMedicineInput,
      mediaVerifier,
      req.ip
    );

    sendSuccess(res, { medicine }, {}, 201);
  };
}

/**
 * Creates the `PATCH /medicines/:id` handler (owner only, details only).
 */
export function createUpdateMedicineHandler(mediaVerifier: MediaVerifier) {
  return async (req: Request, res: Response): Promise<void> => {
    if (!req.authUser) {
      throw new AppError(401, "UNAUTHORIZED", "Authentication required");
    }

    const { id } = req.params as { id: string };
    const medicine = await updateMedicineDetails(
      req.authUser.storeId,
      req.authUser.id,
      id,
      req.body as UpdateMedicineInput,
      mediaVerifier,
      req.ip
    );

    sendSuccess(res, { medicine });
  };
}
