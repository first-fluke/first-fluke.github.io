import { ArchitecturePavilionBand } from "@/components/site/architecture-pavilion-band";
import { MulticloudCampusBand } from "@/components/site/multicloud-campus-band";
import { SecurityWalkthrough } from "@/components/site/security-walkthrough";

/**
 * Architecture, multi-cloud delivery and security on the Abyss ground. Three
 * 3D maquettes carry the explanation: the fullstack-starter pavilion, the
 * cloud campus, and the walk into an apartment estate that stands for the
 * seven layers of security. The copy beside each stays short and plain.
 */
export function ArchitectureSection() {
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
    </section>
  );
}
