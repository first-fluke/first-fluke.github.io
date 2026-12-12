"use client";

import { lazy, Suspense, useEffect, useRef, useState } from "react";

const LightRays = lazy(() => import("@/components/bits/light-rays")
  .then((module) => ({ default: module.LightRays })));

/** Two columns (mascot beside the form) from this width; one column below it. */
const WIDE = "(min-width: 1024px)";

/**
 * Moonlit rays behind the dark contact section (React Bits Light Rays). Where
 * the mascot and the form stand side by side, the rays rise from the bottom
 * between and beneath them like a stage light, and the heading keeps the dark
 * ground. In one column the form fills the lower half, so the rays come in from
 * the left instead, behind the mascot and along the form's edge.
 *
 * The section is finished without them: a still glow in the same colours sits
 * behind the content from the server HTML on. The WebGL code is its own chunk,
 * fetched only when the section comes within 800px of the viewport, and the
 * rays then fade in over the still glow.
 */
export function ContactLightRays() {
  const host = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [wide, setWide] = useState(true);

  useEffect(() => {
    const media = window.matchMedia(WIDE);
    const onMedia = () => setWide(media.matches);
    onMedia();
    media.addEventListener("change", onMedia);
    const element = host.current;
    if (!element || !("IntersectionObserver" in window)) return () => media.removeEventListener("change", onMedia);
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setNear(true);
        observer.disconnect();
      }
    }, { rootMargin: "800px 0px" });
    observer.observe(element);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", onMedia);
    };
  }, []);

  return (
    <div ref={host} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_65%_80%_at_0%_55%,rgb(184_233_134/0.14),rgb(47_154_114/0.05)_45%,transparent_75%)] lg:bg-[radial-gradient(ellipse_75%_60%_at_50%_100%,rgb(184_233_134/0.14),rgb(47_154_114/0.05)_45%,transparent_75%)]" />
      {near && (
        <Suspense fallback={null}>
          <LightRays
            raysOrigin={wide ? "bottom-center" : "left"}
            raysColor="#b8e986"
            raysSpeed={0.8}
            lightSpread={wide ? 0.75 : 0.55}
            rayLength={wide ? 2 : 1.6}
            fadeDistance={1}
            glow={0.5}
            haze={0.3}
            atmosphere={0.45}
            intensity={wide ? 1 : 0.9}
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
