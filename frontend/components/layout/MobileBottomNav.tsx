"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText, Home, MapPin, Pill } from "lucide-react";

const PUBLIC_TABS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/medicines", label: "Medicines", icon: Pill },
  { href: "/licence", label: "Licence", icon: FileText },
  { href: "/visit", label: "Visit", icon: MapPin },
] as const;

/**
 * App-like fixed bottom navigation bar shown only on mobile/tablet (< 1024px)
 * for public storefront routes. Hidden on /admin routes.
 */
export function MobileBottomNav() {
  const pathname = usePathname();

  if (pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <nav
      aria-label="Mobile app navigation"
      className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#E5E7EB] bg-white/95 backdrop-blur-md lg:hidden"
      style={{ paddingBottom: "max(0.35rem, env(safe-area-inset-bottom))" }}
    >
      <div className="mx-auto grid max-w-lg grid-cols-4 items-center px-2 pt-1">
        {PUBLIC_TABS.map((tab) => {
          const isActive =
            tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
          const Icon = tab.icon;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold transition-colors active:scale-95 ${
                isActive ? "text-[#1B3B5C]" : "text-[#5B6472]"
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[2.5px] w-8 rounded-full bg-[#1B3B5C]"
                />
              )}
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                  isActive ? "bg-[#EEF3F7]" : ""
                }`}
              >
                <Icon
                  className="h-[19px] w-[19px]"
                  strokeWidth={isActive ? 2.2 : 1.8}
                />
              </span>
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
