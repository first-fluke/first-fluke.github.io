"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, useMotionValueEvent, useScroll } from "motion/react";
import * as motion from "motion/react-m";
import { LanguageSwitcher } from "@/components/site/language-switcher";
import { cn } from "@/lib/cn";
import { useI18n } from "@/lib/i18n/use-i18n";
import { useYieldToFormActions } from "@/lib/use-yield-to-form-actions";

const NAV_ITEMS = [
  { href: "#about", label: "About" },
  { href: "#oma", label: "Engineering" },
  { href: "#solutions", label: "Solution" },
  { href: "#team", label: "Team" },
  { href: "#contact", label: "Contact" },
];

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

/** Edge fades shown when the item row overflows the pill (narrow phones). */
const FADE_MASKS = {
  none: undefined,
  start: "linear-gradient(to right, transparent, #000 32px)",
  end: "linear-gradient(to left, transparent, #000 32px)",
  both: "linear-gradient(to right, transparent, #000 32px, #000 calc(100% - 32px), transparent)",
} as const;

type Fade = keyof typeof FADE_MASKS;

export function FloatingNav() {
  const { t } = useI18n();
  const { scrollY } = useScroll();
  const [visible, setVisible] = useState(false);
  const [activeHref, setActiveHref] = useState<string | null>(null);
  const [fade, setFade] = useState<Fade>("none");
  const rowRef = useRef<HTMLDivElement>(null);
  // Hide while a form action row passes under the nav, so it never covers it.
  const { ref: navRef, blocked } = useYieldToFormActions<HTMLElement>(
    "top",
    visible,
  );
  const shown = visible && !blocked;

  useMotionValueEvent(scrollY, "change", (current) => {
    setVisible(current >= 80);
  });

  // Track the section crossing the middle of the viewport.
  useEffect(() => {
    const sections = NAV_ITEMS.map((item) =>
      document.querySelector<HTMLElement>(item.href),
    ).filter((node): node is HTMLElement => node !== null);
    if (sections.length === 0 || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveHref(`#${entry.target.id}`);
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const updateFade = useCallback(() => {
    const row = rowRef.current;
    if (!row) return;
    const overflow = row.scrollWidth - row.clientWidth;
    if (overflow <= 1) {
      setFade("none");
      return;
    }
    const atStart = row.scrollLeft <= 1;
    const atEnd = row.scrollLeft >= overflow - 1;
    setFade(atStart ? "end" : atEnd ? "start" : "both");
  }, []);

  // Center the active item in the row so its neighbours peek in on both sides.
  useEffect(() => {
    const row = rowRef.current;
    if (!shown || !row) return;
    const link = activeHref
      ? row.querySelector<HTMLElement>(`a[href="${activeHref}"]`)
      : null;
    if (link && row.scrollWidth > row.clientWidth) {
      const start = link.offsetLeft - row.offsetLeft;
      row.scrollTo({
        left: start - (row.clientWidth - link.offsetWidth) / 2,
        behavior: "smooth",
      });
    }
    updateFade();
  }, [shown, activeHref, updateFade]);

  useEffect(() => {
    if (!shown) return;
    window.addEventListener("resize", updateFade);
    return () => window.removeEventListener("resize", updateFade);
  }, [shown, updateFade]);

  return (
    <AnimatePresence>
      {shown && (
        <motion.nav
          ref={navRef}
          aria-label={t.nav.sectionsAria}
          initial={{ y: -80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -80, opacity: 0 }}
          transition={{ duration: 0.32, ease: EASE_OUT_EXPO }}
          className="fixed inset-x-0 top-4 z-40 mx-auto flex w-fit max-w-[calc(100vw-1.5rem)] items-center gap-1 rounded-full border border-[var(--color-border)] bg-white/85 px-3 py-1 shadow-[0_8px_30px_rgba(15,76,58,0.08)] backdrop-blur-md md:gap-2 md:px-5 md:py-2.5"
        >
          <a
            href="#top"
            aria-label={t.nav.backToTopAria}
            className="mr-1 inline-flex shrink-0 items-center gap-1.5 rounded-full px-1.5 py-1.5 text-[var(--color-primary)] md:mr-2 md:py-0.5"
          >
            <Image
              src="/logo-small.webp"
              alt=""
              width={24}
              height={24}
              unoptimized
              className="h-6 w-6"
            />
            <span className="hidden text-[13px] font-bold tracking-tight sm:inline">
              FIRST FLUKE
            </span>
          </a>
          <span
            aria-hidden
            className="hidden h-4 w-px shrink-0 bg-[var(--color-border)] sm:inline-block"
          />
          <div
            ref={rowRef}
            onScroll={updateFade}
            className="-my-1 flex min-w-0 snap-x snap-proximity items-center gap-1 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:gap-2"
            style={{
              maskImage: FADE_MASKS[fade],
              WebkitMaskImage: FADE_MASKS[fade],
            }}
          >
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                aria-current={activeHref === item.href ? "location" : undefined}
                onFocus={(event) =>
                  event.currentTarget.scrollIntoView({
                    block: "nearest",
                    inline: "nearest",
                  })
                }
                className={cn(
                  "shrink-0 snap-start rounded-full px-2.5 py-2.5 text-[13px] font-medium max-md:leading-4 md:py-1 md:text-sm transition-colors hover:text-[var(--color-primary)] md:px-3",
                  activeHref === item.href
                    ? "text-[var(--color-primary)]"
                    : "text-[var(--color-fg-muted)]",
                )}
              >
                {item.label}
              </a>
            ))}
          </div>
          <span
            aria-hidden
            className="hidden h-4 w-px shrink-0 bg-[var(--color-border)] sm:inline-block"
          />
          <LanguageSwitcher
            size="sm"
            className="hidden shrink-0 ring-0 sm:inline-flex"
          />
        </motion.nav>
      )}
    </AnimatePresence>
  );
}
