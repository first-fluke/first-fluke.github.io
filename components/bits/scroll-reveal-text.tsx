"use client";

import { lazy, Suspense } from "react";

const ScrollRevealAnimated = lazy(() => import("@/components/bits/scroll-reveal-animated")
  .then((module) => ({ default: module.ScrollRevealAnimated })));

interface ScrollRevealTextProps {
  text: string;
  className?: string;
}

/** Words light up as the paragraph scrolls in, on every device. */
export function ScrollRevealText({ text, className }: ScrollRevealTextProps) {
  const paragraph = <p className={className}>{text}</p>;
  return (
    <Suspense fallback={paragraph}>
      <ScrollRevealAnimated text={text} className={className} />
    </Suspense>
  );
}
