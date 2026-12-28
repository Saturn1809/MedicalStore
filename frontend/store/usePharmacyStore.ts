"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { CategoryId, SERVICE_LOCATIONS } from "@/data/catalog";

interface PharmacyState {
  wishlist: string[];
  location: string;
  selectedCategory: CategoryId;
  searchQuery: string;
  page: number;
  pageSize: number;
  setLocation: (location: string) => void;
  setSelectedCategory: (category: CategoryId) => void;
  setSearchQuery: (query: string) => void;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
  toggleWishlist: (productId: string) => void;
  resetFilters: () => void;
}

/**
 * Global client state powered by Zustand with safe localStorage persistence
 * for saved medicines and selected Kanpur PIN code.
 */
export const usePharmacyStore = create<PharmacyState>()(
  persist(
    (set) => ({
      wishlist: [],
      location: SERVICE_LOCATIONS[0]!,
      selectedCategory: "all",
      searchQuery: "",
      page: 1,
      pageSize: 20,

      setLocation: (location) => set({ location }),
      setSelectedCategory: (selectedCategory) =>
        set({ selectedCategory, page: 1 }),
      setSearchQuery: (searchQuery) => set({ searchQuery, page: 1 }),
      setPage: (page) => set({ page }),
      setPageSize: (pageSize) => set({ pageSize, page: 1 }),
      toggleWishlist: (productId) =>
        set((state) => ({
          wishlist: state.wishlist.includes(productId)
            ? state.wishlist.filter((id) => id !== productId)
            : [...state.wishlist, productId],
        })),
      resetFilters: () =>
        set({ selectedCategory: "all", searchQuery: "", page: 1 }),
    }),
    {
      name: "kanpur-medical-store-zustand",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        wishlist: state.wishlist,
        location: state.location,
      }),
    }
  )
);
