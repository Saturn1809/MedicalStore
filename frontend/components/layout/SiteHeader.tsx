"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Check, ChevronDown, MapPin, Menu, Search, X } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import {
  CATALOG_CATEGORIES,
  CategoryId,
  SERVICE_LOCATIONS,
} from "@/data/catalog";
import { fetchPublicMedicines } from "@/lib/api/public";
import { formatPaiseToRupees } from "@/lib/format";
import type { PublicMedicine } from "@/lib/types";
import { useStore } from "@/components/commerce/StoreProvider";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/medicines", label: "Medicines" },
  { href: "/licence", label: "Licence" },
  { href: "/visit", label: "Visit" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    location,
    setLocation,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
  } = useStore();

  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [isLocationOpen, setIsLocationOpen] = useState(false);

  const categoryRef = useRef<HTMLDivElement>(null);
  const locationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        categoryRef.current &&
        !categoryRef.current.contains(e.target as Node)
      ) {
        setIsCategoryOpen(false);
      }
      if (
        locationRef.current &&
        !locationRef.current.contains(e.target as Node)
      ) {
        setIsLocationOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsCategoryOpen(false);
        setIsLocationOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const selectedCategoryLabel =
    selectedCategory === "all"
      ? "All Categories"
      : (CATALOG_CATEGORIES.find((c) => c.id === selectedCategory)?.name ??
        "All Categories");

  const [liveResults, setLiveResults] = useState<PublicMedicine[]>([]);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchPublicMedicines({ q, limit: 6, signal: controller.signal })
        .then((res) => setLiveResults(res.medicines))
        .catch(() => {
          if (!controller.signal.aborted) {
            setLiveResults([]);
          }
        });
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const visibleResults = searchQuery.trim() ? liveResults : [];

  const handleCategoryPick = (catId: CategoryId) => {
    setSelectedCategory(catId);
    setIsCategoryOpen(false);
    if (catId === "all") {
      if (pathname === "/medicines") {
        router.push("/medicines");
      }
      return;
    }
    if (pathname === "/") {
      document
        .getElementById("recent-products")
        ?.scrollIntoView({ behavior: "smooth" });
    } else {
      router.push(`/medicines?category=${encodeURIComponent(catId)}`);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setIsSearchFocused(false);
    const params = new URLSearchParams();
    if (trimmed) params.set("q", trimmed);
    if (selectedCategory !== "all") params.set("category", selectedCategory);
    const qs = params.toString();
    router.push(qs ? `/medicines?${qs}` : "/medicines");
  };

  if (pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 w-full bg-white/75 px-4 pt-2.5 pb-2 backdrop-blur-xl lg:bg-transparent lg:px-8 lg:pt-3 lg:pb-0 lg:backdrop-blur-none">
      <div className="mx-auto flex h-14 max-w-[1380px] items-center justify-between gap-3 rounded-full border border-white/85 bg-white/75 px-3 shadow-[0_8px_28px_rgba(27,59,92,0.08)] backdrop-blur-xl sm:px-5 lg:h-16">
        {/* Left: Brand mark + wordmark */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 rounded-full pr-2 text-[#111827] focus-visible:outline-2"
        >
          <BrandLogo size="md" />
          <span className="text-[16px] font-bold tracking-[-0.025em] sm:text-[18px]">
            Kanpur <span className="text-[#1B3B5C]">Medical Store</span>
          </span>
        </Link>

        {/* Center: Category dropdown + Search bar (Desktop) */}
        <div className="relative hidden max-w-[460px] flex-1 items-center rounded-full border border-[#E5E7EB] bg-[#F6F7F8] transition-colors focus-within:border-[#1B3B5C] focus-within:bg-white lg:flex">
          <div
            ref={categoryRef}
            className="relative flex shrink-0 items-center border-r border-[#E5E7EB]"
          >
            <button
              type="button"
              onClick={() => setIsCategoryOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={isCategoryOpen}
              className="flex h-10 cursor-pointer items-center gap-1.5 rounded-l-full pr-3 pl-4 text-[13px] font-medium text-[#111827] transition-colors hover:text-[#1B3B5C] focus:outline-none"
            >
              <span className="whitespace-nowrap">{selectedCategoryLabel}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[#5B6472] transition-transform duration-150 ${
                  isCategoryOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isCategoryOpen && (
              <div
                role="listbox"
                aria-label="Filter by category"
                className="absolute top-12 left-0 z-50 w-52 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white p-1.5 shadow-[0_12px_32px_rgba(27,59,92,0.12)]"
              >
                {[
                  { id: "all" as CategoryId, name: "All Categories" },
                  ...CATALOG_CATEGORIES.map((c) => ({
                    id: c.id as CategoryId,
                    name: c.name,
                  })),
                ].map((opt) => {
                  const active = opt.id === selectedCategory;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => handleCategoryPick(opt.id)}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[13px] transition-colors ${
                        active
                          ? "bg-[#EEF3F7] font-semibold text-[#1B3B5C]"
                          : "font-medium text-[#111827] hover:bg-[#F6F7F8]"
                      }`}
                    >
                      <span>{opt.name}</span>
                      {active && (
                        <Check className="h-3.5 w-3.5 text-[#1B3B5C]" strokeWidth={2.5} />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="relative flex flex-1 items-center"
          >
            <Search className="ml-3 h-4 w-4 shrink-0 text-[#5B6472]" />
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search medicines, salt names..."
              aria-label="Search for medicines and health products"
              className="h-10 w-full rounded-r-full bg-transparent pr-4 pl-2.5 text-[14px] text-[#111827] placeholder:text-[#5B6472] focus:outline-none"
            />
          </form>

          {/* Instant live search dropdown (prefix match against 2,000 medicines) */}
          {isSearchFocused && searchQuery.trim().length > 0 && (
            <div className="absolute top-12 right-0 left-0 z-50 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-lg">
              {visibleResults.length === 0 ? (
                <div className="px-4 py-5 text-sm text-[#5B6472]">
                  No medicines starting with &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                <ul className="divide-y divide-[#E5E7EB]">
                  {visibleResults.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={`/medicines?q=${encodeURIComponent(item.brandName)}`}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setIsSearchFocused(false)}
                        className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#F6F7F8]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src="/images/prod-tablets.jpg"
                            alt=""
                            className="h-10 w-10 shrink-0 rounded-lg bg-[#F6F7F8] object-cover"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-[14px] font-semibold text-[#111827]">
                              {item.brandName}
                            </p>
                            <p className="truncate text-[12px] text-[#5B6472]">
                              {item.genericName} ·{" "}
                              <span className="tabular font-semibold text-[#1B3B5C]">
                                {typeof item.ptcPaise === "number"
                                  ? formatPaiseToRupees(item.ptcPaise)
                                  : item.packSize}
                              </span>
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            item.inStock
                              ? "bg-[#EEF3F7] text-[#1B3B5C]"
                              : "bg-red-50 text-[#B42318]"
                          }`}
                        >
                          {item.inStock ? "In stock" : "Out"}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Right: Desktop Nav Links + Location */}
        <div className="flex shrink-0 items-center gap-2">
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 lg:flex"
          >
            {NAV_LINKS.map((link) => {
              const isActive =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`rounded-full px-3.5 py-2 text-[13px] font-semibold transition-colors ${
                    isActive
                      ? "bg-[#EEF3F7] text-[#1B3B5C]"
                      : "text-[#5B6472] hover:bg-[#F6F7F8] hover:text-[#111827]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Location switcher */}
          <div ref={locationRef} className="relative hidden xl:block">
            <button
              type="button"
              onClick={() => setIsLocationOpen((prev) => !prev)}
              aria-expanded={isLocationOpen}
              className="flex items-center gap-1.5 rounded-full border border-[#E5E7EB] px-3 py-1.5 text-left transition-colors hover:bg-[#F6F7F8]"
            >
              <MapPin className="h-4 w-4 text-[#1B3B5C]" />
              <div className="leading-tight">
                <p className="text-[10px] text-[#5B6472]">Store area</p>
                <p className="flex items-center gap-1 text-[12px] font-semibold text-[#111827]">
                  <span>{location}</span>
                  <ChevronDown className="h-3 w-3" />
                </p>
              </div>
            </button>

            {isLocationOpen && (
              <div className="absolute top-12 right-0 w-52 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white py-1 shadow-lg">
                {SERVICE_LOCATIONS.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => {
                      setLocation(loc);
                      setIsLocationOpen(false);
                    }}
                    className={`flex w-full items-center justify-between px-4 py-2 text-left text-[13px] hover:bg-[#EEF3F7] ${
                      loc === location
                        ? "font-semibold text-[#1B3B5C]"
                        : "text-[#111827]"
                    }`}
                  >
                    <span>{loc}</span>
                    {loc === location && (
                      <span className="h-2 w-2 rounded-full bg-[#1B3B5C]" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle menu"
            aria-expanded={isMobileMenuOpen}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E7EB] text-[#111827] lg:hidden"
          >
            {isMobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Always-visible compact app search bar on mobile (< 1024px) */}
      {!pathname.startsWith("/medicines") && (
        <div className="mx-auto mt-2 max-w-[1380px] lg:hidden">
          <div className="flex h-10 items-center rounded-full border border-[#E5E7EB] bg-[#F6F7F8] px-3 focus-within:border-[#1B3B5C] focus-within:bg-white">
            <Search className="h-4 w-4 shrink-0 text-[#5B6472]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search medicines, salt names..."
              aria-label="Search medicines"
              className="h-full w-full bg-transparent px-2 text-[13px] text-[#111827] placeholder:text-[#5B6472] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="text-[#5B6472]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="mx-auto mt-2 max-w-[1380px] rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-lg lg:hidden">
          <div className="flex items-center rounded-full border border-[#E5E7EB] bg-[#F6F7F8] px-3">
            <Search className="h-4 w-4 text-[#5B6472]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search medicines..."
              className="h-10 w-full bg-transparent px-2 text-[14px] focus:outline-none"
            />
          </div>

          <div className="mt-3 flex items-center justify-between rounded-xl bg-[#EEF3F7] px-3 py-2.5">
            <span className="flex items-center gap-2 text-[13px] font-medium text-[#111827]">
              <MapPin className="h-4 w-4 text-[#1B3B5C]" />
              Store area
            </span>
            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="bg-transparent text-[13px] font-semibold text-[#1B3B5C] focus:outline-none"
            >
              {SERVICE_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <nav className="mt-3 grid grid-cols-2 gap-2 text-[14px] font-medium">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className="rounded-xl border border-[#E5E7EB] px-3 py-2.5 text-center hover:bg-[#F6F7F8]"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
