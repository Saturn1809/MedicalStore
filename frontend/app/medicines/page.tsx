import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { MedicineBrowser } from "@/components/MedicineBrowser";
import { MedicineListSkeleton } from "@/components/ui/Skeleton";
import { getDummyMedicines } from "@/lib/dummy-catalog";
import { formatShortDate } from "@/lib/format";
import { MOCK_STORE } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: `Medicines — ${MOCK_STORE.name}`,
  description: `Search available medicines, pricing, and stock status at ${MOCK_STORE.name}.`,
};

export default function MedicinesPage() {
  const medicines = getDummyMedicines(2000);

  return (
    <div className="mx-auto max-w-[960px] pt-8 pb-10 sm:pt-12 sm:pb-14">
      <Link
        href="/"
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#5B6472] hover:text-[#1B3B5C]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to home
      </Link>

      <h1 className="text-[30px] font-bold leading-tight tracking-[-0.02em] text-[#111827] sm:text-[36px]">
        Medicines &amp; Stock
      </h1>
      <p className="tabular mt-1.5 text-[14px] font-medium text-[#5B6472]">
        Stock last verified {formatShortDate(MOCK_STORE.stockVerifiedAt)} ·
        2,000 dummy SKUs loaded for pagination &amp; search testing
      </p>

      <div className="mt-6">
        <Suspense fallback={<MedicineListSkeleton rows={10} />}>
          <MedicineBrowser
            initialMedicines={medicines}
            storeType={MOCK_STORE.type}
            showQuantity={MOCK_STORE.settings.showQuantity}
          />
        </Suspense>
      </div>
    </div>
  );
}
