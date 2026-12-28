import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { StoreProvider } from "@/components/commerce/StoreProvider";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { SiteMain } from "@/components/layout/SiteMain";
import { SiteLoader } from "@/components/ui/SiteLoader";
import { fetchPublicStore } from "@/lib/api/public";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kanpur Medical Store — UP FSDA Verified Pharmacy",
  description:
    "Public UP FSDA pharmacy disclosure, drug licence details, registered pharmacist, and weekly updated stock at Kanpur Medical Store.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const store = await fetchPublicStore();

  return (
    <html lang="en" className={jakarta.variable}>
      <body className="min-h-dvh bg-white text-[#111827]">
        <SiteLoader />
        <StoreProvider>
          <SiteHeader />
          <SiteMain>{children}</SiteMain>
          <SiteFooter store={store} />
          <MobileBottomNav />
        </StoreProvider>
      </body>
    </html>
  );
}
