"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

function getVisiblePages(current: number, total: number): Array<number | "dots"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | "dots"> = [1];
  if (current > 3) pages.push("dots");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i += 1) pages.push(i);
  if (current < total - 2) pages.push("dots");
  pages.push(total);
  return pages;
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  if (totalItems === 0) return null;

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, page * pageSize);
  const pages = getVisiblePages(page, totalPages);

  return (
    <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-3 text-[13px] text-[#5B6472]">
        <p className="tabular">
          Showing <span className="font-semibold text-[#111827]">{startItem}</span>–
          <span className="font-semibold text-[#111827]">{endItem}</span> of{" "}
          <span className="font-semibold text-[#111827]">{totalItems}</span>
        </p>

        <div className="flex items-center gap-1.5">
          <label htmlFor="page-size" className="text-[12px]">
            Per page:
          </label>
          <select
            id="page-size"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="h-8 rounded-lg border border-[#E5E7EB] bg-[#F6F7F8] px-2 text-[12px] font-semibold text-[#111827] focus:border-[#1B3B5C] focus:outline-none"
          >
            {[20, 40, 60].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>
      </div>

      <nav aria-label="Pagination" className="flex items-center gap-1">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] text-[#111827] transition-colors hover:bg-[#EEF3F7] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {pages.map((item, idx) =>
          item === "dots" ? (
            <span
              key={`dots-${idx}`}
              className="px-1.5 text-[13px] text-[#5B6472]"
            >
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              aria-current={item === page ? "page" : undefined}
              className={`tabular flex h-9 min-w-9 items-center justify-center rounded-full px-2 text-[13px] font-semibold transition-colors ${
                item === page
                  ? "bg-[#1B3B5C] text-white"
                  : "text-[#5B6472] hover:bg-[#EEF3F7] hover:text-[#111827]"
              }`}
            >
              {item}
            </button>
          )
        )}

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] text-[#111827] transition-colors hover:bg-[#EEF3F7] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </nav>
    </div>
  );
}
