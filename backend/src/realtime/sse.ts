import { Request, Response } from "express";
import { AppError } from "../utils/AppError";
import { eventBus, RealtimeEvent } from "./eventBus";

export const SSE_HEARTBEAT_MS = 25_000;
export const MAX_SSE_CONNECTIONS_PER_IP = 10;

interface ActiveSseClient {
  res: Response;
  ip: string;
  heartbeat: NodeJS.Timeout;
  unsubscribe: () => void;
}

const activeClients = new Set<ActiveSseClient>();
const connectionsByIp = new Map<string, number>();

function decrementIpCount(ip: string): void {
  const current = connectionsByIp.get(ip) ?? 0;
  if (current <= 1) {
    connectionsByIp.delete(ip);
  } else {
    connectionsByIp.set(ip, current - 1);
  }
}

/**
 * Formats an SSE payload honoring store quantity-visibility rules.
 */
export function formatSseEventPayload(
  event: RealtimeEvent,
  showQuantity: boolean
): { eventName: string; data: Record<string, unknown> } {
  if (event.type === "stock.changed") {
    const data: Record<string, unknown> = {
      medicineId: event.medicineId,
      inStock: event.inStock,
    };
    if (showQuantity) {
      data.quantity = event.quantity;
    }
    return { eventName: "stock.changed", data };
  }

  return {
    eventName: "stock.refresh",
    data: { occurredAt: event.occurredAt },
  };
}

/**
 * Registers an SSE client for a store with per-IP connection capping and 25s heartbeats.
 */
export function attachStoreSseStream(
  req: Request,
  res: Response,
  storeId: string,
  showQuantity: boolean,
  options: { maxPerIp?: number; heartbeatMs?: number } = {}
): void {
  const ip = req.ip || "unknown";
  const maxPerIp = options.maxPerIp ?? MAX_SSE_CONNECTIONS_PER_IP;
  const heartbeatMs = options.heartbeatMs ?? SSE_HEARTBEAT_MS;
  const currentCount = connectionsByIp.get(ip) ?? 0;

  if (currentCount >= maxPerIp) {
    throw new AppError(
      429,
      "TOO_MANY_CONNECTIONS",
      "Too many active live-update streams from this IP"
    );
  }

  connectionsByIp.set(ip, currentCount + 1);

  res.status(200);
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();
  res.write(": connected\n\n");

  const unsubscribe = eventBus.subscribe(storeId, (event) => {
    if (res.writableEnded) return;
    const { eventName, data } = formatSseEventPayload(event, showQuantity);
    res.write(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`);
  });

  const heartbeat = setInterval(() => {
    if (res.writableEnded) return;
    res.write(": heartbeat\n\n");
  }, heartbeatMs);
  heartbeat.unref?.();

  const client: ActiveSseClient = { res, ip, heartbeat, unsubscribe };
  activeClients.add(client);

  let cleanedUp = false;
  const cleanup = (): void => {
    if (cleanedUp) return;
    cleanedUp = true;
    clearInterval(heartbeat);
    unsubscribe();
    activeClients.delete(client);
    decrementIpCount(ip);
  };

  req.on("close", cleanup);
  res.on("close", cleanup);
}

/**
 * Closes all open SSE connections gracefully during server shutdown.
 */
export function closeAllSseConnections(): void {
  for (const client of [...activeClients]) {
    clearInterval(client.heartbeat);
    client.unsubscribe();
    if (!client.res.writableEnded) {
      client.res.end();
    }
    activeClients.delete(client);
    decrementIpCount(client.ip);
  }
}

/**
 * Returns the number of currently active SSE clients (useful for diagnostics/tests).
 */
export function getActiveSseClientCount(): number {
  return activeClients.size;
}
