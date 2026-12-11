"use client";

import { useCallback, useRef, useState, type KeyboardEvent } from "react";
import * as motion from "motion/react-m";
import { Parallax } from "@/components/bits/parallax";
import { SolutionCard } from "@/components/site/solution-card";
import { SectionHeadingUnderline } from "@/components/site/section-heading-underline";
import { cn } from "@/lib/cn";
import { SOLUTIONS } from "@/lib/solutions";
import { useMediaQuery } from "@/lib/use-media-query";
import { useI18n } from "@/lib/i18n/use-i18n";

const BRAKE_SPRING = {
  type: "spring" as const,
  stiffness: 360,
  damping: 22,
  mass: 1.1,
};

export function SolutionsGrid() {
  const { t } = useI18n();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const slides = useCallback(
    () =>
      Array.from(trackRef.current?.children ?? []) as HTMLElement[],
    [],
  );

  // Below `md` the track is a horizontal scroll-snap carousel; from `md` it is
  // the original grid, which does not scroll, so these handlers stay inert.
  const handleScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const items = slides();
    const atEnd = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
    if (atEnd) {
      setActiveIndex(items.length - 1);
      return;
    }
    const left = track.getBoundingClientRect().left;
    let nearest = 0;
    let best = Number.POSITIVE_INFINITY;
    items.forEach((item, index) => {
      const distance = Math.abs(item.getBoundingClientRect().left - left);
      if (distance < best) {
        best = distance;
        nearest = index;
      }
    });
    setActiveIndex(nearest);
  };

  const goTo = (index: number, focus = false) => {
    const track = trackRef.current;
    const items = slides();
    const target = items[Math.max(0, Math.min(index, items.length - 1))];
    if (!track || !target) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    track.scrollTo({
      left: target.offsetLeft - track.offsetLeft - parseFloat(getComputedStyle(track).scrollPaddingLeft || "0"),
      behavior: reduceMotion ? "auto" : "smooth",
    });
    if (focus) target.querySelector<HTMLElement>("a")?.focus({ preventScroll: true });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const track = trackRef.current;
    if (!track || track.scrollWidth <= track.clientWidth) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(activeIndex + 1, true);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(activeIndex - 1, true);
    }
  };

  const container = {
    hidden: {},
    show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
  };

  const heading = {
    hidden: { opacity: 0, y: 14 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
    },
  };

  const card = {
    hidden: isDesktop ? { opacity: 0, x: -160 } : { opacity: 0, x: -64 },
    show: { opacity: 1, x: 0, transition: BRAKE_SPRING },
  };

  return (
    <section id="solutions" className="py-20 md:py-28">
      <div className="mx-auto w-full max-w-6xl px-6 md:px-12">
        <motion.div
          variants={container}
          initial={false}
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
        >
          <motion.div variants={heading} className="mb-12 max-w-2xl md:mb-16">
            <p className="text-[13px] font-semibold uppercase tracking-[0.18em] text-[var(--color-primary)] md:text-sm">
              Solution
            </p>
            <h2
              id="solutions-heading"
              className="mt-3 text-3xl font-bold tracking-tight text-[var(--color-primary)] md:text-4xl"
            >
              {t.solutions.heading}
            </h2>
            <SectionHeadingUnderline />
            <p className="mt-4 text-[15px] leading-relaxed text-[var(--color-fg-muted)] md:text-base">
              {t.solutions.subtitle}
            </p>
          </motion.div>

          <div
            ref={trackRef}
            data-carousel-track
            role="region"
            aria-roledescription="carousel"
            aria-labelledby="solutions-heading"
            onScroll={handleScroll}
            onKeyDown={handleKeyDown}
            className="-mx-6 -my-4 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:m-0 md:grid md:snap-none md:grid-cols-2 md:gap-5 md:overflow-visible md:p-0 lg:gap-6 xl:grid-cols-3"
          >
            {SOLUTIONS.map((solution, index) => (
              <motion.div
                key={solution.id}
                variants={card}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} / ${SOLUTIONS.length}`}
                className="w-[86%] shrink-0 snap-start md:w-auto"
              >
                <Parallax
                  offset={index % 2 === 0 ? -18 : 18}
                  className="h-full"
                >
                  <SolutionCard solution={solution} />
                </Parallax>
              </motion.div>
            ))}
          </div>

          <div className="mt-5 flex justify-center gap-1 md:hidden">
            {SOLUTIONS.map((solution, index) => (
              <button
                key={solution.id}
                type="button"
                onClick={() => goTo(index)}
                aria-label={t.solutions.carouselDotAria.replace(
                  "{index}",
                  String(index + 1),
                )}
                aria-current={index === activeIndex ? "true" : undefined}
                className="grid h-6 min-w-6 place-items-center rounded-full"
              >
                <span
                  aria-hidden
                  className={cn(
                    "block h-2 rounded-full transition-[width,background-color] duration-200",
                    index === activeIndex
                      ? "w-6 bg-[var(--color-primary)]"
                      : "w-2 bg-[var(--color-primary)]/25",
                  )}
                />
              </button>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
