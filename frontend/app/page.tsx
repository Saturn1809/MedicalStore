import { Suspense } from "react";
import { HeroSection } from "@/components/sections/HeroSection";
import { FsdaDisclosureSection } from "@/components/sections/FsdaDisclosureSection";
import { CategoryAndDealsSections } from "@/components/sections/CategoryAndDealsSections";
import { RecentAndBentoSections } from "@/components/sections/RecentAndBentoSections";
import { SocialAndTrustSections } from "@/components/sections/SocialAndTrustSections";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { fetchPublicStore } from "@/lib/api/public";

async function HomeContent() {
  const store = await fetchPublicStore();

  return (
    <div className="pb-6">
      <HeroSection store={store} />
      <ScrollReveal>
        <FsdaDisclosureSection store={store} />
      </ScrollReveal>
      <ScrollReveal delay={0.04}>
        <CategoryAndDealsSections />
      </ScrollReveal>
      <ScrollReveal delay={0.04}>
        <RecentAndBentoSections />
      </ScrollReveal>
      <ScrollReveal delay={0.04}>
        <SocialAndTrustSections store={store} />
      </ScrollReveal>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1380px] space-y-6 py-10">
          <div className="h-[420px] animate-pulse rounded-3xl bg-[#F1F3F5]" />
          <div className="h-64 animate-pulse rounded-3xl bg-[#F1F3F5]" />
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
