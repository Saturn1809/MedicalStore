"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ExternalLink,
  LogOut,
  PackageCheck,
  Settings,
  UploadCloud,
  Users,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { apiRequest } from "@/lib/api/client";

export interface AdminAuthUser {
  id: string;
  storeId: string;
  email: string;
  name: string;
  role: "owner" | "staff";
  mustChangePassword?: boolean;
}

const ADMIN_NAV = [
  { href: "/admin", label: "Stock", icon: PackageCheck, ownerOnly: false },
  { href: "/admin/users", label: "Users", icon: Users, ownerOnly: true },
  { href: "/admin/imports", label: "Import", icon: UploadCloud, ownerOnly: true },
  { href: "/admin/more", label: "Store", icon: Settings, ownerOnly: false },
] as const;

interface AdminShellProps {
  title: string;
  subtitle?: string;
  role?: "owner" | "staff";
  requireOwner?: boolean;
  children: React.ReactNode | ((user: AdminAuthUser) => React.ReactNode);
}

function AdminAuthSkeleton() {
  return (
    <div
      className="min-h-dvh bg-[#F6F7F8] lg:flex"
      aria-busy="true"
      aria-label="Verifying admin session"
    >
      <aside className="hidden w-64 shrink-0 border-r border-[#E5E7EB] bg-white p-4 lg:flex lg:flex-col lg:gap-3">
        <div className="h-10 w-40 animate-pulse rounded-xl bg-[#E5E7EB]" />
        <div className="mt-4 space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-11 w-full animate-pulse rounded-xl bg-[#F1F3F5]"
            />
          ))}
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-16 items-center justify-between border-b border-[#E5E7EB] bg-white px-4 lg:px-8">
          <div className="space-y-2">
            <div className="h-4 w-44 animate-pulse rounded-md bg-[#E5E7EB]" />
            <div className="h-3 w-28 animate-pulse rounded-md bg-[#F1F3F5]" />
          </div>
          <div className="h-6 w-16 animate-pulse rounded-full bg-[#E5E7EB]" />
        </div>
        <main className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6 lg:px-8">
          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-2xl border border-[#E5E7EB] bg-white"
              />
            ))}
          </div>
          <div className="h-12 w-full animate-pulse rounded-full bg-white" />
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-20 w-full animate-pulse rounded-2xl border border-[#E5E7EB] bg-white"
              />
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}

/**
 * Auth-guarded responsive admin shell:
 * - Verifies session via `GET /auth/me` and auto-redirects to `/admin/login` on 401/failure.
 * - Renders a clean skeleton loader while checking auth (zero flash of protected content).
 * - Enforces owner-only route access when `requireOwner` is true.
 */
export function AdminShell({
  title,
  subtitle,
  requireOwner = false,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [authUser, setAuthUser] = useState<AdminAuthUser | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    apiRequest<{ user: AdminAuthUser }>("/auth/me")
      .then((res) => {
        if (!active) return;
        const user = res.data.user;
        if (requireOwner && user.role !== "owner") {
          router.replace("/admin");
          return;
        }
        setAuthUser(user);
        setChecking(false);
      })
      .catch(() => {
        if (!active) return;
        router.replace("/admin/login");
      });

    return () => {
      active = false;
    };
  }, [requireOwner, router]);

  if (checking || !authUser) {
    return <AdminAuthSkeleton />;
  }

  const role = authUser.role;
  const visibleNav = ADMIN_NAV.filter((item) => !item.ownerOnly || role === "owner");

  const handleLogout = async () => {
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors on logout redirect
    } finally {
      router.replace("/admin/login");
    }
  };

  return (
    <div className="min-h-dvh bg-[#F6F7F8] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#E5E7EB] bg-white lg:sticky lg:top-0 lg:flex lg:h-dvh">
        <div className="flex h-16 items-center gap-2.5 border-b border-[#E5E7EB] px-5">
          <BrandLogo size="md" />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[15px] font-bold leading-tight tracking-[-0.02em] text-[#111827]">
              Kanpur <span className="text-[#1B3B5C]">Medical</span>
            </p>
            <p className="text-[11px] font-medium uppercase text-[#5B6472]">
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
          <div className="px-3.5 py-2">
            <p className="truncate text-[13px] font-semibold text-[#111827]">
              {authUser.name}
            </p>
            <p className="truncate text-[11px] text-[#5B6472]">
              {authUser.email}
            </p>
          </div>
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

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-28 lg:px-8 lg:py-8">
          {typeof children === "function" ? children(authUser) : children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation */}
      <nav
        aria-label="Admin mobile navigation"
        className="fixed right-0 bottom-0 left-0 z-40 border-t border-[#E5E7EB] bg-white/95 backdrop-blur-md lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div
          className={`grid h-16 ${
            visibleNav.length === 4
              ? "grid-cols-4"
              : visibleNav.length === 3
                ? "grid-cols-3"
                : "grid-cols-2"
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
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
                  isActive ? "text-[#1B3B5C]" : "text-[#5B6472]"
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.4 : 1.8} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
