import type Lenis from "lenis";

/**
 * The page's one Lenis instance. A module singleton instead of React context:
 * only the header menu and the back-to-top button need it.
 */
let instance: Lenis | null = null;

export function setSmoothScroll(lenis: Lenis | null) {
  instance = lenis;
}

/** Freeze page scrolling while a full-screen overlay is open. */
export function pauseSmoothScroll() {
  instance?.stop();
}

export function resumeSmoothScroll() {
  instance?.start();
}

/** Scroll to a position or element, smoothly when Lenis is running. */
export function scrollToTarget(target: number | HTMLElement) {
  if (instance) {
    instance.scrollTo(target);
    return;
  }
  const top = typeof target === "number"
    ? target
    : target.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top, behavior: "smooth" });
}
