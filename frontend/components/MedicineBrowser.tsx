"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { fetchPublicMedicines } from "@/lib/api/public";
import { formatPaiseToRupees } from "@/lib/format";
import type { PublicMedicine, StoreType } from "@/lib/types";
import { MedicineListSkeleton } from "@/components/ui/Skeleton";

interface MedicineBrowserProps {
  initialMedicines: PublicMedicine[];
  initialNextCursor: string | null;
  initialQuery?: string;
  storeType: StoreType;
  showQuantity: boolean;
}

const PAGE_SIZE_OPTIONS = [20, 40, 60] as const;

/**
 * Backend-driven medicine browser using live cursor pagination and debounced
 * search against `GET /api/v1/public/stores/:slug/medicines`.
 */
export function MedicineBrowser({
  initialMedicines,
  initialNextCursor,
  initialQuery = "",
  storeType,
  showQuantity,
}: MedicineBrowserProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlQ = searchParams.get("q") ?? initialQuery;

  const [prevUrlQ, setPrevUrlQ] = useState(urlQ);
  const [inputValue, setInputValue] = useState(urlQ);
  const [query, setQuery] = useState(urlQ);
  const [pageSize, setPageSize] = useState<number>(20);
  const [items, setItems] = useState<PublicMedicine[]>(initialMedicines);
  const [nextCursor, setNextCursor] = useState<string | null>(initialNextCursor);
  const [cursorStack, setCursorStack] = useState<Array<string | null>>([]);
  const [currentCursor, setCurrentCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listTopRef = useRef<HTMLDivElement>(null);
  const didMountRef = useRef(false);

  // Sync local search state when navigating to a new /medicines?q=... URL while mounted
  if (urlQ !== prevUrlQ) {
    setPrevUrlQ(urlQ);
    setInputValue(urlQ);
    setQuery(urlQ);
    setCursorStack([]);
    setCurrentCursor(null);
  }

  // 250ms debounce for typing -> updates active query & URL ?q=
  useEffect(() => {
    const trimmed = inputValue.trim();
    if (trimmed === query) return;

    const timer = setTimeout(() => {
      setQuery(trimmed);
      setPrevUrlQ(trimmed);
      setCursorStack([]);
      setCurrentCursor(null);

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
  }, [inputValue, query, router, searchParams]);

  // Fetch from live backend API whenever query, cursor, or pageSize changes
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }

    const controller = new AbortController();
    Promise.resolve()
      .then(() => {
        if (!controller.signal.aborted) {
          setIsLoading(true);
          setError(null);
        }
        return fetchPublicMedicines({
          q: query,
          cursor: currentCursor,
          limit: pageSize,
          signal: controller.signal,
        });
      })
      .then((res) => {
        if (controller.signal.aborted) return;
        setItems(res.medicines);
        setNextCursor(res.nextCursor);
        setIsLoading(false);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setError("Unable to load medicines from the backend right now.");
        setItems([]);
        setNextCursor(null);
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [query, currentCursor, pageSize]);

  const handleNextPage = () => {
    if (!nextCursor) return;
    setCursorStack((prev) => [...prev, currentCursor]);
    setCurrentCursor(nextCursor);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handlePrevPage = () => {
    if (cursorStack.length === 0) return;
    const prevStack = cursorStack.slice(0, -1);
    const prevCursor = cursorStack[cursorStack.length - 1] ?? null;
    setCursorStack(prevStack);
    setCurrentCursor(prevCursor);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handlePageSizeChange = (nextSize: number) => {
    setPageSize(nextSize);
    setCursorStack([]);
    setCurrentCursor(null);
  };

  const currentPageNumber = cursorStack.length + 1;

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
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Search brand, generic, manufacturer, or SKU"
            maxLength={60}
            className="h-12 w-full rounded-full border border-[#E5E7EB] bg-[#F6F7F8] pr-12 pl-11 text-[15px] text-[#111827] placeholder:text-[#5B6472] focus:border-[#1B3B5C] focus:bg-white focus:outline-none"
          />
          {inputValue && (
            <button
              type="button"
              onClick={() => setInputValue("")}
              aria-label="Clear search"
              className="absolute right-1.5 flex h-9 w-9 items-center justify-center rounded-full text-[#5B6472] hover:text-[#111827]"
            >
              <X className="h-4 w-4" strokeWidth={1.8} />
            </button>
          )}
        </div>
      </div>

      {/* Results meta & page size */}
      <div className="mt-3 mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <p className="tabular text-[14px] font-medium leading-[20px] text-[#5B6472]">
          Showing {items.length} {items.length === 1 ? "medicine" : "medicines"}
          {query ? ` matching “${query}”` : ""} · Page {currentPageNumber}
        </p>

        <div className="flex items-center gap-1.5 text-[12px] text-[#5B6472]">
          <span>Per page:</span>
          {PAGE_SIZE_OPTIONS.map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => handlePageSizeChange(size)}
              className={`rounded-full px-2.5 py-1 font-semibold transition-colors ${
                pageSize === size
                  ? "bg-[#1B3B5C] text-white"
                  : "bg-[#F6F7F8] text-[#5B6472] hover:bg-[#EEF3F7] hover:text-[#1B3B5C]"
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Skeleton / Error / Empty / List */}
      {isLoading ? (
        <MedicineListSkeleton rows={Math.min(pageSize, 8)} />
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-10 text-center">
          <p className="text-[15px] font-semibold text-[#B42318]">{error}</p>
          <button
            type="button"
            onClick={() => setPageSize((s) => s)}
            className="mt-3 inline-flex h-10 items-center rounded-full border border-[#B42318] px-5 text-[13px] font-semibold text-[#B42318] hover:bg-white"
          >
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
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
              onClick={() => setInputValue("")}
              className="mt-4 inline-flex h-11 items-center rounded-full border border-[#1B3B5C] px-6 text-[14px] font-semibold text-[#1B3B5C] hover:bg-[#EEF3F7]"
            >
              Clear search
            </button>
          )}
        </div>
      ) : (
        <ul className="divide-y divide-[#E5E7EB] overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
          {items.map((med) => (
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

      {/* Cursor pagination controls */}
      {(cursorStack.length > 0 || nextCursor) && (
        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={cursorStack.length === 0 || isLoading}
            onClick={handlePrevPage}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 text-[13px] font-semibold text-[#111827] hover:border-[#1B3B5C] hover:text-[#1B3B5C] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Previous</span>
          </button>

          <span className="tabular text-[13px] font-medium text-[#5B6472]">
            Page {currentPageNumber}
          </span>

          <button
            type="button"
            disabled={!nextCursor || isLoading}
            onClick={handleNextPage}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 text-[13px] font-semibold text-[#111827] hover:border-[#1B3B5C] hover:text-[#1B3B5C] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
