import { API_BASE_URL, STORE_SLUG } from "./client";
import type { PublicMedicine, PublicStoreDisclosure } from "@/lib/types";

export interface PublicMedicinesPage {
  medicines: PublicMedicine[];
  nextCursor: string | null;
  limit: number;
}

/**
 * Fetches the public UP FSDA store disclosure from the backend API.
 * Returns `null` when the backend is unavailable or the store is not found.
 */
export async function fetchPublicStore(
  slug: string = STORE_SLUG
): Promise<PublicStoreDisclosure | null> {
  try {
    const res = await fetch(
      `${API_BASE_URL}/public/stores/${encodeURIComponent(slug)}`,
      { cache: "no-store" }
    );
    if (!res.ok) return null;

    const json = (await res.json()) as {
      data?: { store?: PublicStoreDisclosure };
    };
    return json.data?.store ?? null;
  } catch {
    return null;
  }
}

/**
 * Fetches a cursor-paginated page of public medicines from the backend API.
 */
export async function fetchPublicMedicines(options: {
  q?: string;
  cursor?: string | null;
  limit?: number;
  slug?: string;
  signal?: AbortSignal;
}): Promise<PublicMedicinesPage> {
  const slug = options.slug ?? STORE_SLUG;
  const limit = Math.min(100, Math.max(1, options.limit ?? 20));
  const params = new URLSearchParams();
  params.set("limit", String(limit));
  if (options.q?.trim()) {
    params.set("q", options.q.trim());
  }
  if (options.cursor) {
    params.set("cursor", options.cursor);
  }

  const res = await fetch(
    `${API_BASE_URL}/public/stores/${encodeURIComponent(slug)}/medicines?${params.toString()}`,
    {
      cache: "no-store",
      signal: options.signal,
    }
  );

  if (!res.ok) {
    throw new Error(`Failed to fetch medicines (${res.status})`);
  }

  const json = (await res.json()) as {
    data?: { medicines?: PublicMedicine[] };
    meta?: { nextCursor?: string | null; limit?: number };
  };

  return {
    medicines: json.data?.medicines ?? [],
    nextCursor: json.meta?.nextCursor ?? null,
    limit: json.meta?.limit ?? limit,
  };
}
