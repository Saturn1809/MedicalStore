import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { MedicineBrowser } from "@/components/MedicineBrowser";
import { MedicineListSkeleton } from "@/components/ui/Skeleton";
import { fetchPublicMedicines, fetchPublicStore } from "@/lib/api/public";
import { formatShortDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Medicines — Kanpur Medical Store",
  description:
    "Search available medicines, pricing, and live stock status at Kanpur Medical Store.",
};

interface MedicinesPageProps {
  searchParams: Promise<{ q?: string }>;
}

async function MedicinesContent({ searchParams }: MedicinesPageProps) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim() : "";

  const [store, initialPage] = await Promise.all([
    fetchPublicStore(),
    fetchPublicMedicines({ q: query, limit: 20 }).catch(() => ({
      medicines: [],
      nextCursor: null,
      limit: 20,
    })),
  ]);

  return (
    <>
      <p className="tabular mt-1.5 text-[14px] font-medium text-[#5B6472]">
        {store?.stockVerifiedAt
          ? `Stock last verified ${formatShortDate(store.stockVerifiedAt)} · Live catalog from database`
          : "Live catalog from database"}
      </p>

      <div className="mt-6">
        <MedicineBrowser
          initialMedicines={initialPage.medicines}
          initialNextCursor={initialPage.nextCursor}
          initialQuery={query}
          storeType={store?.type ?? "retail"}
          showQuantity={store?.settings.showQuantity ?? false}
        />
      </div>
    </>
  );
}

export default function MedicinesPage({ searchParams }: MedicinesPageProps) {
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

      <Suspense
        fallback={
          <div className="mt-6">
            <MedicineListSkeleton rows={10} />
          </div>
        }
      >
        <MedicinesContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
