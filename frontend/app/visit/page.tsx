import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { StoreMapSection } from "@/components/sections/StoreMapSection";
import { fetchPublicStore } from "@/lib/api/public";

export const metadata: Metadata = {
  title: "Visit — Kanpur Medical Store",
  description:
    "Address, opening hours, phone number, map, and directions for Kanpur Medical Store.",
};

async function VisitContent() {
  const store = await fetchPublicStore();

  return (
    <>
      <h1 className="text-[30px] font-bold leading-tight tracking-[-0.02em] text-[#111827] sm:text-[36px]">
        Visit {store?.name ?? "Kanpur Medical Store"}
      </h1>
      <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-[#5B6472]">
        Find our licensed premises on the map, check opening hours, or call the
        pharmacy counter directly.
      </p>

      {store ? (
        <StoreMapSection store={store} />
      ) : (
        <div className="mt-6 rounded-3xl border border-[#E5E7EB] bg-[#F6F7F8] p-8 text-center text-[14px] text-[#5B6472]">
          Store location details are temporarily unavailable. Please ensure the
          backend API is connected.
        </div>
      )}
    </>
  );
}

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

        <Suspense
          fallback={
            <div className="space-y-4">
              <div className="h-10 w-80 animate-pulse rounded-xl bg-[#F1F3F5]" />
              <div className="h-96 animate-pulse rounded-3xl bg-[#F1F3F5]" />
            </div>
          }
        >
          <VisitContent />
        </Suspense>
      </div>
    </div>
  );
}
