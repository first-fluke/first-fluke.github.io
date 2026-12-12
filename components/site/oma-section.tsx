"use client";

import Image from "next/image";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useMotionValueEvent, useScroll } from "motion/react";
import { LinkButton } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { OMA_DOCS_URL, OMA_REPO_URL } from "@/lib/oma-content";
import { useI18n } from "@/lib/i18n/use-i18n";

/** Share of the pinned track the four agents take; the rest holds the result. */
const WORK_SPAN = 0.84;
const STEP_COUNT = 4;

/** Small illustrative work each agent hands to the next (not product data). */
function AgentArtifact({ step }: { step: number }) {
  if (step === 0) {
    return (
      <ul className="space-y-2 font-mono text-[12.5px]">
        {["/booking", "/booking/confirm", "/admin/calendar"].map((path) => (
          <li key={path} className="flex items-center gap-2.5">
            <span aria-hidden className="grid h-4 w-4 place-items-center rounded bg-[var(--color-glow)] text-[10px] font-bold text-[var(--color-abyss)]">✓</span>
            <span>{path}</span>
            <span aria-hidden className="h-1.5 flex-1 rounded-full bg-white/10" />
          </li>
        ))}
      </ul>
    );
  }
  if (step === 1) {
    return (
      <div aria-hidden className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: 21 }, (_, i) => (
          <span
            key={i}
            className={cn(
              "aspect-square rounded-md",
              i === 9 ? "bg-[var(--color-glow)]" : i % 7 > 4 ? "bg-white/5" : "bg-white/12",
            )}
          />
        ))}
        <span className="col-span-7 mt-1.5 h-7 rounded-full bg-[var(--color-glow)]/80" />
      </div>
    );
  }
  if (step === 2) {
    return (
      <ul className="space-y-1.5 font-mono text-[12.5px]">
        <li><span className="text-[var(--color-glow)]">POST</span> /api/bookings</li>
        <li><span className="text-[var(--color-glow)]">GET</span>&nbsp; /api/slots?date=</li>
        <li className="text-[var(--color-on-dark-muted)]">→ 201 Created</li>
      </ul>
    );
  }
  return (
    <ul className="space-y-1.5 font-mono text-[12.5px]">
      {["booking.spec", "slots.spec", "a11y.spec"].map((name) => (
        <li key={name} className="flex items-center justify-between gap-4">
          <span>{name}</span>
          <span className="font-semibold text-[var(--color-glow)]">passed</span>
        </li>
      ))}
    </ul>
  );
}

