import { NextFunction, Request, Response } from "express";
import { UserModel } from "../modules/auth/user.model";
import { AppError } from "../utils/AppError";

export interface AuthMiddlewareOptions {
  allowPasswordChangePending?: boolean;
}

/**
 * Prevents caching of authenticated admin and user responses.
 */
export function noCache(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.setHeader("Pragma", "no-cache");
  next();
}

function destroySessionAsync(req: Request): Promise<void> {
  return new Promise((resolve) => {
    if (!req.session) {
      resolve();
      return;
    }
    req.session.destroy(() => resolve());
  });
}

/**
 * Validates the active session, absolute 12h expiry, active user status, and forced password change state.
 */
export function requireAuth(options: AuthMiddlewareOptions = {}) {
  return async (
    req: Request,
    _res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = req.session?.userId;
      const absoluteExpiresAt = req.session?.absoluteExpiresAt;

      if (!userId || !absoluteExpiresAt || Date.now() > absoluteExpiresAt) {
        await destroySessionAsync(req);
        throw new AppError(401, "UNAUTHORIZED", "Authentication required");
      }

      const user = await UserModel.findById(userId)
        .select("_id storeId email name role active mustChangePassword")
        .lean();

      if (!user || !user.active) {
        await destroySessionAsync(req);
        throw new AppError(401, "UNAUTHORIZED", "Authentication required");
      }

      req.authUser = {
        id: user._id.toString(),
        storeId: user.storeId.toString(),
        email: user.email,
        name: user.name,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      };

      if (user.mustChangePassword && !options.allowPasswordChangePending) {
        throw new AppError(
          403,
          "PASSWORD_CHANGE_REQUIRED",
          "You must change your temporary password before continuing"
        );
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}
