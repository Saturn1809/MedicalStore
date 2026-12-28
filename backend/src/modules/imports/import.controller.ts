import { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { sendSuccess } from "../../utils/response";
import { ImportMode } from "./import.model";
import {
  commitImport,
  createImportPreview,
  getImportById,
} from "./import.service";

/**
 * Handles `POST /imports` (owner only, multipart upload in memory).
 */
export async function handleCreateImport(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.authUser) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required");
  }

  const file = req.file;
  if (!file) {
    throw new AppError(400, "MISSING_FILE", "Import file is required");
  }

  const { mode } = req.body as { mode: ImportMode };
  const result = await createImportPreview(
    req.authUser.storeId,
    req.authUser.id,
    file.originalname,
    file.buffer,
    mode,
    req.ip
  );

  sendSuccess(res, result, {}, 201);
}

/**
 * Handles `GET /imports/:id` (owner only).
 */
export async function handleGetImport(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.authUser) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required");
  }

  const { id } = req.params as { id: string };
  const result = await getImportById(req.authUser.storeId, id);
  sendSuccess(res, result);
}

/**
 * Handles `POST /imports/:id/commit` (owner only).
 */
export async function handleCommitImport(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.authUser) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required");
  }

  const { id } = req.params as { id: string };
  const { confirmSnapshot } = req.body as { confirmSnapshot?: boolean };
  const result = await commitImport(
    req.authUser.storeId,
    req.authUser.id,
    id,
    { confirmSnapshot },
    req.ip
  );

  sendSuccess(res, { import: result.import }, { alreadyDone: result.alreadyDone });
}
