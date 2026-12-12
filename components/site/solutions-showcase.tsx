"use client";

import { useEffect, useRef } from "react";
import { ProductShowcasePanel } from "@/components/site/product-showcase-panel";
import { SOLUTIONS } from "@/lib/solutions";
import { useI18n } from "@/lib/i18n/use-i18n";

/** Distance from the viewport top where the first panel pins, below the header. */
const PIN_TOP = 88;
/** Each later panel pins a little lower, so the edges of the earlier ones show. */
const PIN_STEP = 12;

/**
 * Live products as a stack: each panel pins in turn and the next one slides
 * over it, so one product is in focus at a time. Panels taller than the screen
 * pin once their foot is visible, so their link is always reachable.
 */
export function SolutionsShowcase() {
  const { t } = useI18n();
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const items = Array.from(list.children) as HTMLElement[];
    const panels = items.map((item) => item.firstElementChild as HTMLElement);
    const shades = items.map((item) => item.querySelector<HTMLElement>("[data-shade]"));
    let pins: number[] = [];
    let frame = 0;

    const measure = () => {
      const viewport = window.innerHeight;
      pins = items.map((item, index) => {
        const height = item.offsetHeight;
        const top = Math.min(PIN_TOP + index * PIN_STEP, viewport - height - 16);
        item.style.top = `${top}px`;
        return top;
      });
    };

    const update = () => {
      frame = 0;
      for (let index = 0; index < items.length - 1; index++) {
        const next = items[index + 1].getBoundingClientRect().top;
        const height = items[index].offsetHeight;
        const covered = Math.min(1, Math.max(0, 1 - (next - pins[index + 1]) / Math.max(1, height)));
        panels[index].style.transform = `scale(${1 - covered * 0.06})`;
        const shade = shades[index];
        if (shade) shade.style.opacity = String(covered * 0.55);
      }
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onResize = () => {
      measure();
      update();
    };

    measure();
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <section id="solutions" aria-labelledby="solutions-heading" className="bg-[var(--color-bg)] pt-28 pb-16 md:pt-40 md:pb-24">
      <div className="wrap">
        <p className="eyebrow text-[var(--color-primary)]">Solution</p>
        <div className="mt-3 grid gap-5 lg:grid-cols-[7fr_5fr] lg:items-end">
          <h2 id="solutions-heading" className="display-2 text-[var(--color-primary)]">
            {t.solutions.heading}
          </h2>
          <p className="text-[16px] leading-relaxed text-[var(--color-fg-muted)] md:text-lg">{t.solutions.subtitle}</p>
        </div>

        <ol ref={listRef} className="mt-12 flex flex-col gap-[18svh] md:mt-16">
          {SOLUTIONS.map((solution, index) => {
            const copy = t.solutions.items[solution.id] ?? { ...solution, features: [] };
            return (
              <li key={solution.id} className="sticky" style={{ top: PIN_TOP + index * PIN_STEP }}>
                <div className="relative origin-top will-change-transform">
                  <ProductShowcasePanel
                    product={solution}
                    copy={copy}
                    badge={t.solutions.liveBadge}
                    cta={t.solutions.viewCta}
                    ctaAria={t.solutions.openAria.replace("{name}", copy.name)}
                    position={`${String(index + 1).padStart(2, "0")} / ${String(SOLUTIONS.length).padStart(2, "0")}`}
                  />
                  <div
                    aria-hidden
                    data-shade
                    className="pointer-events-none absolute inset-0 rounded-[28px] bg-[var(--color-abyss)] opacity-0"
                  />
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
