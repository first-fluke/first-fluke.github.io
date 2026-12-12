/** How long the page has to hold still before a figure starts counting. */
const SETTLE_MS = 140;
/** Scroll speed, in px per ms, that reads as still (the last creep of a smooth scroll). */
const STILL_SPEED = 0.1;

/**
 * Calls `start` once, the first time `node` is at least `visible` (0 to 1) in
 * view and either the page holds still or the node has risen into the top half
 * of the screen, where the reader is looking. A count that starts as soon as a
 * figure peeks in while the page still glides (a trackpad flick, phone
 * momentum, smooth scroll) is spent before anyone reads it. Returns a cleanup
 * that stops watching.
 */
export function whenSettledInView(node: Element, visible: number, start: () => void): () => void {
  let inView = false;
  let timer = 0;
  let lastY = window.scrollY;
  let lastTime = performance.now();

  function stop() {
    observer.disconnect();
    reading.disconnect();
    window.clearTimeout(timer);
    window.removeEventListener("scroll", onScroll);
  }

  function go() {
    stop();
    start();
  }

  function settle() {
    window.clearTimeout(timer);
    if (inView) timer = window.setTimeout(go, SETTLE_MS);
  }

  function onScroll() {
    const now = performance.now();
    const speed = Math.abs(window.scrollY - lastY) / Math.max(1, now - lastTime);
    lastY = window.scrollY;
    lastTime = now;
    if (inView && speed < STILL_SPEED) go();
    else settle();
  }

  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= visible;
    settle();
  }, { threshold: visible });
  const reading = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) go();
  }, { rootMargin: "0px 0px -50% 0px" });
  observer.observe(node);
  reading.observe(node);
  window.addEventListener("scroll", onScroll, { passive: true });
  return stop;
}
