"use client";

import { useEffect } from "react";
import { setSmoothScroll } from "@/lib/smooth-scroll";

/**
 * Starts Lenis smooth scrolling after the server HTML has painted. Wheel input
 * is smoothed; touch keeps the native feel. Every visitor gets it.
 */
export function SmoothScrollLoader() {
  useEffect(() => {
    let cancelled = false;
    let destroy: (() => void) | undefined;
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => {
      import("lenis").then(({ default: Lenis }) => {
        if (cancelled) return;
        const lenis = new Lenis({
          autoRaf: true,
          lerp: 0.1,
          anchors: true,
          respectReducedMotion: false,
          // While an overlay locks scrolling (the contact form's select),
          // leave the page where it is; the overlay scrolls natively.
          virtualScroll: () => !document.body.hasAttribute("data-scroll-locked"),
        });
        setSmoothScroll(lenis);
        destroy = () => {
          setSmoothScroll(null);
          lenis.destroy();
        };
      });
    }));
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      destroy?.();
    };
  }, []);

  return null;
}
