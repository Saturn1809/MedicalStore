export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:5000/api/v1";

export const STORE_SLUG =
  process.env.NEXT_PUBLIC_STORE_SLUG ?? "kanpur-medical-store";

export interface ApiErrorPayload {
  code: string;
  message: string;
  details: unknown;
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details: unknown;

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = payload.code;
    this.details = payload.details;
  }
}

export interface ApiEnvelope<T> {
  data: T;
  meta: Record<string, unknown>;
}

/**
 * Shared API client configured with credentials, 10s timeout, and standardized error mapping.
 */
export async function apiRequest<T>(
  path: string,
  options: RequestInit & { idempotencyKey?: string } = {}
): Promise<ApiEnvelope<T>> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  const headers = new Headers(options.headers);
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }
  if (options.idempotencyKey) {
    headers.set("Idempotency-Key", options.idempotencyKey);
  }

  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      credentials: "include",
      signal: controller.signal,
    });

    const json = (await res.json().catch(() => null)) as
      | ApiEnvelope<T>
      | { error?: ApiErrorPayload }
      | null;

    if (!res.ok) {
      const errPayload: ApiErrorPayload =
        json && "error" in json && json.error
          ? json.error
          : {
              code: `HTTP_${res.status}`,
              message: "Request failed. Please try again.",
              details: null,
            };
      throw new ApiClientError(res.status, errPayload);
    }

    return json as ApiEnvelope<T>;
  } catch (err) {
    if (err instanceof ApiClientError) {
      throw err;
    }
    if (err instanceof Error && err.name === "AbortError") {
      throw new ApiClientError(408, {
        code: "REQUEST_TIMEOUT",
        message: "The server took too long to respond.",
        details: null,
      });
    }
    throw new ApiClientError(0, {
      code: "NETWORK_ERROR",
      message: "Unable to reach the pharmacy server.",
      details: null,
    });
  } finally {
    clearTimeout(timeout);
  }
}

export function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
