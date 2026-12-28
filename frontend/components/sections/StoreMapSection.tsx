import { Clock, MapPin, Phone } from "lucide-react";
import { buildDirectionsUrl, formatAddress } from "@/lib/format";
import type { PublicStoreDisclosure } from "@/lib/types";

interface StoreMapSectionProps {
  store: PublicStoreDisclosure;
}

/**
 * Embedded interactive Google Map showing the licensed pharmacy premises,
 * paired with address, hours, phone, and a direct directions link.
 */
export function StoreMapSection({ store }: StoreMapSectionProps) {
  const directionsUrl = buildDirectionsUrl(store.name, store.address);
  const mapQuery = `${store.name}, ${formatAddress(store.address)}, Uttar Pradesh`;
  const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=&z=16&ie=UTF8&iwloc=&output=embed`;

  return (
    <section
      id="store-map"
      aria-labelledby="store-map-title"
      className="mx-auto max-w-[1380px] pt-14"
    >
      <div className="grid grid-cols-1 gap-6 overflow-hidden rounded-3xl border border-[#E5E7EB] bg-[#EEF3F7] lg:grid-cols-12">
        {/* Left: Store premises details */}
        <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#1B3B5C]">
              Find our counter
            </p>
            <h2
              id="store-map-title"
              className="mt-2 text-[24px] font-bold leading-[1.2] tracking-[-0.02em] text-[#111827] sm:text-[28px]"
            >
              Visit {store.name}
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-[#5B6472]">
              Verify our licensed premises directly at the store counter or scan
              the counter QR code for live stock updates.
            </p>

            <ul className="mt-6 space-y-4 text-[14px]">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#1B3B5C]" />
                <span className="text-[#111827]">
                  {formatAddress(store.address)}
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#1B3B5C]" />
                <span className="tabular text-[#111827]">
                  {store.hours ?? "Mon – Sun, 8:00 AM – 10:00 PM"}
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#1B3B5C]" />
                <a
                  href={`tel:${store.phone.replace(/\s+/g, "")}`}
                  className="tabular font-semibold text-[#1B3B5C] underline underline-offset-4"
                >
                  {store.phone}
                </a>
              </li>
            </ul>
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#1B3B5C] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#132B43]"
            >
              <MapPin className="h-4 w-4" />
              <span>Open Directions</span>
            </a>
            <a
              href={`tel:${store.phone.replace(/\s+/g, "")}`}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-[#1B3B5C] bg-white px-5 text-[14px] font-semibold text-[#1B3B5C] hover:bg-[#F6F7F8]"
            >
              <Phone className="h-4 w-4" />
              <span>Call Store</span>
            </a>
          </div>
        </div>

        {/* Right: Embedded interactive map */}
        <div className="relative min-h-[300px] w-full bg-[#E2EBF2] lg:col-span-7 lg:min-h-[380px]">
          <iframe
            title={`Map location of ${store.name}`}
            src={mapEmbedUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-full min-h-[300px] w-full border-0 lg:min-h-[380px]"
          />
        </div>
      </div>
    </section>
  );
}
