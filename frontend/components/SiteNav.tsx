"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText, Home, MapPin, Pill } from "lucide-react";

const TABS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/medicines", label: "Medicines", icon: Pill },
  { href: "/licence", label: "Licence", icon: FileText },
  { href: "/visit", label: "Visit", icon: MapPin },
] as const;

interface SiteNavProps {
  storeName: string;
}

export function SiteNav({ storeName }: SiteNavProps) {
  const pathname = usePathname();

  const activeIndex = Math.max(
    0,
    TABS.findIndex((tab) =>
      tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href)
    )
  );

  return (
    <>
      {/* Top header: store name always visible; tabs appear here at >= 800px */}
      <header className="sticky top-0 z-30 border-b border-[var(--color-line)] bg-[var(--color-base)]">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 min-[800px]:px-6">
          <Link
            href="/"
            className="text-[18px] font-bold tracking-[-0.01em] text-[var(--color-ink)]"
          >
            {storeName}
          </Link>

          {/* Desktop / Tablet top tabs (>= 800px) */}
          <nav
            aria-label="Primary navigation"
            className="relative hidden h-full items-center min-[800px]:flex"
          >
            <div className="relative grid h-full grid-cols-4">
              {TABS.map((tab) => {
                const isActive =
                  tab.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(tab.href);
                const Icon = tab.icon;

                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`flex min-w-[104px] items-center justify-center gap-2 px-3 text-[14px] font-medium transition-colors duration-150 ${
                      isActive
                        ? "text-[var(--color-action)]"
                        : "text-[var(--color-muted)] hover:text-[var(--color-ink)]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                    <span>{tab.label}</span>
                  </Link>
                );
              })}

              {/* Sliding active indicator (250ms ease-calm) */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 h-[2px] w-1/4 bg-[var(--color-action)] transition-transform duration-250 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none"
                style={{ transform: `translateX(${activeIndex * 100}%)` }}
              />
            </div>
          </nav>
        </div>
      </header>

      {/* Mobile bottom glass tab bar (< 800px) */}
      <nav
        aria-label="Mobile navigation"
        className="glass-surface pb-safe fixed right-0 bottom-0 left-0 z-40 border-t min-[800px]:hidden"
      >
        <div className="relative grid grid-cols-4">
          {/* Sliding top indicator (250ms ease-calm) */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 h-[2px] w-1/4 bg-[var(--color-action)] transition-transform duration-250 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none"
            style={{ transform: `translateX(${activeIndex * 100}%)` }}
          />

          {TABS.map((tab) => {
            const isActive =
              tab.href === "/"
                ? pathname === "/"
                : pathname.startsWith(tab.href);
            const Icon = tab.icon;

            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={`menu-row flex min-h-[56px] flex-col items-center justify-center gap-1 text-[12px] font-medium transition-colors duration-150 ${
                  isActive
                    ? "text-[var(--color-action)]"
                    : "text-[var(--color-muted)]"
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.1 : 1.75} />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
