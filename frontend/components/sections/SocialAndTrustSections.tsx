"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Minus,
  Plus,
  ShieldCheck,
  Star,
} from "lucide-react";
import { FAQ_ITEMS, TESTIMONIALS } from "@/data/catalog";
import type { PublicStoreDisclosure } from "@/lib/types";
import { StoreMapSection } from "./StoreMapSection";

interface SocialAndTrustSectionsProps {
  store: PublicStoreDisclosure | null;
}

export function SocialAndTrustSections({ store }: SocialAndTrustSectionsProps) {
  const [activeTestimonialIdx, setActiveTestimonialIdx] = useState(0);
  const [openFaqId, setOpenFaqId] = useState<string>(FAQ_ITEMS[0]!.id);

  const primary = TESTIMONIALS[activeTestimonialIdx]!;
  const secondary =
    TESTIMONIALS[(activeTestimonialIdx + 1) % TESTIMONIALS.length]!;

  return (
    <>
      {/* 7. Customer Testimonials Band (Deep Emerald Surface) */}
      <section className="mx-auto mt-12 max-w-[1380px] rounded-3xl bg-[#1B3B5C] px-4 py-8 text-white sm:mt-16 sm:px-10 sm:py-12">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[20px] font-bold tracking-[-0.02em] sm:text-[28px]">
            What our Customers say
          </h2>
          <button
            type="button"
            onClick={() =>
              setActiveTestimonialIdx((prev) => (prev + 1) % TESTIMONIALS.length)
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-white/30 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-white/10"
          >
            <span>Next</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Featured review */}
          <div className="grid grid-cols-1 items-center gap-6 rounded-2xl bg-white p-6 text-[#111827] sm:grid-cols-12 lg:col-span-8">
            <div className="sm:col-span-7">
              <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#5B6472]">
                <span className="flex gap-0.5 text-[#1B3B5C]">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className="h-3.5 w-3.5 fill-[#1B3B5C]"
                      strokeWidth={1.5}
                    />
                  ))}
                </span>
                <span className="tabular font-semibold text-[#111827]">
                  {primary.reviewCountLabel}
                </span>
                <span>· Verified</span>
              </div>

              <h3 className="mt-3 text-[18px] font-bold text-[#111827]">
                {primary.title}
              </h3>
              <p className="mt-2 text-[15px] leading-[1.6] text-[#5B6472]">
                &ldquo;{primary.quote}&rdquo;
              </p>

              <div className="mt-5 flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF3F7] text-[12px] font-bold text-[#1B3B5C]">
                  {primary.author.slice(0, 2).toUpperCase()}
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-[#111827]">
                    {primary.author}
                  </p>
                  <p className="flex items-center gap-1 text-[11px] font-medium text-[#1B3B5C]">
                    <CheckCircle2 className="h-3 w-3" />
                    Verified Visitor
                  </p>
                </div>
              </div>
            </div>

            <div className="hidden justify-center sm:col-span-5 sm:flex">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/prod-supplement.jpg"
                alt={primary.productLabel}
                className="h-44 w-44 rounded-2xl bg-[#F6F7F8] object-cover"
              />
            </div>
          </div>

          {/* Secondary review */}
          <div className="flex flex-col justify-between rounded-2xl bg-white p-6 text-[#111827] lg:col-span-4">
            <div>
              <div className="flex items-center gap-2 rounded-xl bg-[#EEF3F7] px-3 py-2 text-[12px] font-semibold text-[#1B3B5C]">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Verified Pharmacy Service</span>
              </div>
              <h3 className="mt-4 text-[17px] font-bold text-[#111827]">
                {secondary.title}
              </h3>
              <p className="mt-2 text-[14px] leading-[1.6] text-[#5B6472]">
                &ldquo;{secondary.quote}&rdquo;
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[#E5E7EB] pt-4">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E6F2F8] text-[11px] font-bold text-[#2C5E8A]">
                  {secondary.author.slice(0, 2).toUpperCase()}
                </span>
                <span className="text-[13px] font-semibold text-[#111827]">
                  {secondary.author}
                </span>
              </div>
              <span className="tabular flex items-center gap-1 text-[12px] font-semibold text-[#1B3B5C]">
                <Star className="h-3.5 w-3.5 fill-[#1B3B5C]" />
                {secondary.rating}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Store Location Map & Visit Details */}
      {store && <StoreMapSection store={store} />}

      {/* 9. FAQ Accordion */}
      <section id="faq" className="mx-auto max-w-[1380px] pt-16">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4 lg:sticky lg:top-24 lg:self-start">
            <h2 className="text-[28px] font-bold leading-[1.2] tracking-[-0.02em] text-[#111827] sm:text-[32px]">
              Frequently asked questions
            </h2>
            <p className="mt-2.5 text-[14px] leading-relaxed text-[#5B6472]">
              Find clear answers about our UP FSDA drug licence, pharmacist
              verification, and weekly stock updates.
            </p>
          </div>

          <div className="space-y-3 lg:col-span-8">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div
                  key={item.id}
                  className={`overflow-hidden rounded-2xl border transition-colors ${
                    isOpen
                      ? "border-[#1B3B5C] bg-[#1B3B5C] text-white"
                      : "border-[#E5E7EB] bg-[#F6F7F8] text-[#111827]"
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? "" : item.id)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-semibold sm:px-6"
                  >
                    <span>{item.question}</span>
                    {isOpen ? (
                      <Minus className="h-5 w-5 shrink-0" />
                    ) : (
                      <Plus className="h-5 w-5 shrink-0 text-[#5B6472]" />
                    )}
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 pb-5 text-[14px] leading-relaxed text-white/90 sm:px-6">
                          {item.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
