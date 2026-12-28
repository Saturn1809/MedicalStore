import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";

const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Enforces exact Origin matching against the configured frontend origin on state-changing requests.
 */
export function createOriginCheck(allowedOrigin: string) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!STATE_CHANGING_METHODS.has(req.method.toUpperCase())) {
      next();
      return;
    }

    const originHeader = req.headers.origin;
    if (typeof originHeader !== "string" || originHeader !== allowedOrigin) {
      next(
        new AppError(
          403,
          "FORBIDDEN_ORIGIN",
          "Request origin is missing or not allowed"
        )
      );
      return;
    }

    next();
  };
}
