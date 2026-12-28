import { NextFunction, Request, Response } from "express";
import { sendError } from "../utils/response";

/**
 * Enforces a hard per-request timeout so slow handlers cannot exhaust server capacity.
 */
export function createRequestTimeout(timeoutMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (req.path.endsWith("/stream")) {
      next();
      return;
    }

    const timer = setTimeout(() => {
      if (!res.headersSent) {
        sendError(res, 503, "REQUEST_TIMEOUT", "Request timed out");
      }
    }, timeoutMs);

    res.on("finish", () => clearTimeout(timer));
    res.on("close", () => clearTimeout(timer));
    next();
  };
}
