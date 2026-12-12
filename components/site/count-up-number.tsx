"use client";

import { useEffect, useRef } from "react";
import { animate } from "motion/react";

const FORMAT = new Intl.NumberFormat("en-US");

interface CountUpNumberProps {
  value: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}

/**
 * A figure that rolls up from zero once it comes into view. The server HTML
 * carries the final value; screen readers always get it whole.
 */
export function CountUpNumber({ value, prefix = "", suffix = "", className }: CountUpNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const text = `${prefix}${FORMAT.format(value)}${suffix}`;

  useEffect(() => {
    const node = ref.current;
    if (!node || !("IntersectionObserver" in window)) return;
    const write = (current: number) => {
      node.textContent = `${prefix}${FORMAT.format(Math.round(current))}${suffix}`;
    };
    const rect = node.getBoundingClientRect();
    // Already passed (e.g. reloaded mid-page): keep the final value.
    if (rect.bottom < 0) return;
    write(0);
    let controls: ReturnType<typeof animate> | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      controls = animate(0, value, {
        duration: 1.8,
        ease: [0.22, 1, 0.36, 1],
        onUpdate: write,
      });
    }, { threshold: 0.6 });
    observer.observe(node);
    return () => {
      observer.disconnect();
      controls?.stop();
      write(value);
    };
  }, [value, prefix, suffix]);

  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span ref={ref} aria-hidden className="tabular">
        {text}
      </span>
    </span>
  );
}
