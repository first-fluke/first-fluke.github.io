"use client";

import { useCallback, useRef, useState } from "react";
import { useMotionValueEvent, useScroll } from "motion/react";
import { WebGLStageCanvas } from "@/components/site/webgl-stage-canvas";
import { SECURITY_PILLAR_IDS } from "@/lib/architecture.constants";
import { cn } from "@/lib/cn";
import { useI18n } from "@/lib/i18n/use-i18n";
import { SECURITY_STOP_PROGRESS, securityStopAt } from "@/lib/security-journey.constants";
import type { SecurityWalkthroughScene } from "@/lib/security-walkthrough.scene";
import { scrollToTarget } from "@/lib/smooth-scroll";

/**
 * Security as a walk into an apartment estate. The stage pins while the page
 * scrolls and the camera travels the route: the sealed approach (HTTPS), the
 * main gate (WAF), the perimeter wall (firewall), the lobby doors (access
 * control), the lift to one's own front door (authorization), the vault inside
 * the home (end-to-end encryption) and the management office (monitoring). The
 * list names all seven stops, shows where the camera is, and jumps to any of
 * them.
 */
export function SecurityWalkthrough() {
  const { t } = useI18n();
  const copy = t.architecture.security;
  const trackRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SecurityWalkthroughScene | null>(null);
  const [stop, setStop] = useState(0);
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ["start start", "end end"] });

  useMotionValueEvent(scrollYProgress, "change", (value) => {
    sceneRef.current?.setProgress(value);
    const next = securityStopAt(value);
    setStop((current) => (current === next ? current : next));
  });

  const holdScene = useCallback(
    (scene: SecurityWalkthroughScene | null) => {
      sceneRef.current = scene;
      scene?.setProgress(scrollYProgress.get());
    },
    [scrollYProgress],
  );

  const jumpTo = (index: number) => {
    const track = trackRef.current;
    if (!track) return;
    const top = track.getBoundingClientRect().top + window.scrollY;
    const travel = track.offsetHeight - window.innerHeight;
    scrollToTarget(Math.round(top + travel * SECURITY_STOP_PROGRESS[index]) + 2);
  };

  return (
    <div className="border-t border-[var(--color-deep-line)]">
      <div className="wrap pt-20 md:pt-24">
        <h3 className="max-w-4xl text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.16] font-extrabold tracking-[-0.03em] text-[var(--color-on-dark)]">
          {copy.heading}
        </h3>
        <p className="mt-5 max-w-2xl text-[16px] leading-[1.85] text-[var(--color-on-dark-muted)] md:text-[17px]">
          {copy.lead}
        </p>
      </div>

      <div ref={trackRef} className="relative h-[660svh]">
        <div className="sticky top-0 h-[100svh] overflow-clip">
          <div
            role="img"
            aria-label={copy.stageAria}
            className="security-stage absolute inset-x-0 top-0 h-[66svh] lg:inset-y-0 lg:left-[34%] lg:h-auto"
          >
            <WebGLStageCanvas scene="walkthrough" onReady={holdScene} />
          </div>

          <div className="wrap relative flex h-full flex-col pt-[63svh] lg:justify-center lg:pt-[72px]">
            <ol aria-label={copy.listAria} className="security-stops relative grid grid-cols-7 gap-1 lg:block lg:max-w-[23.5rem]">
              {SECURITY_PILLAR_IDS.map((pillarId, index) => {
                const pillar = copy.pillars[pillarId];
                const active = stop === index;
                return (
                  <li
                    key={pillarId}
                    data-active={active}
                    className="lg:border-b lg:border-[var(--color-deep-line)] lg:first:border-t"
                  >
                    <button
                      type="button"
                      aria-current={active ? "step" : undefined}
                      onClick={() => jumpTo(index)}
                      className="group flex min-h-11 w-full cursor-pointer items-center lg:items-baseline lg:gap-3 lg:py-3.5 lg:text-left"
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "h-[3px] w-full rounded-full transition-colors duration-300 lg:hidden",
                          active ? "bg-[var(--color-glow)]" : index < stop ? "bg-[var(--color-on-dark-muted)]" : "bg-[var(--color-deep-line)]",
                        )}
                      />
                      <span
                        className={cn(
                          "sr-only text-[19px] leading-snug font-extrabold tracking-[-0.01em] transition-colors duration-300 lg:not-sr-only",
                          active ? "lg:text-[var(--color-glow)]" : "lg:text-[var(--color-on-dark)] lg:group-hover:text-[var(--color-glow)]",
                        )}
                      >
                        {pillar.title}
                      </span>
                      <span
                        className={cn(
                          "sr-only text-[15px] leading-snug transition-colors duration-300 lg:not-sr-only",
                          active ? "lg:text-[var(--color-on-dark)]" : "lg:text-[var(--color-on-dark-muted)]",
                        )}
                      >
                        {pillar.place}
                      </span>
                    </button>
                    <div className="security-stop-detail">
                      <div className="min-h-0 overflow-hidden">
                        <p aria-hidden className="text-[13.5px] font-semibold text-[var(--color-on-dark-muted)] lg:hidden">
                          {pillar.place}
                        </p>
                        <p aria-hidden className="mt-1 text-[26px] leading-tight font-extrabold tracking-[-0.02em] text-[var(--color-glow)] lg:hidden">
                          {pillar.title}
                        </p>
                        {/* Two lines are held for every sentence, so the list keeps its height from stop to stop. */}
                        <p className="mt-2.5 text-[16px] leading-[1.75] text-[var(--color-on-dark)] lg:mt-0 lg:box-content lg:min-h-[3.5em] lg:pb-4 lg:text-[15.5px] lg:text-[var(--color-on-dark-muted)]">
                          {pillar.detail}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
