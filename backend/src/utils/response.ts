import { Response } from "express";

export interface SuccessResponse<T> {
  data: T;
  meta: Record<string, unknown>;
}

export interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details: unknown;
  };
}

/**
 * Sends a standardized success envelope `{ data, meta }`.
 */
export function sendSuccess<T>(
  res: Response,
  data: T,
  meta: Record<string, unknown> = {},
  statusCode = 200
): Response<SuccessResponse<T>> {
  return res.status(statusCode).json({ data, meta });
}

/**
 * Sends a standardized error envelope `{ error: { code, message, details } }`.
 */
export function sendError(
  res: Response,
  statusCode: number,
  code: string,
  message: string,
  details: unknown = null
): Response<ErrorResponse> {
  return res.status(statusCode).json({
    error: {
      code,
      message,
      details,
    },
  });
}
