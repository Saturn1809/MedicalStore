import { NextFunction, Request, Response } from "express";
import { UserRole } from "../modules/auth/user.model";
import { AppError } from "../utils/AppError";

/**
 * Restricts route access to users matching one of the allowed roles.
 */
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.authUser || !allowedRoles.includes(req.authUser.role)) {
      next(
        new AppError(
          403,
          "FORBIDDEN",
          "You do not have permission to perform this action"
        )
      );
      return;
    }

    next();
  };
}
