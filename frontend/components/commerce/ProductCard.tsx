"use client";

import { Heart } from "lucide-react";
import { CatalogProduct } from "@/data/catalog";
import { useStore } from "@/components/commerce/StoreProvider";

interface ProductCardProps {
  product: CatalogProduct;
}

const CATEGORY_SURFACE: Record<
  CatalogProduct["category"],
  { bg: string; img: string }
> = {
  "personal-care": {
    bg: "linear-gradient(145deg, #F1F8F4 0%, #DFEFE6 100%)",
    img: "/images/prod-personal.jpg",
  },
  "diabetic-care": {
    bg: "linear-gradient(145deg, #F2F4FC 0%, #E0E5FA 100%)",
    img: "/images/prod-tablets.jpg",
  },
  supplement: {
    bg: "linear-gradient(145deg, #FFF7ED 0%, #FDE8D2 100%)",
    img: "/images/prod-supplement.jpg",
  },
  devices: {
    bg: "linear-gradient(145deg, #EFF8FC 0%, #DCEEF7 100%)",
    img: "/images/prod-device.jpg",
  },
  "baby-care": {
    bg: "linear-gradient(145deg, #FDF2F5 0%, #F9E0E7 100%)",
    img: "/images/prod-personal.jpg",
  },
  "hair-care": {
    bg: "linear-gradient(145deg, #FEFCE8 0%, #FBF1C7 100%)",
    img: "/images/prod-supplement.jpg",
  },
};

/**
 * Clean UP FSDA medicine disclosure card with soft pastel category gradients
 * and restrained elevation shadows.
 */
export function ProductCard({ product }: ProductCardProps) {
  const { wishlist, toggleWishlist } = useStore();
  const isWishlisted = wishlist.includes(product.id);
  const theme = CATEGORY_SURFACE[product.category];
  const imgSrc = product.imageUrl ?? theme.img;

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-[#E5E7EB]/80 bg-white p-2.5 shadow-[0_4px_18px_rgba(17,24,39,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(17,24,39,0.08)] sm:p-3">
      {/* Tinted gradient image box with subtle circular halo */}
      <div
        className="relative aspect-square w-full overflow-hidden rounded-xl"
        style={{ background: theme.bg }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 rounded-full border border-white/60 bg-white/25"
        />
        {product.savingsBadge && (
          <span className="tabular absolute top-2 right-2 z-10 rounded-full bg-[#1B3B5C] px-2 py-0.5 text-[10px] font-bold text-white shadow-sm sm:top-2.5 sm:right-2.5 sm:px-2.5 sm:py-1 sm:text-[11px]">
            {product.savingsBadge}
          </span>
        )}
        {product.rxRequired && (
          <span className="absolute top-2 left-2 z-10 rounded-full border border-white/80 bg-white/85 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#1B3B5C] backdrop-blur-sm sm:top-2.5 sm:left-2.5 sm:px-2 sm:text-[10px]">
            Rx
          </span>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imgSrc}
          alt={product.title}
          className="relative z-[1] h-full w-full object-cover mix-blend-multiply transition-transform duration-300 group-hover:scale-105"
        />
      </div>

      {/* Product disclosure copy */}
      <div className="flex flex-1 flex-col px-1 pt-2.5 sm:pt-3">
        <h3 className="line-clamp-2 min-h-[36px] text-[13px] font-semibold leading-[18px] text-[#111827] sm:min-h-[42px] sm:text-[15px] sm:leading-[21px]">
          {product.title}
        </h3>
        <p className="mt-0.5 truncate text-[11px] text-[#5B6472] sm:mt-1 sm:text-[12px]">
          {product.genericName}
          <span className="hidden sm:inline"> · {product.manufacturer}</span>
        </p>

        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-1">
          <p className="tabular text-[14px] font-bold text-[#111827] sm:text-[16px]">
            ₹{product.price.toFixed(0)}
            {product.originalPrice && (
              <span className="ml-1 text-[11px] font-normal text-[#5B6472] line-through sm:ml-1.5 sm:text-[12px]">
                ₹{product.originalPrice}
              </span>
            )}
          </p>
          <span className="tabular shrink-0 text-[11px] text-[#5B6472] sm:text-[12px]">
            {product.packLabel}
          </span>
        </div>

        {/* Availability status + save toggle */}
        <div className="mt-2.5 flex items-center justify-between gap-1.5 sm:mt-3.5 sm:gap-2">
          <span
            className={`inline-flex h-8 flex-1 items-center justify-center rounded-full text-[11px] font-semibold sm:h-9 sm:text-[13px] ${
              product.inStock
                ? "bg-[#EEF3F7] text-[#1B3B5C]"
                : "bg-red-50 text-[#B42318]"
            }`}
          >
            {product.inStock ? "In Stock" : "Out of Stock"}
          </span>

          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={isWishlisted ? "Remove from saved" : "Save medicine"}
            aria-pressed={isWishlisted}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors sm:h-9 sm:w-9 ${
              isWishlisted
                ? "border-[#1B3B5C] bg-[#EEF3F7] text-[#1B3B5C]"
                : "border-[#E5E7EB] text-[#5B6472] hover:border-[#1B3B5C] hover:text-[#1B3B5C]"
            }`}
          >
            <Heart
              className="h-3.5 w-3.5 sm:h-4 sm:w-4"
              strokeWidth={1.9}
              fill={isWishlisted ? "currentColor" : "none"}
            />
          </button>
        </div>
      </div>
    </article>
  );
}
