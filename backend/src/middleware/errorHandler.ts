import { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import multer from "multer";
import { ZodError } from "zod";
import { AppError } from "../utils/AppError";
import { logger } from "../utils/logger";
import { sendError } from "../utils/response";

interface HttpBodyError extends Error {
  status?: number;
  statusCode?: number;
  type?: string;
}

/**
 * Central Express 5 error handler returning consistent JSON error envelopes without stack traces.
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (res.headersSent) {
    return;
  }

  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.code, err.message, err.details);
    return;
  }

  if (err instanceof ZodError) {
    sendError(res, 400, "VALIDATION_ERROR", "Invalid request data", {
      issues: err.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      sendError(res, 413, "FILE_TOO_LARGE", "Uploaded file exceeds size limit");
      return;
    }
    sendError(res, 400, "UPLOAD_ERROR", err.message);
    return;
  }

  const bodyErr = err as HttpBodyError;
  if (
    bodyErr instanceof Error &&
    (bodyErr.type === "entity.too.large" || bodyErr.status === 413)
  ) {
    sendError(res, 413, "PAYLOAD_TOO_LARGE", "Request body exceeds size limit");
    return;
  }

  if (
    err instanceof SyntaxError &&
    bodyErr.status === 400 &&
    "body" in err
  ) {
    sendError(res, 400, "INVALID_JSON", "Malformed JSON request body");
    return;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    sendError(res, 400, "DB_VALIDATION_ERROR", "Database validation failed");
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    sendError(res, 400, "INVALID_ID", "Invalid identifier format");
    return;
  }

  logger.error(
    {
      err: err instanceof Error ? { name: err.name, message: err.message } : err,
      method: req.method,
      path: req.path,
      reqId: req.id,
    },
    "Unhandled server error"
  );

  sendError(res, 500, "INTERNAL_ERROR", "An unexpected error occurred");
}
