"use client";

import { LazyMotion, MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { SmoothScrollLoader } from "@/components/site/smooth-scroll-loader";

const loadFeatures = () => new Promise<typeof import("@/lib/motion-features").default>((resolve, reject) => {
  // Hydration effects can run before the browser paints the server HTML.
  // Give that HTML a frame before initializing animation features.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    import("@/lib/motion-features").then((module) => resolve(module.default), reject);
  }));
});

/**
 * Motion runs in full for every visitor (owner decision, DESIGN.md section 7):
 * no reduced-motion variant.
 */
export function SiteMotion({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="never">
      <LazyMotion features={loadFeatures} strict>
        {children}
        <SmoothScrollLoader />
      </LazyMotion>
    </MotionConfig>
  );
}
