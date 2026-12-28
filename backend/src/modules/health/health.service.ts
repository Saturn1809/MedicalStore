import { pingDb } from "../../config/db";

export interface HealthStatus {
  status: "ok";
}

export interface ReadyStatus {
  status: "ready";
  db: "connected";
}

/**
 * Returns liveness status for process health checks.
 */
export function getHealthStatus(): HealthStatus {
  return { status: "ok" };
}

/**
 * Verifies database reachability for readiness probes.
 */
export async function getReadinessStatus(): Promise<ReadyStatus | null> {
  const dbReady = await pingDb();
  if (!dbReady) {
    return null;
  }

  return {
    status: "ready",
    db: "connected",
  };
}
