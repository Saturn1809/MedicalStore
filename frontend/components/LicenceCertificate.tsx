import { ShieldCheck } from "lucide-react";
import { formatAddress, formatShortDate } from "@/lib/format";
import { PublicStoreDisclosure } from "@/lib/types";

interface LicenceCertificateProps {
  store: PublicStoreDisclosure;
  compact?: boolean;
}

/**
 * Printed-label double-rule licence disclosure sheet in the MediHeal emerald/mint palette.
 */
export function LicenceCertificate({
  store,
  compact = false,
}: LicenceCertificateProps) {
  return (
    <section
      aria-label="Drug licence disclosure"
      className="licence-sheet rounded-3xl p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E7EB] pb-5">
        <div>
          <p className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF3F7] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#1B3B5C]">
            <ShieldCheck className="h-3.5 w-3.5" />
            UP FSDA Licence Disclosure
          </p>
          <h2 className="mt-2.5 text-[22px] font-bold leading-tight text-[#111827] sm:text-[26px]">
            {store.name}
          </h2>
        </div>

        <span className="rounded-full border border-[#E5E7EB] bg-[#F6F7F8] px-3.5 py-1.5 text-[12px] font-semibold capitalize text-[#111827]">
          {store.type} Pharmacy
        </span>
      </div>

      <dl className="divide-y divide-[#E5E7EB]">
        {store.licences.map((lic) => (
          <div
            key={lic.number}
            className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <dt className="text-[13px] font-medium text-[#5B6472]">
                Drug licence ({lic.form})
              </dt>
              <dd className="tabular mt-0.5 break-words text-[17px] font-bold text-[#111827]">
                {lic.number}
              </dd>
            </div>
            <dd className="tabular shrink-0 text-[13px] font-medium text-[#1B3B5C]">
              Valid until {formatShortDate(lic.validUntil)}
            </dd>
          </div>
        ))}

        <div className="py-4">
          <dt className="text-[13px] font-medium text-[#5B6472]">
            Licence holder
          </dt>
          <dd className="mt-0.5 break-words text-[16px] font-semibold text-[#111827]">
            {store.licenceHolder.name}
          </dd>
        </div>

        {store.pharmacist && (
          <div className="py-4">
            <dt className="text-[13px] font-medium text-[#5B6472]">
              Appointed registered pharmacist
            </dt>
            <dd className="mt-0.5 break-words text-[16px] font-semibold text-[#111827]">
              {store.pharmacist.name}
            </dd>
            <dd className="tabular text-[13px] text-[#5B6472]">
              Registration No. {store.pharmacist.registrationNumber}
            </dd>
          </div>
        )}

        {!compact && (
          <div className="py-4">
            <dt className="text-[13px] font-medium text-[#5B6472]">
              Licensed premises address
            </dt>
            <dd className="mt-0.5 break-words text-[16px] text-[#111827]">
              {formatAddress(store.address)}
            </dd>
          </div>
        )}

        <div className="pt-4">
          <dt className="text-[13px] font-medium text-[#5B6472]">
            Stock last verified
          </dt>
          <dd className="tabular mt-0.5 text-[16px] font-semibold text-[#1B3B5C]">
            {formatShortDate(store.stockVerifiedAt)}
          </dd>
        </div>
      </dl>
    </section>
  );
}
