"use client";

import { useEffect, useState } from "react";
import { AnimatePresence } from "motion/react";
import * as motion from "motion/react-m";
import { useI18n } from "@/lib/i18n/use-i18n";
import { scrollToTarget } from "@/lib/smooth-scroll";
import { useYieldToFormActions } from "@/lib/use-yield-to-form-actions";

export function BackToTop() {
  const [visible, setVisible] = useState(false);
  const { t } = useI18n();
  // Step aside while a form action row would sit under the button.
  const { ref, blocked } = useYieldToFormActions<HTMLButtonElement>(
    "bottom",
    visible,
  );

  useEffect(() => {
    const handler = () => setVisible(window.scrollY > 600);
    handler();
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  return (
    <AnimatePresence>
      {visible && !blocked && (
        <motion.button
          ref={ref}
          type="button"
          onClick={() => scrollToTarget(0)}
          aria-label={t.nav.backToTopAria}
          className="fixed right-5 bottom-5 z-40 flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-[var(--color-abyss)] text-[var(--color-glow)] shadow-[0_10px_30px_-6px_rgb(4_20_15/0.55)] ring-1 ring-white/10 transition-[background-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[var(--color-deep)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-glow)] md:right-8 md:bottom-8"
          initial={{ opacity: 0, scale: 0.8, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: 10 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width={18}
            height={18}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M12 19V5" />
            <path d="m5 12 7-7 7 7" />
          </svg>
        </motion.button>
      )}
    </AnimatePresence>
  );
}
