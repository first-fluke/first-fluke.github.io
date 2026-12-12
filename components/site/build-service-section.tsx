"use client";

import Image from "next/image";
import { useRef } from "react";
import { useScroll, useTransform } from "motion/react";
import * as motion from "motion/react-m";
import { LinkButton } from "@/components/ui/button";
import { MODOO_FOUNDERS } from "@/lib/site-figures.constants";
import { SOLUTIONS } from "@/lib/solutions";
import { useI18n } from "@/lib/i18n/use-i18n";

const ORBIT_FRAMES: Record<string, string> = {
  "contents-haejo": "bg-[#1373f4]",
};

/**
 * 서비스 구축: building AI services for customers, backed only by what the
 * company demonstrably runs (its products, oh-my-agent, the founders who chose
 * it in 모두의 창업 2026).
 */
export function BuildServiceSection() {
  const { t } = useI18n();
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start end", "end start"] });
  const spin = useTransform(scrollYProgress, [0, 1], [-50, 70]);
  const counterSpin = useTransform(spin, (value) => -value);

  const proofs = [
    { label: t.buildService.proofs.products, href: "#solutions" },
    { label: t.buildService.proofs.harness, href: "#oma" },
    { label: t.buildService.proofs.founders.replace("{founders}", String(MODOO_FOUNDERS)) },
  ];

  return (
    <section
      ref={sectionRef}
      id="build-service"
      aria-labelledby="build-service-heading"
      className="overflow-x-clip bg-white py-28 md:py-40"
    >
      <div className="wrap grid items-center gap-14 lg:grid-cols-[6fr_5fr] lg:gap-20">
        <div>
          <p className="eyebrow text-[var(--color-primary)]">Build · 01</p>
          <h2 id="build-service-heading" className="display-2 mt-3 text-[var(--color-primary)]">
            {t.buildService.heading}
          </h2>
          <p className="mt-6 text-[22px] leading-snug font-bold tracking-[-0.01em] text-[var(--color-fg)] md:text-[28px]">
            {t.buildService.lead}
          </p>
          <p className="mt-5 max-w-[40rem] text-[16px] leading-[1.85] text-[var(--color-fg-muted)] md:text-[17px]">
            {t.buildService.body}
          </p>
          <ul className="mt-8 flex flex-col">
            {proofs.map((proof) => (
              <li key={proof.label} className="border-t border-[var(--color-border)] last:border-b">
                {proof.href ? (
                  <a
                    href={proof.href}
                    className="group flex min-h-14 items-center justify-between gap-4 py-3 text-[16px] font-semibold text-[var(--color-fg)] transition-colors hover:text-[var(--color-primary)]"
                  >
                    {proof.label}
                    <span aria-hidden className="text-[var(--color-primary)] transition-transform duration-200 group-hover:translate-x-1">
                      →
                    </span>
                  </a>
                ) : (
                  <p className="flex min-h-14 items-center py-3 text-[16px] font-semibold text-[var(--color-fg)]">{proof.label}</p>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-9 flex justify-end">
            <LinkButton href="#contact" size="lg" data-form-actions>
              {t.buildService.cta}
            </LinkButton>
          </div>
        </div>

        <div role="img" aria-label={t.buildService.orbitAria} className="relative mx-auto aspect-square w-full max-w-[30rem]">
          <div aria-hidden className="absolute inset-[6%] rounded-full border border-[var(--color-bg-soft)]" />
          <div aria-hidden className="absolute inset-[24%] rounded-full border border-[var(--color-bg-soft)]" />
          <div aria-hidden className="absolute inset-[38%] grid place-items-center rounded-full bg-[var(--color-abyss)] shadow-[var(--shadow-panel)]">
            <Image src="/logo-small.webp" alt="" width={56} height={56} unoptimized className="h-[46%] w-auto" />
          </div>
          <motion.div aria-hidden className="absolute inset-[6%]" style={{ rotate: spin }}>
            {SOLUTIONS.map((solution, index) => {
              const angle = (index / SOLUTIONS.length) * Math.PI * 2 - Math.PI / 2;
              const name = t.solutions.items[solution.id]?.name ?? solution.name;
              return (
                <div
                  key={solution.id}
                  className="absolute"
                  style={{
                    left: `${50 + Math.cos(angle) * 50}%`,
                    top: `${50 + Math.sin(angle) * 50}%`,
                  }}
                >
                  <motion.div className="flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2" style={{ rotate: counterSpin }}>
                    <span className={`grid h-14 w-14 place-items-center overflow-hidden rounded-full shadow-[0_10px_24px_-8px_rgb(15_76_58/0.35)] ring-1 ring-black/5 md:h-16 md:w-16 ${ORBIT_FRAMES[solution.id] ?? "bg-white"}`}>
                      {solution.iconSrc && (
                        <Image src={solution.iconSrc} alt="" width={40} height={40} unoptimized className="h-10 w-10 object-contain" />
                      )}
                    </span>
                    <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[12px] font-semibold whitespace-nowrap text-[var(--color-primary)] shadow-sm">
                      {name}
                    </span>
                  </motion.div>
                </div>
              );
            })}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
