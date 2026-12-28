"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { formatPaiseToRupees } from "@/lib/format";
import { PublicMedicine, StoreType } from "@/lib/types";
import { usePharmacyStore } from "@/store/usePharmacyStore";
import { Pagination } from "@/components/ui/Pagination";
import { MedicineListSkeleton } from "@/components/ui/Skeleton";

interface MedicineBrowserProps {
  initialMedicines: PublicMedicine[];
  storeType: StoreType;
  showQuantity: boolean;
}

/**
 * Full-width divided medicine list with:
 * - Zustand-managed pagination, pageSize, and search query
 * - Debounced search synced with ?q=
 * - Skeleton loader transition during search / page changes
 * - Strict UP FSDA retail vs hospital (PTR/PTC) visibility rules
 */
export function MedicineBrowser({
  initialMedicines,
  storeType,
  showQuantity,
}: MedicineBrowserProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") ?? "";

  const { page, pageSize, setPage, setPageSize } = usePharmacyStore();
  const [prevUrlQ, setPrevUrlQ] = useState(initialQ);
  const [inputValue, setInputValue] = useState(initialQ);
  const [query, setQuery] = useState(initialQ);
  const [isLoading, setIsLoading] = useState(false);
  const listTopRef = useRef<HTMLDivElement>(null);

  // Sync local search state when navigating to a new /medicines?q=... URL while mounted
  if (initialQ !== prevUrlQ) {
    setPrevUrlQ(initialQ);
    setInputValue(initialQ);
    setQuery(initialQ);
  }

  // 250ms debounce + URL ?q= sync + subtle skeleton feedback
  useEffect(() => {
    const trimmed = inputValue.trim();
    if (trimmed === query) return;

    const timer = setTimeout(() => {
      setQuery(trimmed);
      setPrevUrlQ(trimmed);
      setPage(1);
      setIsLoading(false);

      const params = new URLSearchParams(searchParams.toString());
      if (trimmed) {
        params.set("q", trimmed);
      } else {
        params.delete("q");
      }
      const next = params.toString();
      router.replace(next ? `/medicines?${next}` : "/medicines", {
        scroll: false,
      });
    }, 250);

    return () => clearTimeout(timer);
  }, [inputValue, query, router, searchParams, setPage]);

  const filtered = useMemo(() => {
    const needle = query.toLowerCase();
    if (!needle) return initialMedicines;
    // Anchored prefix matching so typing "e" returns Electral/Ecosprin/Eltroxin
    // instead of every medicine containing the letter "e"
    return initialMedicines.filter((med) => {
      const brand = med.brandName.toLowerCase();
      const generic = med.genericName.toLowerCase();
      const sku = med.sku.toLowerCase();
      const mfg = med.manufacturer.toLowerCase();
      return (
        brand.startsWith(needle) ||
        generic.startsWith(needle) ||
        sku.startsWith(needle) ||
        (needle.length >= 3 && mfg.includes(needle))
      );
    });
  }, [initialMedicines, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const handlePageChange = (nextPage: number) => {
    setIsLoading(true);
    setPage(nextPage);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => setIsLoading(false), 180);
  };

  const handlePageSizeChange = (nextSize: number) => {
    setIsLoading(true);
    setPageSize(nextSize);
    setTimeout(() => setIsLoading(false), 180);
  };

  const handleSearchInput = (val: string) => {
    setInputValue(val);
    setIsLoading(val.trim() !== query);
  };

  return (
    <div ref={listTopRef}>
      {/* Sticky search bar below top pill header */}
      <div className="sticky top-[74px] z-20 bg-white/95 py-3 backdrop-blur-sm lg:top-[80px]">
        <label htmlFor="medicine-search" className="sr-only">
          Search medicines by brand, generic name, manufacturer, or SKU
        </label>
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-4 h-5 w-5 text-[#5B6472]"
            strokeWidth={1.8}
          />
          <input
            id="medicine-search"
            type="search"
            value={inputValue}
            onChange={(e) => handleSearchInput(e.target.value)}
            placeholder="Search brand, generic, manufacturer, or SKU"
            maxLength={60}
            className="h-12 w-full rounded-full border border-[#E5E7EB] bg-[#F6F7F8] pr-12 pl-11 text-[15px] text-[#111827] placeholder:text-[#5B6472] focus:border-[#1B3B5C] focus:bg-white focus:outline-none"
          />
          {inputValue && (
            <button
              type="button"
              onClick={() => handleSearchInput("")}
              aria-label="Clear search"
              className="absolute right-1.5 flex h-9 w-9 items-center justify-center rounded-full text-[#5B6472] hover:text-[#111827]"
            >
              <X className="h-4 w-4" strokeWidth={1.8} />
            </button>
          )}
        </div>
      </div>

      {/* Results count */}
      <p className="tabular mt-3 mb-2.5 text-[14px] font-medium leading-[20px] text-[#5B6472]">
        {filtered.length.toLocaleString("en-IN")}{" "}
        {filtered.length === 1 ? "medicine" : "medicines"}
        {query ? ` matching “${query}”` : " in catalog"}
      </p>

      {/* Skeleton / Empty / List */}
      {isLoading ? (
        <MedicineListSkeleton rows={Math.min(pageSize, 8)} />
      ) : pageItems.length === 0 ? (
        <div className="rounded-2xl border border-[#E5E7EB] bg-white px-5 py-12 text-center">
          <p className="text-[16px] font-semibold text-[#111827]">
            No medicine matches that name
          </p>
          <p className="mt-1 text-[14px] text-[#5B6472]">
            Try a shorter brand name, the generic salt name, or clear the search.
          </p>
          {inputValue && (
            <button
              type="button"
              onClick={() => handleSearchInput("")}
              className="mt-4 inline-flex h-11 items-center rounded-full border border-[#1B3B5C] px-6 text-[14px] font-semibold text-[#1B3B5C] hover:bg-[#EEF3F7]"
            >
              Clear search
            </button>
          )}
        </div>
      ) : (
        <ul className="divide-y divide-[#E5E7EB] overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
          {pageItems.map((med) => (
            <li
              key={med.id}
              className="flex items-start justify-between gap-4 px-5 py-4 transition-colors hover:bg-[#F6F7F8]/70"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-2">
                  <h2 className="text-[15px] font-semibold leading-[22px] text-[#111827]">
                    {med.brandName}
                  </h2>
                  <span className="tabular text-[11px] font-medium text-[#5B6472]">
                    {med.sku}
                  </span>
                </div>
                <p className="mt-0.5 text-[13px] leading-[19px] text-[#5B6472]">
                  {med.genericName}
                </p>
                <p className="mt-0.5 text-[13px] leading-[19px] text-[#5B6472]">
                  {med.manufacturer}
                  {med.packSize ? ` · ${med.packSize}` : ""}
                </p>

                {storeType === "hospital" && (
                  <p className="tabular mt-1.5 text-[13px] font-medium leading-[19px] text-[#111827]">
                    PTR:{" "}
                    {typeof med.ptrPaise === "number"
                      ? formatPaiseToRupees(med.ptrPaise)
                      : "—"}
                    {" · "}
                    PTC:{" "}
                    {typeof med.ptcPaise === "number"
                      ? formatPaiseToRupees(med.ptcPaise)
                      : "—"}
                  </p>
                )}
              </div>

              <div className="shrink-0 text-right">
                <span
                  className={`inline-block rounded-full px-2.5 py-1 text-[12px] font-semibold leading-none ${
                    med.inStock
                      ? "bg-[#EEF3F7] text-[#1B3B5C]"
                      : "bg-red-50 text-[#B42318]"
                  }`}
                >
                  {med.inStock ? "In stock" : "Out of stock"}
                </span>
                {showQuantity && typeof med.quantity === "number" && (
                  <p className="tabular mt-1 text-[12px] text-[#5B6472]">
                    {med.quantity} packs
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={filtered.length}
        pageSize={pageSize}
        onPageChange={handlePageChange}
        onPageSizeChange={handlePageSizeChange}
      />
    </div>
  );
}
