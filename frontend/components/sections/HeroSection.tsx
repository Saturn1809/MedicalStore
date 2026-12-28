"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  FileBadge2,
  MapPin,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { formatShortDate } from "@/lib/format";
import type { PublicStoreDisclosure } from "@/lib/types";

interface HeroSectionProps {
  store: PublicStoreDisclosure | null;
}

/**
 * Scroll-choreographed hero inspired by the Wingify pinned experience scene
 * and refined Monarch-style dashboard card aesthetic, adapted cleanly for
 * Kanpur Medical Store (no stock portrait, zero global CSS leakage).
 */
export function HeroSection({ store }: HeroSectionProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let raf = 0;
    let last = performance.now();
    let smoothed = 0;

    const tick = (now: number) => {
      const track = trackRef.current;
      const isDesktop = window.innerWidth >= 1024;

      if (track && isDesktop) {
        const rect = track.getBoundingClientRect();
        const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
        const rawProgress = Math.max(0, Math.min(1, -rect.top / maxScroll));
        smoothed += (rawProgress - smoothed) * (1 - Math.exp(-(now - last) / 140));
        last = now;

        const clamp = (x: number) => Math.max(0, Math.min(1, x));

        if (copyRef.current) {
          const fade = 1 - clamp(smoothed / 0.42);
          copyRef.current.style.opacity = String(fade);
          copyRef.current.style.transform = `translateY(${-28 * clamp(smoothed / 0.5)}px)`;
        }

        if (sceneRef.current) {
          const lift = -210 * clamp((smoothed - 0.06) / 0.72);
          sceneRef.current.style.transform = `translateY(${lift}px)`;
        }

        const offsets = [34, 42, 38, 46, 52];
        cardRefs.current.forEach((el, i) => {
          if (!el) return;
          const start = 0.22 + i * 0.06;
          const local = clamp((smoothed - start) / 0.45);
          const y = (offsets[i] ?? 40) * (1 - local);
          el.style.transform = `translateY(${y}px)`;
          el.style.opacity = String(0.75 + 0.25 * local);
        });
      } else {
        // Clean resting state on mobile/tablet
        if (copyRef.current) {
          copyRef.current.style.opacity = "1";
          copyRef.current.style.transform = "none";
        }
        if (sceneRef.current) {
          sceneRef.current.style.transform = "none";
        }
        cardRefs.current.forEach((el) => {
          if (!el) return;
          el.style.transform = "none";
          el.style.opacity = "1";
        });
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const stockBars = [42, 58, 52, 74, 68, 86, 92];

  return (
    <div
      ref={trackRef}
      className="relative mx-auto mt-2 max-w-[1380px] lg:h-[155vh] lg:min-h-[1180px]"
    >
      <section
        aria-labelledby="hero-experience-title"
        className="overflow-hidden rounded-[28px] border border-[#E5E7EB] bg-[linear-gradient(180deg,#EEF3F7_0%,#F8FAFC_55%,#FFFFFF_100%)] px-4 pt-10 pb-10 sm:rounded-[36px] sm:px-8 sm:pt-14 lg:sticky lg:top-[84px] lg:flex lg:h-[calc(100vh-100px)] lg:min-h-[700px] lg:flex-col lg:justify-between lg:pt-12 lg:pb-0"
      >
        {/* Centered Editorial Copy */}
        <div
          ref={copyRef}
          className="relative z-10 mx-auto max-w-[780px] text-center will-change-transform"
        >
          <div className="mx-auto mb-5 flex justify-center">
            <BrandLogo size="md" className="shadow-[0_8px_20px_rgba(27,59,92,0.18)]" />
          </div>

          <p className="inline-flex items-center gap-1.5 rounded-full border border-[#1B3B5C]/15 bg-white/80 px-3.5 py-1 text-[12px] font-semibold text-[#1B3B5C] backdrop-blur-sm sm:text-[13px]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span className="tabular">
              UP FSDA Licensed · {store?.licences[0]?.number ?? "Active Licence"}
            </span>
          </p>

          <h1
            id="hero-experience-title"
            className="mt-4 text-[32px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#111827] sm:text-[48px] lg:text-[60px]"
          >
            Make every medicine check{" "}
            <span className="text-[#1B3B5C]">clear &amp; verified.</span>
          </h1>

          <p className="mx-auto mt-4 max-w-[600px] text-[15px] leading-[1.6] text-[#4B5563] sm:text-[17px]">
            {store?.name ?? "Kanpur Medical Store"} publishes weekly verified stock, active drug licence
            records, and appointed pharmacist details—all transparent before you
            step up to the counter.
          </p>

          <p className="mt-3 text-[14px] font-medium text-[#1B3B5C]/80 sm:text-[15px]">
            No blindspots. No guesswork. Just genuine care.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/medicines"
              className="group inline-flex h-12 items-center justify-center overflow-hidden rounded-full bg-[#1B3B5C] px-7 text-[15px] font-semibold text-white shadow-[0_8px_20px_rgba(27,59,92,0.2)] transition-transform duration-150 hover:bg-[#132B43] active:scale-[0.97]"
            >
              <span className="transition-transform duration-200 group-hover:-translate-y-0.5">
                Browse 2,000+ Medicines
              </span>
            </Link>

            <Link
              href="/licence"
              className="inline-flex h-12 items-center justify-center rounded-full border border-[#1B3B5C]/25 bg-white px-7 text-[15px] font-semibold text-[#111827] transition-colors hover:border-[#1B3B5C] hover:bg-[#EEF3F7]"
            >
              View UP FSDA Licence
            </Link>
          </div>
        </div>

        {/* Animated Layered Experience Scene (Monarch-style overview + 5 floating cards) */}
        <div
          ref={sceneRef}
          className="relative z-20 mx-auto mt-10 w-full max-w-[920px] will-change-transform lg:mt-8"
        >
          {/* Central Store Compliance Dashboard Card */}
          <div className="relative z-10 mx-auto max-w-[540px] rounded-3xl border border-[#E5E7EB] bg-white p-5 shadow-[0_24px_60px_rgba(17,24,39,0.1)] sm:p-6">
            <div className="flex items-center justify-between gap-3 border-b border-[#E5E7EB] pb-3.5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6472]">
                  Live Transparency Overview
                </p>
                <p className="mt-0.5 text-[18px] font-bold text-[#111827]">
                  {store?.name ?? "Kanpur Medical Store"}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF3F7] px-3 py-1 text-[11px] font-bold text-[#1B3B5C]">
                <span className="h-2 w-2 rounded-full bg-[#1E6B47]" />
                Verified
              </span>
            </div>

            <div className="mt-4 flex items-end justify-between gap-4">
              <div>
                <p className="text-[12px] text-[#5B6472]">Catalog SKUs tracked</p>
                <p className="tabular text-[32px] font-extrabold leading-none tracking-[-0.03em] text-[#111827]">
                  2,000+
                </p>
              </div>
              <div className="flex h-16 items-end gap-1.5" aria-hidden="true">
                {stockBars.map((h, i) => (
                  <span
                    key={i}
                    className={`w-4 rounded-t-md ${
                      i === stockBars.length - 1 ? "bg-[#1B3B5C]" : "bg-[#D5E1EC]"
                    }`}
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2.5 border-t border-[#E5E7EB] pt-4 text-left">
              {[
                { name: "Dolo 650", status: "In stock" },
                { name: "Pantocid 40", status: "In stock" },
                { name: "Electral ORS", status: "In stock" },
              ].map((item) => (
                <div
                  key={item.name}
                  className="rounded-xl bg-[#F6F7F8] px-3 py-2.5"
                >
                  <p className="truncate text-[12px] font-semibold text-[#111827]">
                    {item.name}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-[#1E6B47]">
                    {item.status}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Floating Layered Cards around the central dashboard (desktop absolute, mobile clean grid) */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:mt-0 lg:block">
            {/* Card 0: Drug Licence */}
            <div
              ref={(el) => {
                cardRefs.current[0] = el;
              }}
              className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-[0_14px_34px_rgba(17,24,39,0.08)] will-change-transform lg:absolute lg:top-2 lg:-left-2 lg:z-20 lg:w-[230px]"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF3F7] text-[#1B3B5C]">
                  <FileBadge2 className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[#5B6472]">
                    Drug Licence (Form 20)
                  </p>
                  <p className="tabular truncate text-[13px] font-bold text-[#111827]">
                    {store?.licences[0]?.number ?? "Pending"}
                  </p>
                </div>
              </div>
            </div>

            {/* Card 1: Weekly Stock Check */}
            <div
              ref={(el) => {
                cardRefs.current[1] = el;
              }}
              className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-[0_14px_34px_rgba(17,24,39,0.08)] will-change-transform lg:absolute lg:top-0 lg:-right-2 lg:z-20 lg:w-[225px]"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E8F4ED] text-[#1E6B47]">
                  <CalendarCheck className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[#5B6472]">
                    Last Stock Check
                  </p>
                  <p className="tabular text-[13px] font-bold text-[#111827]">
                    {store?.stockVerifiedAt ? formatShortDate(store.stockVerifiedAt) : "Not verified"}
                  </p>
                </div>
              </div>
            </div>

            {/* Card 2: Appointed Pharmacist */}
            <div
              ref={(el) => {
                cardRefs.current[2] = el;
              }}
              className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-[0_14px_34px_rgba(17,24,39,0.08)] will-change-transform lg:absolute lg:bottom-4 lg:left-2 lg:z-20 lg:w-[245px]"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F0F2FD] text-[#3B4CA8]">
                  <UserCheck className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-bold text-[#111827]">
                    {store?.pharmacist?.name ?? "—"}
                  </p>
                  <p className="tabular text-[11px] font-medium text-[#5B6472]">
                    Reg. {store?.pharmacist?.registrationNumber ?? "—"}
                  </p>
                </div>
              </div>
            </div>

            {/* Card 3: Opening Hours */}
            <div
              ref={(el) => {
                cardRefs.current[3] = el;
              }}
              className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-[0_14px_34px_rgba(17,24,39,0.08)] will-change-transform lg:absolute lg:right-2 lg:bottom-6 lg:z-20 lg:w-[235px]"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF3EC] text-[#B85426]">
                  <Clock className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[#5B6472]">
                    Store Hours
                  </p>
                  <p className="tabular text-[13px] font-bold text-[#111827]">
                    8:00 AM – 10:00 PM
                  </p>
                </div>
              </div>
            </div>

            {/* Card 4: Location badge */}
            <div
              ref={(el) => {
                cardRefs.current[4] = el;
              }}
              className="rounded-2xl border border-[#E5E7EB] bg-[#1B3B5C] px-4 py-3 text-white shadow-[0_14px_34px_rgba(27,59,92,0.22)] will-change-transform sm:col-span-2 lg:absolute lg:right-24 lg:-bottom-6 lg:z-30 lg:w-auto"
            >
              <div className="flex items-center gap-2 text-[12px] font-semibold">
                <MapPin className="h-4 w-4 text-[#E8B84B]" />
                <span>Naveen Market, Kanpur · 208001</span>
                <CheckCircle2 className="h-4 w-4 text-[#E8B84B]" />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
