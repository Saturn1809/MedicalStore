"use client";

import { usePathname } from "next/navigation";

/**
 * Applies horizontal and bottom safe-area padding on public routes,
 * leaving /admin routes full-bleed for their dedicated app shell.
 */
export function SiteMain({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) {
    return <>{children}</>;
  }
  return <main className="mx-auto w-full px-4 pb-24 sm:px-6 lg:px-8 lg:pb-0">{children}</main>;
}
