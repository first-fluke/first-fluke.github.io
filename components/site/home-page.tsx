import { readFileSync } from "node:fs";
import { AiSection } from "@/components/site/ai-section";
import { ArchitectureSection } from "@/components/site/architecture-section";
import { BackToTop } from "@/components/site/back-to-top";
import { BrandMarquee } from "@/components/site/brand-marquee";
import { BuildServiceSection } from "@/components/site/build-service-section";
import { CompanyIntro } from "@/components/site/company-intro";
import { ContactSection } from "@/components/site/contact-section";
import { Footer } from "@/components/site/footer";
import { Hero } from "@/components/site/hero";
import { NumbersSection } from "@/components/site/numbers-section";
import { OmaSection } from "@/components/site/oma-section";
import { ProductFaq } from "@/components/site/product-faq";
import { SiteHeader } from "@/components/site/site-header";
import { SolutionsShowcase } from "@/components/site/solutions-showcase";
import { TeamSection } from "@/components/site/team-section";
import { WebsiteProjectsSection } from "@/components/site/website-projects-section";
import type { Locale } from "@/lib/i18n/i18n.types";

const inlineWebp = (path: string) => `data:image/webp;base64,${readFileSync(path).toString("base64")}`;

/** A still of the hero scene, shown until three.js draws its first frame. */
const HERO_POSTER = {
  wide: inlineWebp("public/hero-logo-poster.webp"),
  portrait: inlineWebp("public/hero-logo-portrait.webp"),
};
const MASCOT_COVER = inlineWebp("public/firstfluke-mascot-cover.webp");

export function HomePage({ locale = "ko" }: { locale?: Locale }) {
  return (
    <>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <Hero poster={HERO_POSTER} />
        <BrandMarquee />
        <CompanyIntro />
        <SolutionsShowcase />
        <BuildServiceSection />
        <WebsiteProjectsSection />
        <NumbersSection locale={locale} />
        <OmaSection />
        <ArchitectureSection />
        <AiSection locale={locale} />
        <TeamSection />
        <ProductFaq locale={locale} />
        <ContactSection mascotCover={MASCOT_COVER} />
      </main>
      <Footer />
      <BackToTop />
    </>
  );
}
