import { HeroSection } from "@/components/sections/HeroSection";
import { FsdaDisclosureSection } from "@/components/sections/FsdaDisclosureSection";
import { CategoryAndDealsSections } from "@/components/sections/CategoryAndDealsSections";
import { RecentAndBentoSections } from "@/components/sections/RecentAndBentoSections";
import { SocialAndTrustSections } from "@/components/sections/SocialAndTrustSections";
import { ScrollReveal } from "@/components/ui/ScrollReveal";

export default function HomePage() {
  return (
    <div className="pb-6">
      <HeroSection />
      <ScrollReveal>
        <FsdaDisclosureSection />
      </ScrollReveal>
      <ScrollReveal delay={0.04}>
        <CategoryAndDealsSections />
      </ScrollReveal>
      <ScrollReveal delay={0.04}>
        <RecentAndBentoSections />
      </ScrollReveal>
      <ScrollReveal delay={0.04}>
        <SocialAndTrustSections />
      </ScrollReveal>
    </div>
  );
}
