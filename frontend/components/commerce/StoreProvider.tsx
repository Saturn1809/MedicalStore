"use client";

import { usePharmacyStore } from "@/store/usePharmacyStore";

/**
 * Thin compatibility wrapper so existing components calling `useStore()`
 * read and write directly from the Zustand store without React Context overhead.
 */
export function StoreProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function useStore() {
  return usePharmacyStore();
}
