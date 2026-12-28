import { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { sendSuccess } from "../../utils/response";
import {
  createStaffUser,
  listStoreUsers,
  resetStaffPasswordByOwner,
  updateStoreUser,
} from "./users.service";

/**
 * Handles `GET /users` (owner only).
 */
export async function handleListUsers(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.authUser) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required");
  }
  const users = await listStoreUsers(req.authUser.storeId);
  sendSuccess(res, { users }, { count: users.length });
}

/**
 * Handles `POST /users` (owner only, creates staff).
 */
export async function handleCreateStaff(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.authUser) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required");
  }
  const { name, email } = req.body as { name: string; email: string };
  const result = await createStaffUser(
    req.authUser.storeId,
    req.authUser.id,
    { name, email },
    req.ip
  );
  sendSuccess(res, result, {}, 201);
}

/**
 * Handles `PATCH /users/:id` (owner only).
 */
export async function handleUpdateUser(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.authUser) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required");
  }
  const { id } = req.params as { id: string };
  const { name, active } = req.body as { name?: string; active?: boolean };
  const user = await updateStoreUser(
    req.authUser.storeId,
    req.authUser.id,
    id,
    { name, active },
    req.ip
  );
  sendSuccess(res, { user });
}

/**
 * Handles `POST /users/:id/reset-password` (owner only).
 */
export async function handleOwnerResetPassword(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.authUser) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required");
  }
  const { id } = req.params as { id: string };
  const result = await resetStaffPasswordByOwner(
    req.authUser.storeId,
    req.authUser.id,
    id,
    req.ip
  );
  sendSuccess(res, result);
}
