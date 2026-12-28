import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { LicenceCertificate } from "@/components/LicenceCertificate";
import { fetchPublicStore } from "@/lib/api/public";

export const metadata: Metadata = {
  title: "Licence & Pharmacist — Kanpur Medical Store",
  description:
    "Drug licence numbers, licence holder, and registered pharmacist details for Kanpur Medical Store.",
};

async function LicenceContent() {
  const store = await fetchPublicStore();

  if (!store) {
    return (
      <div className="rounded-3xl border border-[#E5E7EB] bg-[#F6F7F8] p-8 text-center text-[14px] text-[#5B6472]">
        Licence and pharmacist details are temporarily unavailable. Please
        ensure the backend API is connected.
      </div>
    );
  }

  return (
    <>
      <LicenceCertificate store={store} />

      {store.pharmacist && (
        <section
          aria-labelledby="pharmacist-title"
          className="rounded-3xl border border-[#E5E7EB] bg-[#EEF3F7] p-6 sm:p-8"
        >
          <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-[#1B3B5C]">
            <ShieldCheck className="h-4 w-4" />
            Appointed Registered Pharmacist
          </p>

          <div className="mt-5 flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="aspect-[4/5] w-36 shrink-0 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white sm:w-44">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={store.pharmacist.photo?.url ?? "/images/hero-pharmacist.jpg"}
                alt={`Photograph of ${store.pharmacist.name}`}
                className="h-full w-full object-cover object-top"
              />
            </div>

            <div className="space-y-2">
              <h2
                id="pharmacist-title"
                className="text-[22px] font-bold text-[#111827] sm:text-[26px]"
              >
                {store.pharmacist.name}
              </h2>
              <p className="text-[14px] font-medium text-[#5B6472]">
                Uttar Pradesh Pharmacy Council Registration
              </p>
              <p className="tabular inline-block rounded-full bg-white px-4 py-1.5 text-[15px] font-bold text-[#1B3B5C]">
                {store.pharmacist.registrationNumber}
              </p>
              <p className="pt-1 text-[13px] leading-relaxed text-[#5B6472]">
                In charge of supervising dispensing, verifying prescriptions,
                and maintaining weekly stock accuracy.
              </p>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

export default function LicencePage() {
  return (
    <div className="mx-auto max-w-[960px] space-y-8 pt-8 pb-10 sm:pt-12 sm:pb-14">
      <div>
        <Link
          href="/"
          className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#5B6472] hover:text-[#1B3B5C]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </Link>

        <h1 className="text-[30px] font-bold leading-tight tracking-[-0.02em] text-[#111827] sm:text-[36px]">
          Licence &amp; Pharmacist Disclosure
        </h1>
        <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-[#5B6472]">
          Official UP FSDA registration, licence holder, premises address, and
          appointed pharmacist details published for patient verification.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-6">
            <div className="h-72 animate-pulse rounded-3xl bg-[#F1F3F5]" />
            <div className="h-52 animate-pulse rounded-3xl bg-[#F1F3F5]" />
          </div>
        }
      >
        <LicenceContent />
      </Suspense>
    </div>
  );
}
