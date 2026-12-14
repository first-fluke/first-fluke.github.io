"use client";

import { useCallback, useState } from "react";
import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/csr/ArrowUpRight";
import { WebGLStageCanvas } from "@/components/site/webgl-stage-canvas";
import { LinkButton } from "@/components/ui/button";
import { ARCHITECTURE_LAYER_IDS, FULLSTACK_STARTER_URL } from "@/lib/architecture.constants";
import type { ArchitecturePavilionScene } from "@/lib/architecture-pavilion.scene";
import { cn } from "@/lib/cn";
import { useI18n } from "@/lib/i18n/use-i18n";

/**
 * fullstack-starter: the section heading, two sentences on what it is, and the
 * cutaway pavilion whose four floors the list beside it lights one at a time.
 */
export function ArchitecturePavilionBand() {
  const { t } = useI18n();
  const copy = t.architecture;
  const [activeLayer, setActiveLayer] = useState(0);

  const syncScene = useCallback(
    (scene: ArchitecturePavilionScene) => scene.setActiveLayer(activeLayer),
    [activeLayer],
  );

  return (
    <div>
      <div className="grid gap-8 lg:grid-cols-[7fr_5fr] lg:items-end lg:gap-16">
        <h2 id="architecture-heading" className="display-2 text-[var(--color-on-dark)]">
          {copy.heading}
        </h2>
        <div>
          <p className="text-[16px] leading-[1.85] text-[var(--color-on-dark-muted)] md:text-[17px]">
            {copy.introLead}
            <strong className="font-mono font-semibold text-[var(--color-glow)]">{copy.introStrong}</strong>
            {copy.introTail}
          </p>
          <div className="mt-7 flex justify-end" data-form-actions>
            <LinkButton href={FULLSTACK_STARTER_URL} target="_blank" rel="noopener noreferrer" variant="inverse">
              {copy.ctaRepo}
              <ArrowUpRightIcon size={17} weight="bold" aria-hidden />
            </LinkButton>
          </div>
        </div>
      </div>

      <div className="mt-12 grid gap-6 md:mt-16 lg:grid-cols-[7fr_5fr] lg:items-stretch">
        <div
          role="img"
          aria-label={copy.pavilion.stageAria}
          className="relative h-[340px] min-w-0 overflow-hidden rounded-[28px] border border-[var(--color-deep-line)] bg-[var(--color-abyss)] sm:h-[420px] lg:h-auto lg:min-h-[520px]"
        >
          <WebGLStageCanvas scene="pavilion" onSync={syncScene} />
        </div>

        <ol
          aria-label={copy.pavilion.listAria}
          className="flex min-w-0 flex-col divide-y divide-[var(--color-deep-line)] overflow-hidden rounded-[28px] border border-[var(--color-deep-line)] bg-[var(--color-deep)]"
        >
          {ARCHITECTURE_LAYER_IDS.map((layerId, index) => {
            const layer = copy.pavilion.layers[layerId];
            const selected = activeLayer === index;
            return (
              <li key={layerId} className="flex flex-1">
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActiveLayer(index)}
                  onMouseEnter={() => setActiveLayer(index)}
                  onFocus={() => setActiveLayer(index)}
                  className={cn(
                    "focus-inset flex min-h-11 w-full cursor-pointer flex-col justify-center gap-1.5 px-6 py-5 text-left transition-colors duration-200 md:px-7 md:py-6",
                    selected ? "bg-[var(--color-deep-raised)]" : "hover:bg-[var(--color-deep-raised)]/60",
                  )}
                >
                  <span
                    className={cn(
                      "text-[18px] leading-snug font-bold tracking-[-0.01em] transition-colors duration-200 md:text-[20px]",
                      selected ? "text-[var(--color-glow)]" : "text-[var(--color-on-dark)]",
                    )}
                  >
                    {layer.title}
                  </span>
                  <span className="text-[15px] leading-[1.7] text-[var(--color-on-dark-muted)] md:text-[16px]">
                    {layer.summary}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
