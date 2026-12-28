"use client";

import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react";
import { CATALOG_PRODUCTS, CategoryId } from "@/data/catalog";
import { ProductCard } from "@/components/commerce/ProductCard";
import { useStore } from "@/components/commerce/StoreProvider";

const SEASONAL_CARDS = [
  {
    id: "monsoon",
    tag: "MONSOON",
    title: "FEVER, FLU & IMMUNITY ESSENTIALS",
    subtitle: "Redirects to Paracetamol & fever relief medicines",
    cta: "Browse Fever & Flu",
    href: "/medicines?q=Paracetamol",
    bg: "#DDF2E5",
    image: "/images/prod-tablets.jpg",
  },
  {
    id: "summer",
    tag: "SUMMER",
    title: "HYDRATION, ORS & SKIN CARE",
    subtitle: "Redirects to Electral & hydration stock",
    cta: "Browse Hydration",
    href: "/medicines?q=Electral",
    bg: "#FFF59D",
    image: "/images/prod-supplement.jpg",
  },
  {
    id: "winter",
    tag: "WINTER",
    title: "DRYNESS, COLD & DAILY RELIEF",
    subtitle: "Redirects to Pantocid & winter care stock",
    cta: "Browse Cold & Skin",
    href: "/medicines?q=Pantocid",
    bg: "#F8DCE4",
    image: "/images/prod-personal.jpg",
  },
] as const;

const SHOWCASE_CARDS: Array<{
  id: Exclude<CategoryId, "all">;
  title: string;
  bg: string;
  titleColor: string;
  image: string;
  imageAlt: string;
  href: string;
}> = [
  {
    id: "personal-care",
    title: "Personal\nSkin Care",
    bg: "#B4E8D9",
    titleColor: "#144D3D",
    image: "/images/card-personal.jpg",
    imageAlt: "Frosted skincare moisturizer pump bottle",
    href: "/medicines?q=Pantocid",
  },
  {
    id: "diabetic-care",
    title: "Diabetic\nCare Kit",
    bg: "#CAD4FA",
    titleColor: "#25346B",
    image: "/images/card-diabetic.jpg",
    imageAlt: "Blood glucose meter box and test strips canister",
    href: "/medicines?q=Glycomet",
  },
  {
    id: "supplement",
    title: "Daily\nMultivitamin",
    bg: "#FBC2BE",
    titleColor: "#6D2520",
    image: "/images/card-supplement.jpg",
    imageAlt: "Matte white and terracotta daily multivitamin jar",
    href: "/medicines?q=Supradyn",
  },
  {
    id: "devices",
    title: "Digital\nThermometer",
    bg: "#E4E89E",
    titleColor: "#3E4314",
    image: "/images/card-devices.jpg",
    imageAlt: "Sleek white digital forehead thermometer",
    href: "/medicines?q=Azithral",
  },
  {
    id: "baby-care",
    title: "Gentle\nBaby Lotion",
    bg: "#E7C3DC",
    titleColor: "#5A2449",
    image: "/images/card-baby.jpg",
    imageAlt: "Rounded frosted gentle baby lotion bottle",
    href: "/medicines?q=Calpol",
  },
  {
    id: "hair-care",
    title: "Botanical\nHair Shampoo",
    bg: "#F4DFDC",
    titleColor: "#5C2F2B",
    image: "/images/card-hair.jpg",
    imageAlt: "Rose-amber botanical hair shampoo pump bottle on pedestal",
    href: "/medicines?q=Becosules",
  },
];

