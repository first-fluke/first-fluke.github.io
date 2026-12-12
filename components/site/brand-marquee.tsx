"use client";

import { ScrollVelocityMarquee } from "@/components/bits/scroll-velocity-marquee";
import { SOLUTIONS } from "@/lib/solutions";
import { useI18n } from "@/lib/i18n/use-i18n";

/**
 * Product ticker between the hero and About: the tagline plus every live
 * product name, scrolling continuously and accelerating with page scroll.
 */
export function BrandMarquee() {
  const { t } = useI18n();
  const labels = [
    "MAKE YOUR FIRST WIN",
    ...SOLUTIONS.map(
      (solution) => t.solutions.items[solution.id]?.name ?? solution.name,
    ),
  ];

  return (
    <div className="relative bg-[var(--color-primary)] text-white">
      <ScrollVelocityMarquee className="py-4 md:py-5">
        {labels.map((label, i) => (
          <span key={i} className="flex items-center">
            <span className="px-6 text-[15px] font-bold uppercase tracking-[0.14em] md:px-9 md:text-lg">
              {label}
            </span>
            <span aria-hidden className="text-[var(--color-glow)]">
              ✦
            </span>
          </span>
        ))}
      </ScrollVelocityMarquee>
    </div>
  );
}
