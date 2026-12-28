import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CategoriesDirectory } from "@/components/categories/CategoriesDirectory";
import { fetchPublicStore } from "@/lib/api/public";

export const metadata: Metadata = {
  title: "Categories — Kanpur Medical Store",
  description:
    "Browse all pharmacy categories available at Kanpur Medical Store.",
};

async function CategoriesIntro() {
  const store = await fetchPublicStore();
  return (
    <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-[#5B6472]">
      Explore curated categories at {store?.name ?? "Kanpur Medical Store"}.
      Select any category to view matching medicines and weekly verified stock.
    </p>
  );
}

export default function CategoriesPage() {
  return (
    <div className="mx-auto max-w-[1380px] pt-8 pb-12 sm:pt-12 sm:pb-16">
      <Link
        href="/"
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#5B6472] hover:text-[#1B3B5C]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to home
      </Link>

      <h1 className="text-[30px] font-bold leading-tight tracking-[-0.02em] text-[#111827] sm:text-[38px]">
        All Pharmacy Categories
      </h1>

      <Suspense
        fallback={
          <div className="mt-2 h-5 w-96 max-w-full animate-pulse rounded bg-[#F1F3F5]" />
        }
      >
        <CategoriesIntro />
      </Suspense>

      <div className="mt-7">
        <CategoriesDirectory />
      </div>
    </div>
  );
}
