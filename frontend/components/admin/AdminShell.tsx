"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ExternalLink,
  LogOut,
  PackageCheck,
  Settings,
  UploadCloud,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { apiRequest } from "@/lib/api/client";

const ADMIN_NAV = [
  { href: "/admin", label: "Stock", icon: PackageCheck, ownerOnly: false },
  { href: "/admin/imports", label: "Import", icon: UploadCloud, ownerOnly: true },
  { href: "/admin/more", label: "More", icon: Settings, ownerOnly: false },
] as const;

interface AdminShellProps {
  title: string;
  subtitle?: string;
  role?: "owner" | "staff";
  children: React.ReactNode;
}

/**
 * Responsive admin shell matching the MediHeal emerald/mint aesthetic:
 * - Desktop (>= 1024px): clean sticky left sidebar + workspace area
 * - Mobile (< 1024px): native app-like top bar + fixed bottom tab bar
 */
export function AdminShell({
  title,
  subtitle,
  role = "owner",
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const visibleNav = ADMIN_NAV.filter((item) => !item.ownerOnly || role === "owner");

  const handleLogout = async () => {
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors on logout redirect
    } finally {
      router.push("/admin/login");
    }
  };

  return (
    <div className="min-h-dvh bg-[#F6F7F8] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#E5E7EB] bg-white lg:sticky lg:top-0 lg:flex lg:h-dvh">
        <div className="flex h-16 items-center gap-2.5 border-b border-[#E5E7EB] px-5">
          <BrandLogo size="md" />
          <div className="leading-tight">
            <p className="text-[15px] font-bold leading-tight tracking-[-0.02em] text-[#111827]">
              Kanpur <span className="text-[#1B3B5C]">Medical</span>
            </p>
            <p className="text-[11px] font-medium text-[#5B6472] uppercase">
              {role} Console
            </p>
          </div>
        </div>

        <nav aria-label="Admin sidebar" className="flex-1 space-y-1 p-3">
          {visibleNav.map((item) => {
            const isActive =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`flex h-11 items-center gap-3 rounded-xl px-3.5 text-[14px] font-semibold transition-colors ${
                  isActive
                    ? "bg-[#1B3B5C] text-white"
                    : "text-[#5B6472] hover:bg-[#EEF3F7] hover:text-[#1B3B5C]"
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={2} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-[#E5E7EB] p-3">
          <Link
            href="/"
            className="flex h-10 items-center gap-2.5 rounded-xl px-3.5 text-[13px] font-medium text-[#5B6472] hover:bg-[#F6F7F8] hover:text-[#111827]"
          >
            <ExternalLink className="h-4 w-4" />
            <span>View storefront</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex h-10 w-full items-center gap-2.5 rounded-xl px-3.5 text-[13px] font-medium text-[#B42318] hover:bg-red-50"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top App Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#E5E7EB] bg-white px-4 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo size="sm" className="lg:hidden" />
            <div className="min-w-0">
              <h1 className="truncate text-[18px] font-bold leading-tight text-[#111827]">
                {title}
              </h1>
              {subtitle && (
                <p className="truncate text-[12px] text-[#5B6472]">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-full bg-[#EEF3F7] px-2.5 py-1 text-[11px] font-bold uppercase text-[#1B3B5C]">
              {role}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] text-[#5B6472] hover:text-[#B42318] lg:hidden"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1100px] flex-1 px-4 pt-5 pb-28 lg:px-8 lg:pt-8 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile App Bottom Tab Bar (< 1024px) */}
      <nav
        aria-label="Admin mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#E5E7EB] bg-white/95 backdrop-blur-md lg:hidden"
        style={{ paddingBottom: "max(0.35rem, env(safe-area-inset-bottom))" }}
      >
        <div
          className={`mx-auto grid max-w-md items-center px-2 pt-1 ${
            visibleNav.length === 2 ? "grid-cols-2" : "grid-cols-3"
          }`}
        >
          {visibleNav.map((item) => {
            const isActive =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition-colors active:scale-95 ${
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
                  className={`flex h-7 w-7 items-center justify-center rounded-full ${
                    isActive ? "bg-[#EEF3F7]" : ""
                  }`}
                >
                  <Icon className="h-[19px] w-[19px]" strokeWidth={isActive ? 2.2 : 1.8} />
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
