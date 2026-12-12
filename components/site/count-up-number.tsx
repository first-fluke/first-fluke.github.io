"use client";

import { useEffect, useRef } from "react";
import { animate } from "motion/react";
import { whenSettledInView } from "@/lib/when-settled-in-view";

const FORMAT = new Intl.NumberFormat("en-US");

interface CountUpNumberProps {
  value: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}

/**
 * A figure that rolls up from zero once it is in view and the page holds
 * still. The server HTML carries the final value; screen readers always get
 * it whole. The final value, unseen, keeps the figure's width while it counts,
 * so nothing beside it moves.
 */
export function CountUpNumber({ value, prefix = "", suffix = "", className }: CountUpNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const text = `${prefix}${FORMAT.format(value)}${suffix}`;

  useEffect(() => {
    const box = ref.current;
    const counter = box?.lastElementChild;
    if (!box || !counter || !("IntersectionObserver" in window)) return;
    const write = (current: number) => {
      counter.textContent = `${prefix}${FORMAT.format(Math.round(current))}${suffix}`;
    };
    // Already passed (e.g. reloaded mid-page): keep the final value.
    if (box.getBoundingClientRect().bottom < 0) return;
    write(0);
    let controls: ReturnType<typeof animate> | undefined;
    const stopWatching = whenSettledInView(box, 0.6, () => {
      controls = animate(0, value, {
        duration: 1.8,
        // Ease-out cubic, the search charts' curve: still counting visibly
        // a second in, where a steeper curve is nearly done before anyone looks.
        ease: [0.33, 1, 0.68, 1],
        onUpdate: write,
      });
    });
    return () => {
      stopWatching();
      controls?.stop();
      write(value);
    };
  }, [value, prefix, suffix]);

  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden className="tabular relative inline-block whitespace-nowrap">
        <span className="invisible">{text}</span>
        <span className="absolute inset-y-0 left-0">{text}</span>
      </span>
    </span>
  );
}
