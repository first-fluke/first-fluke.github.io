"use client";

import { ArchitecturePavilionBand } from "@/components/site/architecture-pavilion-band";
import { MulticloudCampusBand } from "@/components/site/multicloud-campus-band";
import { SecurityWalkthrough } from "@/components/site/security-walkthrough";
import { LinkButton } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/use-i18n";

/**
 * Architecture, multi-cloud delivery and security on the Abyss ground. Three
 * 3D maquettes carry the explanation: the fullstack-starter pavilion, the
 * cloud campus, and the walk into an apartment estate that stands for the six
 * layers of security. The copy beside each stays short and plain.
 */
export function ArchitectureSection() {
  const { t } = useI18n();

  return (
    <section
      id="architecture"
      aria-labelledby="architecture-heading"
      className="on-dark relative bg-[var(--color-abyss)] text-[var(--color-on-dark)]"
    >
      <div className="wrap flex flex-col gap-24 pt-28 md:gap-32 md:pt-40">
        <ArchitecturePavilionBand />
        <MulticloudCampusBand />
      </div>

      <SecurityWalkthrough />

      <div className="wrap pt-8 pb-28 md:pt-12 md:pb-40">
        <div className="flex justify-end" data-form-actions>
          <LinkButton href="#contact" variant="inverse" size="lg">
            {t.architecture.closingCta}
          </LinkButton>
        </div>
      </div>
    </section>
  );
}
