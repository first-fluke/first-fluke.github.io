"use client";

import { useEffect, useRef, useState } from "react";

/** Mark a form's action row (or a contact CTA) so floating UI never covers it. */
export const FORM_ACTIONS_ATTR = "data-form-actions";

/** Extra clearance around the floating element, in CSS px. */
const CLEARANCE = 32;
/** Area assumed before the floating element has been measured once. */
const FALLBACK_BAND = 96;

/** The fixed element's box as distances from the viewport edges. */
interface Insets {
  top: number;
  left: number;
  bottom: number;
  width: number;
  height: number;
}

/**
 * Returns `true` while any `[data-form-actions]` element overlaps the area a
 * fixed element occupies, so the caller can hide it instead of covering the
 * action. Attach the returned ref to the fixed element; while it is hidden,
 * its last measured box (or a band along `edge`) stands in for it.
 */
export function useYieldToFormActions<T extends HTMLElement>(
  edge: "top" | "bottom",
  active: boolean,
) {
  const ref = useRef<T>(null);
  const lastInsets = useRef<Insets | null>(null);
  const blockedRef = useRef(false);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    if (!active) return;
    let frame = 0;
    const check = () => {
      frame = 0;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // Measure the layout box (offsets ignore enter/exit transforms) only
      // while the element is shown, so a hide animation cannot shrink it.
      const node = ref.current;
      if (node && !blockedRef.current && node.offsetWidth > 0) {
        lastInsets.current = {
          top: node.offsetTop,
          left: node.offsetLeft,
          bottom: vh - node.offsetTop - node.offsetHeight,
          width: node.offsetWidth,
          height: node.offsetHeight,
        };
      }
      // Re-anchor to the pinned edge, so a viewport that resized while the
      // element was hidden (mobile toolbars) still maps to the right place.
      const insets = lastInsets.current;
      const top = insets
        ? edge === "top"
          ? insets.top
          : vh - insets.bottom - insets.height
        : edge === "top"
          ? 0
          : vh - FALLBACK_BAND;
      const height = insets ? insets.height : FALLBACK_BAND;
      const left = insets ? insets.left : 0;
      const right = insets ? insets.left + insets.width : vw;
      const bottom = top + height;

      let overlaps = false;
      const actions = document.querySelectorAll<HTMLElement>(
        `[${FORM_ACTIONS_ATTR}]`,
      );
      for (const action of actions) {
        const box = action.getBoundingClientRect();
        if (box.width === 0 && box.height === 0) continue;
        if (
          box.left < right + CLEARANCE &&
          box.right > left - CLEARANCE &&
          box.top < bottom + CLEARANCE &&
          box.bottom > top - CLEARANCE
        ) {
          overlaps = true;
          break;
        }
      }
      blockedRef.current = overlaps;
      setBlocked(overlaps);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(check);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [active, edge]);

  return { ref, blocked: active && blocked };
}
