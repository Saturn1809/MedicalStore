import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { StoreMapSection } from "@/components/sections/StoreMapSection";
import { MOCK_STORE } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: `Visit — ${MOCK_STORE.name}`,
  description: `Address, opening hours, phone number, map, and directions for ${MOCK_STORE.name}.`,
};

export default function VisitPage() {
  return (
    <div className="mx-auto max-w-[1380px] pt-8 pb-10 sm:pt-12 sm:pb-14">
      <div className="mb-2">
        <Link
          href="/"
          className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#5B6472] hover:text-[#1B3B5C]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </Link>

        <h1 className="text-[30px] font-bold leading-tight tracking-[-0.02em] text-[#111827] sm:text-[36px]">
          Visit {MOCK_STORE.name}
        </h1>
        <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-[#5B6472]">
          Find our licensed premises on the map, check opening hours, or call
          the pharmacy counter directly.
        </p>
      </div>

      <StoreMapSection />
    </div>
  );
}
