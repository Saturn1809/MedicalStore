import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  FileBadge2,
  MapPin,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { formatAddress, formatShortDate } from "@/lib/format";
import type { PublicStoreDisclosure } from "@/lib/types";

interface FsdaDisclosureSectionProps {
  store: PublicStoreDisclosure | null;
}

/**
 * UP FSDA 2026 licence & compliance disclosure placed immediately below the hero
 * using the two-column bento/stacked-tile layout.
 */
export function FsdaDisclosureSection({ store }: FsdaDisclosureSectionProps) {
  if (!store) {
    return (
      <section
        id="up-fsda-disclosure"
        className="mx-auto max-w-[1380px] pt-14"
      >
        <div className="rounded-3xl border border-[#E5E7EB] bg-[#F6F7F8] p-8 text-center text-[14px] text-[#5B6472]">
          UP FSDA disclosure details are temporarily unavailable. Please ensure
          the backend API is connected and reachable.
        </div>
      </section>
    );
  }

  const primaryLicence = store.licences[0];
  const secondaryLicence = store.licences[1];

  return (
    <section
      id="up-fsda-disclosure"
      aria-labelledby="fsda-disclosure-title"
      className="mx-auto max-w-[1380px] pt-14"
    >
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
        {/* Left column: headline, summary, and 3-column verification metrics */}
        <div className="lg:col-span-6">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF3F7] px-3 py-1 text-[12px] font-semibold text-[#1B3B5C]">
            <ShieldCheck className="h-3.5 w-3.5" />
            UP FSDA 2026 Compliant Disclosure
          </p>

          <h2
            id="fsda-disclosure-title"
            className="mt-4 text-[28px] font-bold leading-[1.2] tracking-[-0.02em] text-[#111827] sm:text-[34px]"
          >
            Verified Licence &amp; Pharmacist Details for {store.name}
          </h2>

          <p className="mt-3 max-w-[50ch] text-[15px] leading-[1.6] text-[#5B6472]">
            Public transparency details published for patient verification:
            drug licence numbers, licence holder, appointed pharmacist
            registration, premises address, and weekly updated stock.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
            <Link
              href="/licence"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#1B3B5C] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#132B43] sm:px-5"
            >
              <span>Full certificate</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </Link>
            <Link
              href="/visit"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 text-[13px] font-semibold text-[#111827] transition-colors hover:border-[#1B3B5C] hover:text-[#1B3B5C] sm:px-5"
            >
              <span>Directions</span>
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-2 border-t border-[#E5E7EB] pt-5 sm:mt-8 sm:gap-4 sm:pt-6">
            <div className="rounded-2xl bg-[#F6F7F8] p-2.5 text-center sm:bg-transparent sm:p-0 sm:text-left">
              <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF3F7] text-[#1B3B5C] sm:mx-0 sm:h-10 sm:w-10">
                <FileBadge2 className="h-4 w-4 sm:h-5 sm:w-5" />
              </span>
              <p className="tabular mt-2 text-[14px] font-bold leading-tight text-[#111827] sm:mt-2.5 sm:text-[20px]">
                {store.licences.length} Licences
              </p>
              <p className="mt-0.5 text-[10px] leading-tight text-[#5B6472] sm:text-[12px]">
                Forms 20/21
              </p>
            </div>
            <div className="rounded-2xl bg-[#F6F7F8] p-2.5 text-center sm:bg-transparent sm:p-0 sm:text-left">
              <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF3F7] text-[#1B3B5C] sm:mx-0 sm:h-10 sm:w-10">
                <UserCheck className="h-4 w-4 sm:h-5 sm:w-5" />
              </span>
              <p className="tabular mt-2 text-[14px] font-bold leading-tight text-[#111827] sm:mt-2.5 sm:text-[20px]">
                UPPC Reg.
              </p>
              <p className="mt-0.5 truncate text-[10px] leading-tight text-[#5B6472] sm:text-[12px]">
                {store.pharmacist?.registrationNumber ?? "Verified"}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F6F7F8] p-2.5 text-center sm:bg-transparent sm:p-0 sm:text-left">
              <span className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF3F7] text-[#1B3B5C] sm:mx-0 sm:h-10 sm:w-10">
                <CalendarCheck className="h-4 w-4 sm:h-5 sm:w-5" />
              </span>
              <p className="tabular mt-2 text-[14px] font-bold leading-tight text-[#111827] sm:mt-2.5 sm:text-[20px]">
                Weekly
              </p>
              <p className="mt-0.5 truncate text-[10px] leading-tight text-[#5B6472] sm:text-[12px]">
                {formatShortDate(store.stockVerifiedAt)}
              </p>
            </div>
          </div>
        </div>

        {/* Right column: 3 stacked horizontal UP FSDA disclosure tiles */}
        <div className="space-y-4 lg:col-span-6">
          <div className="flex items-start gap-4 rounded-2xl border border-[#E5E7EB] bg-[#F6F7F8] p-5 transition-colors hover:border-[#1B3B5C]/40 hover:bg-[#EEF3F7]/60">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#1B3B5C] text-white">
              <FileBadge2 className="h-6 w-6" strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <h3 className="text-[16px] font-bold text-[#111827]">
                Drug Licence &amp; Holder
              </h3>
              <p className="tabular mt-1 break-words text-[14px] leading-relaxed text-[#5B6472]">
                {primaryLicence?.number}
                {secondaryLicence ? ` · ${secondaryLicence.number}` : ""}
                <br />
                Holder:{" "}
                <span className="font-semibold text-[#111827]">
                  {store.licenceHolder.name}
                </span>
                {primaryLicence
                  ? ` · Valid until ${formatShortDate(primaryLicence.validUntil)}`
                  : ""}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 rounded-2xl border border-[#E5E7EB] bg-[#F6F7F8] p-5 transition-colors hover:border-[#1B3B5C]/40 hover:bg-[#EEF3F7]/60">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#1B3B5C] text-white">
              <UserCheck className="h-6 w-6" strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <h3 className="text-[16px] font-bold text-[#111827]">
                Appointed Registered Pharmacist
              </h3>
              <p className="tabular mt-1 break-words text-[14px] leading-relaxed text-[#5B6472]">
                <span className="font-semibold text-[#111827]">
                  {store.pharmacist?.name ?? "Pharmacist details pending"}
                </span>
                {store.pharmacist
                  ? ` · Registration No. ${store.pharmacist.registrationNumber}`
                  : ""}
                <br />
                Supervises all dispensing and patient verification at the
                counter.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4 rounded-2xl border border-[#E5E7EB] bg-[#F6F7F8] p-5 transition-colors hover:border-[#1B3B5C]/40 hover:bg-[#EEF3F7]/60">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#1B3B5C] text-white">
              <MapPin className="h-6 w-6" strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <h3 className="text-[16px] font-bold text-[#111827]">
                Licensed Premises &amp; Weekly Stock
              </h3>
              <p className="tabular mt-1 break-words text-[14px] leading-relaxed text-[#5B6472]">
                {formatAddress(store.address)}
                <br />
                Phone: {store.phone} · Last stock check:{" "}
                {formatShortDate(store.stockVerifiedAt)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
