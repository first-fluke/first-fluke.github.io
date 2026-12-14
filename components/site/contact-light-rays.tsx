"use client";

import { lazy, Suspense, useEffect, useRef, useState } from "react";

const LightRays = lazy(() => import("@/components/bits/light-rays")
  .then((module) => ({ default: module.LightRays })));

/**
 * Moonlit rays behind the dark contact section (React Bits Light Rays). Across
 * both desktop and mobile viewports, the rays rise upward from the bottom
 * center like a stage light, illuminating the form and mascot while the heading
 * keeps the dark ground.
 *
 * The section is finished without them: a still glow in the same colours sits
 * behind the content from the server HTML on. The WebGL code is its own chunk,
 * fetched only when the section comes within 800px of the viewport, and the
 * rays then fade in over the still glow.
 */
export function ContactLightRays() {
  const host = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const element = host.current;
    if (!element || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setNear(true);
        observer.disconnect();
      }
    }, { rootMargin: "800px 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={host} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_75%_60%_at_50%_100%,rgb(184_233_134/0.14),rgb(47_154_114/0.05)_45%,transparent_75%)]" />
      {near && (
        <Suspense fallback={null}>
          <LightRays
            raysOrigin="bottom-center"
            raysColor="#b8e986"
            raysSpeed={0.8}
            lightSpread={0.75}
            rayLength={2}
            fadeDistance={1}
            glow={0.5}
            haze={0.3}
            atmosphere={0.45}
            intensity={1}
            opacity={0.85}
            followMouse
            mouseInfluence={0.08}
            cursorShadow={false}
            clickPulse={false}
          />
        </Suspense>
      )}
    </div>
  );
}
