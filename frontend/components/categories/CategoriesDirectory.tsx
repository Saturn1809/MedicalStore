"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, MagnifyingGlass, X } from "@phosphor-icons/react";
import { PHARMACY_CATEGORIES } from "@/data/categories";

export function CategoriesDirectory() {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PHARMACY_CATEGORIES;
    return PHARMACY_CATEGORIES.filter((cat) =>
      cat.name.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div>
      {/* Search bar */}
      <div className="relative max-w-md">
        <MagnifyingGlass className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-[#5B6472]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search categories..."
          aria-label="Search pharmacy categories"
          className="h-12 w-full rounded-full border border-[#E5E7EB] bg-white pr-11 pl-11 text-[15px] text-[#111827] placeholder:text-[#5B6472] focus:border-[#1B3B5C] focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear category search"
            className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[#5B6472] hover:bg-[#F6F7F8]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <p className="tabular mt-4 text-[14px] font-medium text-[#5B6472]">
        Showing {filtered.length} categories
      </p>

      {filtered.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-[#E5E7EB] bg-white p-10 text-center">
          <p className="text-[16px] font-semibold text-[#111827]">
            No categories matched &ldquo;{query}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="mt-4 h-10 rounded-full bg-[#1B3B5C] px-6 text-[13px] font-semibold text-white"
          >
            Show all categories
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {filtered.map((cat) => (
            <Link
              key={cat.id}
              href={`/medicines?q=${encodeURIComponent(cat.searchQuery)}`}
              className="group relative flex h-[250px] flex-col justify-between overflow-hidden rounded-[22px] p-4 shadow-[0_6px_20px_rgba(17,24,39,0.05)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(17,24,39,0.11)]"
              style={{ backgroundColor: cat.bg }}
            >
              {/* Full-bleed seamless pastel product packaging image */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cat.image}
                alt={cat.name}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom transition-transform duration-300 group-hover:scale-105"
              />

              <h2
                className="relative z-10 text-[15px] font-bold leading-[1.2] tracking-[-0.01em]"
                style={{ color: cat.titleColor }}
              >
                {cat.name}
              </h2>

              <div className="relative z-10 flex items-center justify-between text-[11px] font-bold">
                <span
                  className="tabular rounded-full bg-white/85 px-2.5 py-0.5 backdrop-blur-sm"
                  style={{ color: cat.titleColor }}
                >
                  {cat.itemCount} items
                </span>
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 shadow-sm transition-transform group-hover:translate-x-0.5"
                  style={{ color: cat.titleColor }}
                >
                  <ArrowRight className="h-3.5 w-3.5" weight="bold" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
