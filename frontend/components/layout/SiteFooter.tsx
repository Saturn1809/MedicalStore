"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import type { PublicStoreDisclosure } from "@/lib/types";

interface SiteFooterProps {
  store: PublicStoreDisclosure | null;
}

export function SiteFooter({ store }: SiteFooterProps) {
  const pathname = usePathname();

  if (pathname.startsWith("/admin")) {
    return null;
  }

  const storeName = store?.name ?? "Kanpur Medical Store";
  const primaryLicence = store?.licences[0]?.number;

  return (
    <footer className="mt-16 border-t border-[#E5E7EB] bg-[#F6F7F8] pb-24 lg:pb-0">
      <div className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-3">
          {/* Brand & Licence Note */}
          <div className="space-y-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-[#111827]"
            >
              <BrandLogo size="md" />
              <span className="text-[18px] font-bold tracking-[-0.025em]">
                {storeName}
              </span>
            </Link>
            <p className="text-[13px] leading-relaxed text-[#5B6472]">
              Licensed UP retail pharmacy providing genuine medicines,
              pharmacist-verified prescriptions, and transparent stock
              disclosure.
            </p>
            {primaryLicence && (
              <p className="tabular flex items-center gap-2 text-[12px] font-medium text-[#1B3B5C]">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                Licence: {primaryLicence}
              </p>
            )}
          </div>

          {/* Pharmacy Links */}
          <div>
            <h3 className="text-[14px] font-semibold text-[#111827]">
              Pharmacy
            </h3>
            <ul className="mt-3 space-y-2.5 text-[14px] text-[#5B6472]">
              <li>
                <Link href="/medicines" className="hover:text-[#1B3B5C]">
                  All Medicines
                </Link>
              </li>
              <li>
                <Link href="/licence" className="hover:text-[#1B3B5C]">
                  UP FSDA Licence &amp; Pharmacist
                </Link>
              </li>
              <li>
                <Link href="/visit" className="hover:text-[#1B3B5C]">
                  Store Address &amp; Hours
                </Link>
              </li>
              <li>
                <a href="#faq" className="hover:text-[#1B3B5C]">
                  Help &amp; FAQ
                </a>
              </li>
            </ul>
          </div>

          {/* Care Categories */}
          <div>
            <h3 className="text-[14px] font-semibold text-[#111827]">
              Categories
            </h3>
            <ul className="mt-3 space-y-2.5 text-[14px] text-[#5B6472]">
              <li>
                <Link href="/categories" className="hover:text-[#1B3B5C]">
                  All Categories
                </Link>
              </li>
              <li>
                <a href="#categories" className="hover:text-[#1B3B5C]">
                  Diabetic Care
                </a>
              </li>
              <li>
                <a href="#categories" className="hover:text-[#1B3B5C]">
                  Vitamins &amp; Supplements
                </a>
              </li>
              <li>
                <a href="#devices" className="hover:text-[#1B3B5C]">
                  Medical Devices
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-[#E5E7EB] pt-6 text-[12px] text-[#5B6472] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © 2026 {storeName}. Prescription (Rx) verification by a
            registered pharmacist is required before dispensing controlled or
            prescription medications. Information displayed is not a substitute
            for medical diagnosis.
          </p>
        </div>
      </div>
    </footer>
  );
}
