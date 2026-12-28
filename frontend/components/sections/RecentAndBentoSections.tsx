"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CATALOG_CATEGORIES, CATALOG_PRODUCTS } from "@/data/catalog";
import { ProductCard } from "@/components/commerce/ProductCard";
import { useStore } from "@/components/commerce/StoreProvider";

export function RecentAndBentoSections() {
  const { selectedCategory, setSelectedCategory, searchQuery } = useStore();

  const recentPool =
    selectedCategory === "all" && !searchQuery.trim()
      ? CATALOG_PRODUCTS.filter((p) => p.recent)
      : CATALOG_PRODUCTS.filter((p) => {
          const catOk =
            selectedCategory === "all" || p.category === selectedCategory;
          const q = searchQuery.trim().toLowerCase();
          const searchOk =
            !q ||
            p.title.toLowerCase().includes(q) ||
            p.genericName.toLowerCase().includes(q) ||
            p.manufacturer.toLowerCase().includes(q);
          return catOk && searchOk;
        });

  return (
    <>
      {/* 5. Recent Products (2-Column mobile / 4-Column desktop) */}
      <section id="recent-products" className="mx-auto max-w-[1380px] pt-12 sm:pt-16">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[#111827] sm:text-[28px]">
              Recent products
            </h2>
            {selectedCategory !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className="rounded-full bg-[#EEF3F7] px-3 py-1 text-[12px] font-semibold text-[#1B3B5C] hover:bg-[#E2EBF2]"
              >
                {CATALOG_CATEGORIES.find((c) => c.id === selectedCategory)?.name}{" "}
                ×
              </button>
            )}
          </div>

          <Link
            href="/medicines"
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#111827] hover:text-[#1B3B5C] sm:gap-1.5 sm:text-[14px]"
          >
            <span>View all</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {recentPool.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-[#E5E7EB] bg-[#F6F7F8] p-8 text-center">
            <p className="text-[15px] font-semibold text-[#111827]">
              No matching products found
            </p>
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className="mt-4 h-10 rounded-full bg-[#1B3B5C] px-5 text-[13px] font-semibold text-white"
            >
              Show all products
            </button>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:gap-5 lg:grid-cols-4 lg:gap-6">
            {recentPool.slice(0, 8).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 6. Bento Spotlight Grid — Devices & Essentials */}
      <section id="devices" className="mx-auto max-w-[1380px] pt-12 sm:pt-16">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-12 md:grid-rows-2">
          {/* Top-left: Lens Case Tweezers */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-[#F3F8FB] p-4 sm:rounded-3xl sm:p-6 md:col-span-4">
            <div>
              <h3 className="text-[16px] font-bold leading-snug text-[#111827] sm:text-[22px]">
                Lens Case <span className="text-[#2C5E8A]">Tweezers</span>
              </h3>
              <p className="mt-1 hidden text-[13px] text-[#5B6472] sm:block">
                Hygienic contact lens storage &amp; applicator kits.
              </p>
            </div>
            <Link
              href="/medicines"
              className="mt-4 inline-flex w-fit items-center rounded-full bg-white px-3 py-1 text-[10px] font-bold tracking-wider text-[#2C5E8A] uppercase shadow-sm hover:bg-[#E6F2F8] sm:mt-6 sm:px-4 sm:py-1.5 sm:text-[11px]"
            >
              View
            </Link>
          </div>

          {/* Center tall: Medical Device */}
          <div className="relative col-span-2 flex min-h-[210px] flex-col items-center justify-center overflow-hidden rounded-2xl bg-[#E6F2F8] p-5 text-center sm:min-h-[300px] sm:rounded-3xl sm:p-6 md:col-span-4 md:row-span-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/bento-devices.jpg"
              alt="Diagnostic medical devices flat-lay"
              className="absolute inset-0 h-full w-full object-cover opacity-80"
            />
            <div className="relative z-10 rounded-2xl bg-white/90 px-5 py-4 backdrop-blur-sm sm:px-6 sm:py-5">
              <h3 className="text-[22px] font-bold text-[#111827] sm:text-[26px]">
                Medical <span className="text-[#2C5E8A]">Device</span>
              </h3>
              <p className="mt-1 text-[12px] text-[#5B6472] sm:text-[13px]">
                Digital monitors &amp; home diagnostics
              </p>
              <Link
                href="/medicines"
                className="mt-3 inline-flex h-8 items-center rounded-full bg-[#2C5E8A] px-4 text-[11px] font-bold tracking-wide text-white uppercase hover:bg-[#1B3B5C] sm:mt-4 sm:h-9 sm:px-5 sm:text-[12px]"
              >
                Browse
              </Link>
            </div>
          </div>

          {/* Top-right: Elevate Your Smile */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-[#EEF3F7] p-4 sm:rounded-3xl sm:p-6 md:col-span-4">
            <div>
              <h3 className="text-[16px] font-bold leading-snug text-[#111827] sm:text-[22px]">
                Elevate Your <span className="text-[#1B3B5C]">Smile</span>
              </h3>
              <p className="mt-1 hidden text-[13px] text-[#5B6472] sm:block">
                Oral care essentials, antiseptic rinses &amp; aligner care.
              </p>
            </div>
            <Link
              href="/medicines"
              className="mt-4 inline-flex w-fit items-center rounded-full bg-[#1B3B5C] px-3 py-1 text-[10px] font-bold tracking-wider text-white uppercase hover:bg-[#132B43] sm:mt-6 sm:px-4 sm:py-1.5 sm:text-[11px]"
            >
              View
            </Link>
          </div>

          {/* Bottom-left: Sale Up to 30% Off */}
          <div className="flex flex-col justify-between rounded-2xl bg-[#E2EBF2] p-4 sm:rounded-3xl sm:p-6 md:col-span-4">
            <div>
              <span className="inline-block rounded-full bg-[#E8B84B] px-2 py-0.5 text-[10px] font-bold text-[#111827] sm:px-2.5 sm:text-[11px]">
                Seasonal
              </span>
              <h3 className="tabular mt-1.5 text-[18px] font-bold leading-tight text-[#111827] sm:mt-2 sm:text-[26px]">
                Up to <span className="text-[#1B3B5C]">30% Off</span>
              </h3>
            </div>
            <a
              href="#deals"
              className="mt-4 inline-flex w-fit items-center rounded-full bg-[#111827] px-3 py-1 text-[10px] font-bold tracking-wider text-white uppercase hover:bg-[#1B3B5C] sm:mt-5 sm:px-4 sm:py-1.5 sm:text-[11px]"
            >
              View
            </a>
          </div>

          {/* Bottom-right: Syringe & Consumables */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-[#F6F7F8] p-4 sm:rounded-3xl sm:p-6 md:col-span-4">
            <div>
              <h3 className="text-[16px] font-bold leading-snug text-[#111827] sm:text-[22px]">
                Syringe <span className="text-[#2C5E8A]">V.6</span>
              </h3>
              <p className="mt-1 hidden text-[13px] text-[#5B6472] sm:block">
                Sterile single-use clinical consumables &amp; first-aid packs.
              </p>
            </div>
            <Link
              href="/medicines"
              className="mt-4 inline-flex w-fit items-center rounded-full border border-[#2C5E8A] px-3 py-1 text-[10px] font-bold tracking-wider text-[#2C5E8A] uppercase hover:bg-[#E6F2F8] sm:mt-5 sm:px-4 sm:py-1.5 sm:text-[11px]"
            >
              View
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
