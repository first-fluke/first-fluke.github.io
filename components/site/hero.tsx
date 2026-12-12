"use client";

import Image from "next/image";
import { useScroll, useTransform } from "motion/react";
import * as motion from "motion/react-m";
import type { CSSProperties } from "react";
import { HeroLogoCanvas } from "@/components/site/hero-logo-canvas";
import { SelectionBadge } from "@/components/site/selection-badge";
import { LinkButton } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/use-i18n";

/**
 * The first screen: headline and actions in the server HTML, the logo scene
 * behind them. The poster is a still of the same scene, inlined so the hero
 * is never empty while three.js loads.
 */
export function Hero({ poster }: { poster: { wide: string; portrait: string } }) {
  const { t } = useI18n();
  const { scrollY } = useScroll();
  const contentOpacity = useTransform(scrollY, [0, 520], [1, 0]);
  const contentY = useTransform(scrollY, [0, 520], [0, -70]);
  const footOpacity = useTransform(scrollY, [0, 160], [1, 0]);

  return (
    <section
      id="top"
      className="on-dark relative isolate flex min-h-[100svh] flex-col overflow-clip bg-[var(--color-abyss)] text-[var(--color-on-dark)]"
    >
      <div aria-hidden className="absolute inset-0 -z-10">
        <picture>
          <source media="(aspect-ratio < 23/20)" srcSet={poster.portrait} />
          <Image
            src={poster.wide}
            alt=""
            fill
            unoptimized
            loading="eager"
            fetchPriority="high"
            decoding="async"
            sizes="100vw"
            className="object-cover [@media(min-aspect-ratio:23/20)]:object-[75%_center]"
          />
        </picture>
        <HeroLogoCanvas />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(4_20_15/0.78)_0%,rgb(4_20_15/0.3)_42%,transparent_62%)] lg:bg-[linear-gradient(90deg,rgb(4_20_15/0.82)_0%,rgb(4_20_15/0.45)_38%,transparent_62%)]" />
      </div>

      <motion.div
        style={{ opacity: contentOpacity, y: contentY }}
        className="wrap flex flex-1 flex-col justify-start pt-28 pb-16 max-sm:pb-64 md:pt-36 lg:justify-center lg:pt-24"
      >
        <div className="max-w-[44rem]">
          <div className="hero-enter" style={{ "--step": 0 } as CSSProperties}>
            <SelectionBadge variant="chip" />
          </div>
          <p
            className="hero-enter eyebrow mt-6 text-[var(--color-glow)]"
            style={{ "--step": 1 } as CSSProperties}
          >
            MAKE YOUR FIRST WIN
          </p>
          <h1 className="mt-4 text-[2.6rem] leading-[1.12] font-extrabold tracking-[-0.03em] sm:text-6xl lg:text-[5.25rem] lg:leading-[1.06]">
            <span className="hero-line" style={{ "--line": 0 } as CSSProperties}>
              <span>{t.hero.titleLine1}</span>
            </span>
            <span className="hero-line" style={{ "--line": 1 } as CSSProperties}>
              <span>{t.hero.titleLine2}</span>
            </span>
          </h1>
          <p
            className="hero-enter mt-6 max-w-[34rem] text-[17px] leading-relaxed text-[var(--color-on-dark-muted)] md:text-xl [&:lang(ja)]:[word-break:auto-phrase]"
            style={{ "--step": 2 } as CSSProperties}
          >
            {t.hero.subtitleLead}{" "}
            <span className="whitespace-nowrap font-semibold text-[var(--color-on-dark)]">FIRST FLUKE.</span>
          </p>
          <div
            className="hero-enter mt-9 flex flex-col gap-3 sm:flex-row"
            style={{ "--step": 3 } as CSSProperties}
          >
            <LinkButton href="#solutions" size="lg" variant="outlineInverse">
              {t.hero.ctaSolutions}
            </LinkButton>
            <LinkButton href="#contact" size="lg" variant="inverse">
              {t.hero.ctaContact}
            </LinkButton>
          </div>
        </div>
      </motion.div>

      <motion.div
        style={{ opacity: footOpacity }}
        className="wrap flex items-end justify-between gap-6 pb-7 text-[13px] text-[var(--color-on-dark-muted)] md:pb-9"
      >
        <p className="max-w-[22rem] leading-relaxed">
          <span className="font-mono italic text-[var(--color-on-dark)]">fluke (n.)</span>{" "}
          {t.hero.definition}
        </p>
        <a
          href="#about"
          aria-label={t.hero.scrollHintAria}
          className="hidden flex-col items-center gap-2 rounded-full transition-colors hover:text-[var(--color-on-dark)] md:flex"
        >
          <span className="flex h-9 w-[22px] items-start justify-center rounded-full border border-current/50 p-[3px]">
            <span
              aria-hidden
              className="block h-1.5 w-1.5 rounded-full bg-current [animation:pulse-dot_1.7s_ease-in-out_infinite]"
            />
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em]">Scroll</span>
        </a>
      </motion.div>
    </section>
  );
}
