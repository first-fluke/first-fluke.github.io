"use client";

import Image from "next/image";
import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useMotionValueEvent, useScroll } from "motion/react";
import { LinkButton } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { OMA_DOCS_URL, OMA_REPO_URL } from "@/lib/oma-content";
import { useI18n } from "@/lib/i18n/use-i18n";

/** Share of the pinned track the four agents take; the rest holds the result. */
const WORK_SPAN = 0.84;
const STEP_COUNT = 4;

/** Illustrative file each agent hands to the next, then the finished whole (not product data). */
const STAGE_FILES = ["screens.md", "BookingPage.tsx", "api/bookings.ts", "booking.spec.ts", "booking-system"] as const;
const SCREEN_PATHS = ["/booking", "/confirm", "/done", "/admin"] as const;
const ENDPOINTS = [
  ["GET", "/api/slots?date=", "200"],
  ["POST", "/api/bookings", "201"],
  ["GET", "/api/bookings/:id", "200"],
  ["PATCH", "/api/bookings/:id", "200"],
] as const;
const SPECS = ["books an open slot", "blocks a taken slot", "shows the confirmation", "works by keyboard (a11y)"] as const;
const SLOT_TIMES = ["10:00", "11:30", "14:00", "16:30"] as const;

/** One line of an agent's output: a solid raised row on the stage. */
const ROW_BOX = "flex min-h-8 items-center gap-2.5 rounded-lg bg-[var(--color-deep-raised)] px-2.5 py-1.5 md:min-h-9 xl:min-h-10 xl:px-3";

type SwapPosition = "past" | "current" | "next";

/** Where a stacked layer sits relative to the step on screen; drives its cross-fade. */
function swapPosition(index: number, stage: number): SwapPosition {
  if (index < stage) return "past";
  return index === stage ? "current" : "next";
}

/** One row of a stage layer; rows draw in one after another. */
function Row({ index, className, children }: { index: number; className?: string; children?: ReactNode }) {
  return (
    <li data-row style={{ "--i": index } as CSSProperties} className={className}>
      {children}
    </li>
  );
}

/** A small screen sketch for the planner's list, one per screen. */
function ScreenThumb({ kind }: { kind: number }) {
  return (
    <span aria-hidden className="grid h-6 w-9 shrink-0 place-items-center rounded-[5px] ring-1 ring-[var(--color-deep-line)]">
      {kind === 0 && (
        <span className="grid grid-cols-4 gap-[2px]">
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} className={cn("h-[3px] w-[3px] rounded-[1px]", i === 5 ? "bg-[var(--color-glow)]" : "bg-white/30")} />
          ))}
        </span>
      )}
      {kind === 1 && (
        <span className="flex w-5 flex-col gap-[3px]">
          <span className="h-[2px] w-full rounded-full bg-white/30" />
          <span className="h-[2px] w-3/4 rounded-full bg-white/30" />
          <span className="h-[4px] w-full rounded-full bg-[var(--color-glow)]/80" />
        </span>
      )}
      {kind === 2 && (
        <span className="grid h-3.5 w-3.5 place-items-center rounded-full bg-[var(--color-glow)] text-[8px] font-bold text-[var(--color-abyss)]">✓</span>
      )}
      {kind === 3 && (
        <span className="grid grid-cols-3 gap-[2px]">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className={cn("h-[4px] w-[5px] rounded-[1px]", i === 1 || i === 5 ? "bg-[var(--color-glow)]/80" : "bg-white/25")} />
          ))}
        </span>
      )}
    </span>
  );
}