export function OmaSection() {
  const { t } = useI18n();
  const trackRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState(0);
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });
  const listRef = useRef<HTMLOListElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const packetRef = useRef<HTMLSpanElement>(null);
  const nodeRefs = useRef<(HTMLSpanElement | null)[]>([]);

  // Place the rail, its lit part and the travelling request on the measured
  // node centres: each agent holds the request, then hands it to the next.
  const place = useCallback((value: number) => {
    const list = listRef.current;
    const rail = railRef.current;
    const fill = fillRef.current;
    const packet = packetRef.current;
    const nodes = nodeRefs.current;
    if (!list || !rail || !fill || !packet || nodes.some((node) => !node)) return;
    const centers = nodes.map((node) => node!.offsetTop + node!.offsetHeight / 2);
    const end = list.offsetHeight + 22;
    const work = Math.min(1, Math.max(0, value / WORK_SPAN)) * STEP_COUNT;
    const index = Math.min(STEP_COUNT - 1, Math.floor(work));
    const local = work - index;
    const travel = Math.min(1, Math.max(0, (local - 0.55) / 0.45));
    const eased = travel * travel * (3 - 2 * travel);
    const from = centers[index];
    const to = index + 1 < STEP_COUNT ? centers[index + 1] : end;
    const y = work >= STEP_COUNT ? end : from + (to - from) * eased;
    rail.style.top = `${centers[0]}px`;
    rail.style.height = `${end - centers[0]}px`;
    fill.style.height = `${Math.max(0, y - centers[0])}px`;
    packet.style.transform = `translate(-50%, ${y - centers[0]}px)`;
  }, []);

  useMotionValueEvent(scrollYProgress, "change", (value) => {
    const next = value >= WORK_SPAN
      ? STEP_COUNT
      : Math.min(STEP_COUNT - 1, Math.floor((value / WORK_SPAN) * STEP_COUNT));
    setStage((current) => (current === next ? current : next));
    place(value);
  });

  // Re-measure when an agent's card opens or closes.
  useLayoutEffect(() => {
    place(scrollYProgress.get());
  }, [stage, place, scrollYProgress]);

  const done = stage >= STEP_COUNT;
  const focus = Math.min(stage, STEP_COUNT - 1);
  const agent = t.oma.agents[focus];

  return (
    <section id="oma" className="relative bg-[var(--color-bg-soft)]">
      <div className="wrap pt-28 md:pt-40">
        <p className="eyebrow text-[var(--color-primary)]">Engineering</p>
        <div className="mt-3 grid gap-8 lg:grid-cols-[7fr_5fr] lg:items-end lg:gap-16">
          <h2 className="display-2 text-[var(--color-primary)]">
            {t.oma.heading}
            <br />
            <span className="font-mono tracking-[-0.04em]">oh-my-agent</span>
          </h2>
          <div>
            <p className="text-[16px] leading-[1.85] text-[var(--color-fg)] md:text-[17px]">
              {t.oma.descriptionLead}
              <strong className="font-semibold text-[var(--color-primary)]">{t.oma.descriptionStrong}</strong>
              {t.oma.descriptionTail}
            </p>
            <div className="mt-7 flex flex-wrap justify-end gap-3">
              <LinkButton href={OMA_REPO_URL} target="_blank" rel="noopener noreferrer">
                {t.oma.ctaRepo}
              </LinkButton>
              <LinkButton href={OMA_DOCS_URL} target="_blank" rel="noopener noreferrer" variant="secondary">
                {t.oma.ctaDocs}
              </LinkButton>
            </div>
          </div>
        </div>
      </div>

      {/* The pinned story: scrolling carries one request through the agents. */}
      <div ref={trackRef} className="relative h-[400svh]">
        <div className="sticky top-0 flex h-[100svh] items-center pt-[72px] pb-4 md:pt-[88px] md:pb-8">
          <div className="wrap grid items-center gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16">
            <div aria-hidden className="hidden lg:block">
              <p className="eyebrow text-[var(--color-fg-muted)]">
                {t.oma.stepLabel} {String(focus + 1).padStart(2, "0")} / {String(STEP_COUNT).padStart(2, "0")}
              </p>
              <p
                key={done ? "done" : focus}
                className="mt-4 text-[clamp(2.5rem,4.6vw,4.25rem)] leading-[1.08] font-extrabold tracking-[-0.03em] text-[var(--color-primary)] [animation:enter-up_0.6s_var(--ease-out-expo)_both]"
              >
                {done ? t.oma.doneLabel : agent.tag}
              </p>
              <p className="mt-4 max-w-sm text-lg leading-relaxed text-[var(--color-fg-muted)]">
                {done ? t.oma.storyRequest : agent.desc}
              </p>
              <p className="mt-10 max-w-sm text-[15px] leading-relaxed text-[var(--color-fg)]">{t.oma.storyLead}</p>
            </div>

            <div className="on-dark relative overflow-hidden rounded-[28px] bg-[var(--color-abyss)] p-5 text-[var(--color-on-dark)] shadow-[var(--shadow-panel)] md:p-9">
              <div className="flex items-center gap-3">
                <Image src="/oma-logo.webp" alt="" width={36} height={36} className="h-9 w-9" />
                <p className="font-mono text-[15px] font-bold">oh-my-agent</p>
                <p className="ml-auto text-[12px] text-[var(--color-on-dark-muted)] lg:hidden">
                  {String(focus + 1).padStart(2, "0")} / {String(STEP_COUNT).padStart(2, "0")}
                </p>
              </div>

              <div className="mt-5 rounded-2xl bg-[var(--color-deep)] px-4 py-3.5 md:mt-7 md:px-5 md:py-4">
                <p className="text-[11px] font-semibold tracking-[0.18em] text-[var(--color-on-dark-muted)] uppercase">
                  {t.oma.requestLabel}
                </p>
                <p className="mt-1 text-lg font-semibold md:text-xl">&ldquo;{t.oma.storyRequest}&rdquo;</p>
              </div>

              <div className="relative mt-5 md:mt-7">
                {/* Rail and travelling request */}
                <div ref={railRef} aria-hidden className="absolute top-5 left-[19px] h-[85%] w-0.5 rounded-full bg-[var(--color-deep-line)]">
                  <div ref={fillRef} className="absolute inset-x-0 top-0 h-0 rounded-full bg-[var(--color-glow)]" />
                  <span
                    ref={packetRef}
                    className="absolute top-0 left-1/2 z-[5] -mt-[7px] h-3.5 w-3.5 rounded-full bg-[var(--color-glow)] shadow-[0_0_0_6px_rgb(184_233_134/0.18),0_0_24px_rgb(184_233_134/0.7)]"
                  />
                </div>

                <ol ref={listRef} className="relative flex flex-col gap-2.5 md:gap-3">
                  {t.oma.agents.map((item, index) => {
                    const state = done || index < stage ? "done" : index === stage ? "active" : "waiting";
                    return (
                      <li key={item.tag} data-state={state} className="flex gap-4">
                        <span
                          ref={(node) => {
                            nodeRefs.current[index] = node;
                          }}
                          className={cn(
                            "relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full text-[13px] font-bold transition-colors duration-300",
                            state === "waiting"
                              ? "bg-[var(--color-deep)] text-[var(--color-on-dark-muted)] ring-1 ring-[var(--color-deep-line)]"
                              : "bg-[var(--color-glow)] text-[var(--color-abyss)]",
                          )}
                        >
                          {state === "done" ? "✓" : String(index + 1).padStart(2, "0")}
                        </span>
                        <div
                          className={cn(
                            "min-w-0 flex-1 rounded-2xl px-4 py-2.5 transition-colors duration-300",
                            state === "active" ? "bg-[var(--color-deep-raised)]" : "bg-transparent",
                          )}
                        >
                          <h3 className={cn("text-[16px] font-bold md:text-[17px]", state === "waiting" && "text-[var(--color-on-dark-muted)]")}>
                            {item.tag}
                          </h3>
                          <p className="text-[13.5px] leading-snug text-[var(--color-on-dark-muted)]">{item.desc}</p>
                          {state === "active" && (
                            <div className="mt-3 pb-1 [animation:enter-up_0.5s_var(--ease-out-expo)_both]">
                              <AgentArtifact step={index} />
                            </div>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>

              <p
                className={cn(
                  "mt-5 flex items-center gap-2 rounded-2xl px-4 py-3 text-[15px] font-semibold transition-colors duration-300 md:mt-6",
                  done ? "bg-[var(--color-glow)] text-[var(--color-abyss)]" : "bg-[var(--color-deep)] text-[var(--color-on-dark-muted)]",
                )}
              >
                <span aria-hidden>{done ? "✓" : "…"}</span>
                {t.oma.doneLabel}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="wrap pb-28 md:pb-40">
        {/* Closing statement: how the team works, not a list of features. */}
        <div className="max-w-4xl border-t-2 border-[var(--color-primary)] pt-10 md:pt-12">
          <p className="text-[clamp(1.6rem,3.4vw,2.75rem)] leading-[1.25] font-extrabold tracking-[-0.025em] text-[var(--color-primary)]">
            {t.oma.closing.lead}
          </p>
          <p className="mt-5 text-lg leading-relaxed font-semibold text-[var(--color-fg)] md:text-[22px]">
            {t.oma.closing.body}
          </p>
        </div>
      </div>
    </section>
  );
}
