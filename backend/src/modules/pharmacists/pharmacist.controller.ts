import { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { sendSuccess } from "../../utils/response";
import { MediaVerifier } from "../media/media.service";
import { PutPharmacistInput } from "./pharmacist.schemas";
import { upsertActivePharmacist } from "./pharmacist.service";

/**
 * Creates the `PUT /pharmacist` handler (owner only).
 */
export function createPutPharmacistHandler(mediaVerifier: MediaVerifier) {
  return async (req: Request, res: Response): Promise<void> => {
    if (!req.authUser) {
      throw new AppError(401, "UNAUTHORIZED", "Authentication required");
    }

    const pharmacist = await upsertActivePharmacist(
      req.authUser.storeId,
      req.authUser.id,
      req.body as PutPharmacistInput,
      mediaVerifier,
      req.ip
    );

    sendSuccess(res, { pharmacist });
  };
}
