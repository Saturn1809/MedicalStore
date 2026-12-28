import { Request, Response } from "express";
import { EnvConfig } from "../../config/env";
import { AppError } from "../../utils/AppError";
import { sendSuccess } from "../../utils/response";
import { createMediaSignature, MediaPurpose } from "./media.service";

/**
 * Creates the `POST /media/signature` handler (owner only).
 */
export function createMediaSignatureHandler(config: EnvConfig) {
  return (req: Request, res: Response): void => {
    if (!req.authUser) {
      throw new AppError(401, "UNAUTHORIZED", "Authentication required");
    }

    const { purpose } = req.body as { purpose: MediaPurpose };
    const payload = createMediaSignature(req.authUser.storeId, purpose, config);
    sendSuccess(res, payload);
  };
}