export function CategoryAndDealsSections() {
  const { selectedCategory, setSelectedCategory } = useStore();
  const deals = CATALOG_PRODUCTS.filter((p) => p.featuredDeal);

  return (
    <>
      {/* 2. Shop by Category — 6-Card Minimal Pastel Product Showcase Row */}
      <section id="categories" className="mx-auto max-w-[1380px] pt-14">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[#111827] sm:text-[28px]">
            Shop by Category
          </h2>
          <Link
            href="/categories"
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#111827] hover:text-[#1B3B5C] sm:gap-1.5 sm:text-[14px]"
          >
            <span>View All Categories</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="no-scrollbar -mx-4 mt-5 flex gap-3.5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:mt-6 sm:px-0 lg:grid lg:grid-cols-6 lg:gap-4 lg:overflow-visible">
          {SHOWCASE_CARDS.map((card) => {
            const isActive = selectedCategory === card.id;
            return (
              <Link
                key={card.id}
                href={card.href}
                onClick={() => setSelectedCategory(card.id)}
                className={`group relative flex h-[230px] w-[172px] shrink-0 flex-col overflow-hidden rounded-[22px] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(17,24,39,0.12)] sm:h-[250px] sm:w-[196px] lg:h-[260px] lg:w-auto ${
                  isActive ? "ring-2 ring-[#1B3B5C] ring-offset-2" : ""
                }`}
                style={{ backgroundColor: card.bg }}
              >
                {/* Full-bleed seamless pastel product image */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={card.image}
                  alt={card.imageAlt}
                  className="absolute inset-0 h-full w-full object-cover object-bottom transition-transform duration-300 group-hover:scale-105"
                />

                {/* Top-left clean bold title (zero clutter, zero badges, zero borders) */}
                <h3
                  className="relative z-10 whitespace-pre-line px-4 pt-4 text-[15px] font-bold leading-[1.2] tracking-[-0.01em] sm:px-5 sm:pt-5 sm:text-[16px]"
                  style={{ color: card.titleColor }}
                >
                  {card.title}
                </h3>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Today's Best Deals */}
      <section id="deals" className="mx-auto max-w-[1380px] pt-12 sm:pt-16">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[#111827] sm:text-[28px]">
            Featured Medicines
          </h2>
          <Link
            href="/medicines"
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#111827] hover:text-[#1B3B5C] sm:gap-1.5 sm:text-[14px]"
          >
            <span>View all 2,000+</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:gap-5 lg:grid-cols-4 lg:gap-6">
          {deals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 4. Seasonal Care Cards — Editorial "SOLUTIONS" card style */}
      <section className="mx-auto max-w-[1380px] pt-12 sm:pt-14">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 sm:gap-6">
          {SEASONAL_CARDS.map((card) => (
            <Link
              key={card.id}
              href={card.href}
              className="group relative flex min-h-[250px] flex-col justify-between overflow-hidden rounded-[28px] p-6 shadow-[0_8px_28px_rgba(17,24,39,0.06)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_14px_34px_rgba(17,24,39,0.1)] sm:p-7"
              style={{ backgroundColor: card.bg }}
            >
              {/* Top row: Bold uppercase headline + outlined pill tag */}
              <div className="relative z-10 flex items-start justify-between gap-3">
                <h3 className="max-w-[70%] text-[19px] font-extrabold leading-[1.18] tracking-[-0.02em] text-[#111827] sm:text-[21px]">
                  {card.title}
                </h3>
                <span className="shrink-0 rounded-full border border-[#111827]/40 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#111827]">
                  {card.tag}
                </span>
              </div>

              {/* Studio image on bottom-right with smooth blend */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={card.image}
                alt={card.title}
                className="pointer-events-none absolute right-0 bottom-0 h-[155px] w-[155px] rounded-tl-3xl object-cover mix-blend-multiply opacity-90 transition-transform duration-300 group-hover:scale-105 sm:h-[168px] sm:w-[168px]"
              />

              {/* Bottom-left: clean white pill button */}
              <div className="relative z-10 mt-8">
                <span className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-5 text-[13px] font-bold text-[#111827] shadow-[0_4px_14px_rgba(17,24,39,0.08)] transition-colors group-hover:bg-[#1B3B5C] group-hover:text-white">
                  <span>{card.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. Split Promo Banners — Same bold outlined-tag editorial card style */}
      <section className="mx-auto max-w-[1380px] pt-6 sm:pt-8">
        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
          {/* Maternal Wellness -> Baby Care */}
          <Link
            href="/medicines?category=baby-care"
            onClick={() => setSelectedCategory("baby-care")}
            className="group relative flex min-h-[250px] flex-col justify-between overflow-hidden rounded-[28px] bg-[#E8F1C8] p-6 shadow-[0_8px_28px_rgba(17,24,39,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(17,24,39,0.1)] sm:p-8"
          >
            <div className="relative z-10 flex items-start justify-between gap-4">
              <h3 className="max-w-[58%] text-[22px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[#111827] sm:text-[26px]">
                MATERNAL WELLNESS &amp; PRENATAL CARE
              </h3>
              <span className="shrink-0 rounded-full border border-[#111827]/40 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#111827]">
                MATERNAL
              </span>
            </div>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/promo-maternal.jpg"
              alt="Maternal wellness and care"
              className="pointer-events-none absolute right-0 bottom-0 h-full w-[52%] object-cover object-right sm:w-[55%]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#E8F1C8] via-[#E8F1C8]/55 to-transparent"
            />

            <div className="relative z-10 mt-8">
              <span className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-[13px] font-bold text-[#111827] shadow-[0_4px_14px_rgba(17,24,39,0.08)] transition-colors group-hover:bg-[#1B3B5C] group-hover:text-white">
                <span>Browse Prenatal Range</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>

          {/* Migraine & Pain Relief */}
          <Link
            href="/medicines?q=Paracetamol"
            onClick={() => setSelectedCategory("supplement")}
            className="group relative flex min-h-[250px] flex-col justify-between overflow-hidden rounded-[28px] bg-[#E3ECF1] p-6 shadow-[0_8px_28px_rgba(17,24,39,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(17,24,39,0.1)] sm:p-8"
          >
            <div className="relative z-10 flex items-start justify-between gap-4">
              <h3 className="max-w-[58%] text-[22px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[#111827] sm:text-[26px]">
                MIGRAINE &amp; HEADACHE RELIEF
              </h3>
              <span className="shrink-0 rounded-full border border-[#111827]/40 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#111827]">
                PAIN RELIEF
              </span>
            </div>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/promo-migraine.jpg"
              alt="Migraine and headache relief"
              className="pointer-events-none absolute right-0 bottom-0 h-full w-[52%] object-cover object-right sm:w-[55%]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#E3ECF1] via-[#E3ECF1]/55 to-transparent"
            />

            <div className="relative z-10 mt-8">
              <span className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-[13px] font-bold text-[#111827] shadow-[0_4px_14px_rgba(17,24,39,0.08)] transition-colors group-hover:bg-[#1B3B5C] group-hover:text-white">
                <span>Browse Pain Relief</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        </div>
      </section>
    </>
  );
}
