"use client";

import { useRef } from "react";
import { useScroll, useTransform } from "motion/react";
import * as motion from "motion/react-m";
import { ScrollRevealText } from "@/components/bits/scroll-reveal-text";
import { ResponsiveImage } from "@/components/site/responsive-image";
import { useI18n } from "@/lib/i18n/use-i18n";

const PARAGRAPH_CLASSES = [
  "font-semibold text-[var(--color-fg)]",
  "",
  "",
  "pt-2 font-semibold text-[var(--color-primary)]",
];

export function CompanyIntro() {
  const { t } = useI18n();
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const cloverY = useTransform(scrollYProgress, [0, 1], [60, -120]);
  const cloverRotate = useTransform(scrollYProgress, [0, 1], [-20, 40]);

  return (
    <section
      ref={sectionRef}
      id="about"
      className="relative overflow-clip bg-[var(--color-bg)] py-28 md:py-40 lg:py-48"
    >
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -right-24 -bottom-24 select-none md:-right-28 md:-bottom-36"
        style={{ y: cloverY, rotate: cloverRotate }}
      >
        <ResponsiveImage
          src="/logo-background.webp"
          alt=""
          width={720}
          height={720}
          sizes="(max-width: 767px) 360px, 640px"
          unoptimized
          className="h-[360px] w-[360px] opacity-[0.1] md:h-[640px] md:w-[640px]"
        />
      </motion.div>
      <div className="wrap relative">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(220px,1fr)_minmax(560px,2.6fr)] lg:gap-20">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <p className="eyebrow text-[var(--color-primary)]">About Us</p>
            <h2 className="display-2 mt-3 text-[var(--color-primary)]">FIRST FLUKE</h2>
          </div>

          <div className="min-w-0 space-y-8 break-keep text-[19px] leading-[1.75] text-[var(--color-fg)] md:space-y-10 md:text-[22px] md:leading-[1.7] lg:text-[26px] lg:leading-[1.65] [&:lang(ja)]:break-normal">
            {t.about.paragraphs.map((text, i) => (
              <ScrollRevealText
                key={`${i}-${text}`}
                text={text}
                className={PARAGRAPH_CLASSES[i]}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