/** Each agent's illustrative output, then the finished whole. */
function StageArtifact({ step, screens, tags }: { step: number; screens: readonly string[]; tags: readonly string[] }) {
  if (step === 0) {
    return (
      <ol className="flex flex-col gap-1.5 xl:gap-2">
        {SCREEN_PATHS.map((path, index) => (
          <Row key={path} index={index} className={ROW_BOX}>
            <ScreenThumb kind={index} />
            <span className="min-w-0 flex-1 text-[13.5px] leading-tight font-semibold">{screens[index]}</span>
            <span className="font-mono text-[11.5px] text-[var(--color-on-dark-muted)]">{path}</span>
          </Row>
        ))}
      </ol>
    );
  }
  if (step === 1) {
    return (
      <ul aria-hidden className="flex flex-col gap-2.5 rounded-xl p-3 ring-1 ring-[var(--color-deep-line)]">
        <Row index={0} className="flex items-center justify-between">
          <span className="h-2 w-24 rounded-full bg-white/25" />
          <span className="flex gap-1.5 font-mono text-[11px] text-[var(--color-on-dark-muted)]">
            <span>‹</span>
            <span>›</span>
          </span>
        </Row>
        <Row index={1} className="grid grid-cols-7 gap-1">
          {Array.from({ length: 14 }, (_, i) => (
            <span
              key={i}
              className={cn(
                "grid h-6 place-items-center rounded-md font-mono text-[10.5px] xl:h-7",
                i === 9
                  ? "bg-[var(--color-glow)] font-bold text-[var(--color-abyss)]"
                  : i % 7 > 4
                    ? "bg-white/5 text-white/35"
                    : "bg-white/10 text-[var(--color-on-dark-muted)]",
              )}
            >
              {i + 8}
            </span>
          ))}
        </Row>
        <Row index={2} className="grid grid-cols-4 gap-1.5">
          {SLOT_TIMES.map((time, i) => (
            <span
              key={time}
              className={cn(
                "grid h-6 place-items-center rounded-full font-mono text-[10.5px]",
                i === 2
                  ? "text-[var(--color-glow)] ring-1 ring-[var(--color-glow)]"
                  : "text-[var(--color-on-dark-muted)] ring-1 ring-[var(--color-deep-line)]",
              )}
            >
              {time}
            </span>
          ))}
        </Row>
        <Row index={3} className="h-7 rounded-full bg-[var(--color-glow)]/80" />
      </ul>
    );
  }
  if (step === 2) {
    return (
      <div className="flex flex-col gap-3">
        <ul className="flex flex-col gap-1.5 font-mono text-[12px] xl:gap-2">
          {ENDPOINTS.map(([method, path, status], index) => (
            <Row key={`${method} ${path}`} index={index} className={ROW_BOX}>
              <span className="w-11 shrink-0 font-semibold text-[var(--color-glow)]">{method}</span>
              <span className="min-w-0 flex-1 break-all">{path}</span>
              <span className="text-[var(--color-on-dark-muted)]">{status}</span>
            </Row>
          ))}
        </ul>
        <ul>
          <Row
            index={4}
            className="rounded-lg px-3 py-2 font-mono text-[11.5px] text-[var(--color-on-dark-muted)] ring-1 ring-[var(--color-deep-line)] xl:py-2.5"
          >
            <span className="text-[var(--color-on-dark)]">bookings</span> id · date · slot · name
          </Row>
        </ul>
      </div>
    );
  }
  if (step === 3) {
    return (
      <div className="flex flex-col gap-3">
        <ul className="flex flex-col gap-1.5 font-mono text-[12px] xl:gap-2">
          {SPECS.map((name, index) => (
            <Row key={name} index={index} className={ROW_BOX}>
              <span aria-hidden className="grid h-4 w-4 shrink-0 place-items-center rounded bg-[var(--color-glow)] text-[10px] font-bold text-[var(--color-abyss)]">✓</span>
              <span className="min-w-0 flex-1">{name}</span>
              <span className="font-semibold text-[var(--color-glow)]">passed</span>
            </Row>
          ))}
        </ul>
        <span aria-hidden className="block h-1 overflow-hidden rounded-full bg-[var(--color-deep-line)]">
          <span data-draw className="block h-full rounded-full bg-[var(--color-glow)]" />
        </span>
      </div>
    );
  }
  return (
    <ul className="flex flex-col gap-1.5 xl:gap-2">
      {STAGE_FILES.slice(0, STEP_COUNT).map((file, index) => (
        <Row key={file} index={index} className={ROW_BOX}>
          <span aria-hidden className="grid h-4 w-4 shrink-0 place-items-center rounded bg-[var(--color-glow)] text-[10px] font-bold text-[var(--color-abyss)]">✓</span>
          <span className="min-w-0 flex-1 font-mono text-[12px]">{file}</span>
          <span className="text-[12.5px] text-[var(--color-on-dark-muted)]">{tags[index]}</span>
        </Row>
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
  // Phones lay the agents out in a row, wider screens in a column.
  const place = useCallback((value: number) => {
    const list = listRef.current;
    const rail = railRef.current;
    const fill = fillRef.current;
    const packet = packetRef.current;
    const nodes = nodeRefs.current;
    if (!list || !rail || !fill || !packet || nodes.length < STEP_COUNT || nodes.some((node) => !node)) return;
    const across = nodes[1]!.offsetTop === nodes[0]!.offsetTop;
    const centers = nodes.map((node) =>
      across ? node!.offsetLeft + node!.offsetWidth / 2 : node!.offsetTop + node!.offsetHeight / 2,
    );
    const cross = across ? nodes[0]!.offsetTop + nodes[0]!.offsetHeight / 2 : nodes[0]!.offsetLeft + nodes[0]!.offsetWidth / 2;
    const end = across ? centers[STEP_COUNT - 1] : list.offsetHeight + 22;
    const work = Math.min(1, Math.max(0, value / WORK_SPAN)) * STEP_COUNT;
    const index = Math.min(STEP_COUNT - 1, Math.floor(work));
    const local = work - index;
    const travel = Math.min(1, Math.max(0, (local - 0.55) / 0.45));
    const eased = travel * travel * (3 - 2 * travel);
    const from = centers[index];
    const to = index + 1 < STEP_COUNT ? centers[index + 1] : end;
    const at = work >= STEP_COUNT ? end : from + (to - from) * eased;
    const length = end - centers[0];
    const lit = Math.max(0, at - centers[0]);
    if (across) {
      rail.style.left = `${centers[0]}px`;
      rail.style.top = `${cross - 1}px`;
      rail.style.width = `${length}px`;
      rail.style.height = "2px";
      fill.style.width = `${lit}px`;
      fill.style.height = "100%";
      packet.style.transform = `translate(${lit}px, 1px)`;
    } else {
      rail.style.left = `${cross - 1}px`;
      rail.style.top = `${centers[0]}px`;
      rail.style.width = "2px";
      rail.style.height = `${length}px`;
      fill.style.width = "100%";
      fill.style.height = `${lit}px`;
      packet.style.transform = `translate(1px, ${lit}px)`;
    }
  }, []);

  useMotionValueEvent(scrollYProgress, "change", (value) => {
    const next = value >= WORK_SPAN
      ? STEP_COUNT
      : Math.min(STEP_COUNT - 1, Math.floor((value / WORK_SPAN) * STEP_COUNT));
    setStage((current) => (current === next ? current : next));
    place(value);
  });

  // Measure on mount and whenever the layout changes (rotation, resize, fonts).
  useLayoutEffect(() => {
    const list = listRef.current;
    place(scrollYProgress.get());
    if (!list || !("ResizeObserver" in window)) return;
    const observer = new ResizeObserver(() => place(scrollYProgress.get()));
    observer.observe(list);
    return () => observer.disconnect();
  }, [place, scrollYProgress]);

  const done = stage >= STEP_COUNT;
  const focus = Math.min(stage, STEP_COUNT - 1);
  const tags = t.oma.agents.map((agent) => agent.tag);
  const narrative = [
    ...t.oma.agents.map((agent) => ({ title: agent.tag, line: agent.desc })),
    { title: t.oma.doneLabel, line: t.oma.storyRequest },
  ];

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

      {/* The pinned story: scrolling carries one request through the agents.
          Every part keeps one size through all steps; only what is inside the
          fixed stage changes. */}
      <div ref={trackRef} className="relative h-[400svh]">
        <div className="sticky top-0 flex h-[100svh] items-center pt-[72px] pb-4 md:pt-[88px] md:pb-8">
          <div className="wrap grid items-center gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16">
            <div aria-hidden className="hidden lg:block">
              <p className="eyebrow tabular text-[var(--color-fg-muted)]">
                {t.oma.stepLabel} {String(focus + 1).padStart(2, "0")} / {String(STEP_COUNT).padStart(2, "0")}
              </p>
              <div className="mt-4 grid">
                {narrative.map((item, index) => (
                  <div key={item.title} data-pos={swapPosition(index, stage)} className="oma-swap">
                    <p className="text-[clamp(2.5rem,4.6vw,4.25rem)] leading-[1.08] font-extrabold tracking-[-0.03em] text-[var(--color-primary)]">
                      {item.title}
                    </p>
                    <p className="mt-4 max-w-sm text-lg leading-relaxed text-[var(--color-fg-muted)]">{item.line}</p>
                  </div>
                ))}
              </div>
              <p className="mt-10 max-w-sm text-[15px] leading-relaxed text-[var(--color-fg)]">{t.oma.storyLead}</p>
            </div>

            <div className="on-dark relative overflow-hidden rounded-[28px] bg-[var(--color-abyss)] p-4 text-[var(--color-on-dark)] shadow-[var(--shadow-panel)] md:p-9">
              <div className="flex items-center gap-3">
                <Image src="/oma-logo.webp" alt="" width={36} height={36} className="h-9 w-9" />
                <p className="font-mono text-[15px] font-bold">oh-my-agent</p>
                <p className="tabular ml-auto text-[12px] text-[var(--color-on-dark-muted)] lg:hidden">
                  {String(focus + 1).padStart(2, "0")} / {String(STEP_COUNT).padStart(2, "0")}
                </p>
              </div>

              <div className="mt-4 rounded-2xl bg-[var(--color-deep)] px-4 py-3 md:mt-7 md:px-5 md:py-4">
                <p className="text-[11px] font-semibold tracking-[0.18em] text-[var(--color-on-dark-muted)] uppercase">
                  {t.oma.requestLabel}
                </p>
                <p className="mt-1 text-lg font-semibold md:text-xl">&ldquo;{t.oma.storyRequest}&rdquo;</p>
              </div>

              <div className="mt-4 grid gap-3 md:mt-7 md:gap-5 xl:grid-cols-[minmax(0,11.5rem)_minmax(0,1fr)] xl:gap-6">
                <div className="relative">
                  {/* Rail and travelling request, placed by `place` */}
                  <div
                    ref={railRef}
                    aria-hidden
                    className="absolute top-[17px] left-[12.5%] h-0.5 w-[75%] rounded-full bg-[var(--color-deep-line)] xl:top-5 xl:left-[19px] xl:h-[85%] xl:w-0.5"
                  >
                    <div ref={fillRef} className="absolute top-0 left-0 h-full w-0 rounded-full bg-[var(--color-glow)] xl:h-0 xl:w-full" />
                    <span
                      ref={packetRef}
                      className="absolute top-0 left-0 z-[5] -mt-[7px] -ml-[7px] h-3.5 w-3.5 rounded-full bg-[var(--color-glow)] shadow-[0_0_0_6px_rgb(184_233_134/0.18),0_0_24px_rgb(184_233_134/0.7)]"
                    />
                  </div>

                  <ol ref={listRef} className="relative grid grid-cols-4 xl:flex xl:h-full xl:flex-col xl:justify-between xl:gap-3">
                    {t.oma.agents.map((item, index) => {
                      const state = done || index < stage ? "done" : index === stage ? "active" : "waiting";
                      return (
                        <li
                          key={item.tag}
                          data-state={state}
                          className="flex min-w-0 flex-col items-center gap-2 text-center xl:flex-row xl:gap-3 xl:text-left"
                        >
                          <span
                            ref={(node) => {
                              nodeRefs.current[index] = node;
                            }}
                            className={cn(
                              "tabular relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full text-[12px] font-bold transition-colors duration-300 xl:h-10 xl:w-10 xl:text-[13px]",
                              state === "waiting"
                                ? "bg-[var(--color-deep)] text-[var(--color-on-dark-muted)] ring-1 ring-[var(--color-deep-line)]"
                                : "bg-[var(--color-glow)] text-[var(--color-abyss)]",
                            )}
                          >
                            {state === "done" ? "✓" : String(index + 1).padStart(2, "0")}
                          </span>
                          <div
                            className={cn(
                              "min-w-0 rounded-full transition-colors duration-300 xl:px-3 xl:py-1.5",
                              state === "active" ? "xl:bg-[var(--color-deep-raised)]" : "xl:bg-transparent",
                            )}
                          >
                            <h3
                              className={cn(
                                "text-[12px] leading-tight font-bold text-nowrap! transition-colors duration-300 md:text-[13px] xl:text-[16px] [&:lang(ja)]:text-[11px] md:[&:lang(ja)]:text-[12.5px] xl:[&:lang(ja)]:text-[15px]",
                                state === "waiting" && "text-[var(--color-on-dark-muted)]",
                              )}
                            >
                              {item.tag}
                            </h3>
                            <p className="sr-only">{item.desc}</p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>

                {/* The fixed stage: every step's output sits in the same cell, so
                    the frame is as tall as the tallest one at every step. */}
                <div data-stage className="grid min-h-[13.5rem] overflow-hidden rounded-2xl bg-[var(--color-deep)] md:min-h-[14rem] xl:min-h-[17rem]">
                  {STAGE_FILES.map((file, index) => (
                    <div key={file} data-pos={swapPosition(index, stage)} className="oma-swap flex min-w-0 flex-col p-4 md:p-5">
                      <p className="flex items-start gap-2 text-[var(--color-on-dark-muted)]">
                        <span aria-hidden className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-glow)]" />
                        <span className="font-mono text-[11.5px] leading-4">{file}</span>
                        {index < STEP_COUNT && (
                          <span aria-hidden className="ml-auto text-right text-[12.5px] leading-4 lg:hidden">
                            {t.oma.agents[index].desc}
                          </span>
                        )}
                      </p>
                      <div className="mt-3 min-w-0 flex-1 md:mt-4">
                        <StageArtifact step={index} screens={t.oma.storyScreens} tags={tags} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <p
                className={cn(
                  "mt-4 flex items-center gap-2 rounded-2xl px-4 py-3 text-[15px] font-semibold transition-colors duration-300 md:mt-6",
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
