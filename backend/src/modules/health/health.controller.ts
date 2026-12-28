import { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { sendSuccess } from "../../utils/response";
import { getHealthStatus, getReadinessStatus } from "./health.service";

/**
 * Liveness handler (`GET /healthz`).
 */
export function handleHealthz(_req: Request, res: Response): void {
  sendSuccess(res, getHealthStatus(), { timestamp: new Date().toISOString() });
}

/**
 * Readiness handler (`GET /readyz`).
 */
export async function handleReadyz(_req: Request, res: Response): Promise<void> {
  const readiness = await getReadinessStatus();
  if (!readiness) {
    throw new AppError(503, "SERVICE_UNAVAILABLE", "Database is not reachable");
  }

  sendSuccess(res, readiness, { timestamp: new Date().toISOString() });
}
