"use client";

import { ProductShowcasePanel } from "@/components/site/product-showcase-panel";
import { SearchCaseCharts } from "@/components/site/search-case-charts";
import { LinkButton } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/use-i18n";
import { WEBSITE_PROJECTS } from "@/lib/website-projects";

/**
 * 홈페이지 구축: websites built for customers, the client work, and the
 * search results measured on a Medi24 clinic website.
 */
export function WebsiteProjectsSection() {
  const { t } = useI18n();

  return (
    <section
      id="websites"
      aria-labelledby="websites-heading"
      className="bg-[var(--color-bg)] py-28 md:py-40"
    >
      <div className="wrap">
        <p className="eyebrow text-[var(--color-primary)]">Build · 02</p>
        <div className="mt-3 grid gap-6 lg:grid-cols-[7fr_5fr] lg:items-end lg:gap-16">
          <div>
            <h2 id="websites-heading" className="display-2 text-[var(--color-primary)]">
              {t.websiteProjects.heading}
            </h2>
            <p className="mt-6 text-[22px] leading-snug font-bold tracking-[-0.01em] text-[var(--color-fg)] md:text-[28px]">
              {t.websiteProjects.lead}
            </p>
          </div>
          <div>
            <p className="text-[16px] leading-relaxed break-keep text-[var(--color-fg-muted)] md:text-lg [&:lang(ja)]:break-normal">
              {t.websiteProjects.subtitle}
            </p>
            <div className="mt-6 flex justify-end" data-form-actions>
              <LinkButton href="#contact" size="lg">
                {t.websiteProjects.contactCta}
              </LinkButton>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-6 md:mt-16">
          {WEBSITE_PROJECTS.map((project) => {
            const copy = t.websiteProjects.items[project.id];
            return (
              <ProductShowcasePanel
                key={project.id}
                product={project}
                copy={copy}
                badge={t.websiteProjects.badge}
                cta={t.solutions.viewCta}
                ctaAria={t.solutions.openAria.replace("{name}", copy.name)}
              />
            );
          })}
        </div>

        <SearchCaseCharts />
      </div>
    </section>
  );
}
