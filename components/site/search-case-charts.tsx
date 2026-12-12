"use client";

import { useLayoutEffect, useRef } from "react";
import { animate } from "motion/react";
import { MEDI24_SEARCH_CASE_METRICS, MEDI24_SEARCH_CASE_URL } from "@/lib/medi24-search-case.constants";
import { useI18n } from "@/lib/i18n/use-i18n";
import { whenSettledInView } from "@/lib/when-settled-in-view";

const FORMAT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
/** Each card starts a little after the one before it. */
const STAGGER = 0.12;
/** The whole rise, all four cards, in seconds. */
const RISE_SECONDS = 2.2;

/** Draws every card at `value` (0 to 1) of the rise: bars grow, the increase and the bar values count up. */
function drawCharts(grid: HTMLElement, value: number) {
  MEDI24_SEARCH_CASE_METRICS.forEach((metric, index) => {
    const card = grid.children[index] as HTMLElement | undefined;
    if (!card) return;
    const raw = (value - index * STAGGER) / (1 - STAGGER * (MEDI24_SEARCH_CASE_METRICS.length - 1));
    const local = Math.min(1, Math.max(0, raw));
    const eased = 1 - (1 - local) ** 3;
    card.querySelectorAll<HTMLElement>("[data-bar]").forEach((bar, barIndex) => {
      const delay = barIndex === 0 ? 0 : 0.25;
      const grow = Math.min(1, Math.max(0, (eased - delay) / (1 - delay)));
      bar.style.transform = `scaleY(${grow})`;
      const label = bar.previousElementSibling as HTMLElement | null;
      const final = Number(label?.dataset.value);
      if (!label?.dataset.template || Number.isNaN(final)) return;
      // Whole counts stay whole; a decimal value counts in tenths.
      const current = Number.isInteger(final) ? Math.round(final * grow) : Math.round(final * grow * 10) / 10;
      label.textContent = label.dataset.template.replace("{count}", FORMAT.format(current));
    });
    const count = card.querySelector<HTMLElement>("[data-count]");
    if (count) count.textContent = `+${Math.round(metric.increase * eased)}%`;
  });
}

/**
 * The Medi24 search-visibility charts, drawn in FIRST FLUKE's system. The
 * first time the charts are in view with the page holding still, the bars rise
 * and every figure counts up once; after that every figure stays final
 * whichever way the page scrolls.
 * The server HTML holds every final value, and a page reloaded below the charts
 * shows them final straight away.
 */
export function SearchCaseCharts() {
  const { t } = useI18n();
  const gridRef = useRef<HTMLUListElement>(null);

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid || !("IntersectionObserver" in window)) return;
    if (grid.getBoundingClientRect().bottom < 0) return;
    drawCharts(grid, 0);
    let rise: ReturnType<typeof animate> | undefined;
    const stopWatching = whenSettledInView(grid, 0.25, () => {
      rise = animate(0, 1, { duration: RISE_SECONDS, ease: "linear", onUpdate: (value) => drawCharts(grid, value) });
    });
    return () => {
      stopWatching();
      rise?.stop();
      drawCharts(grid, 1);
    };
  }, []);

  const elapsedLabel = (key: "eightWeeks" | "threeWeeks") => t.searchCase[key];

  return (
    <div id="search-case" className="mt-20 scroll-mt-24 md:mt-28">
      <h3 className="text-[26px] leading-tight font-extrabold tracking-[-0.02em] text-[var(--color-primary)] md:text-[34px]">
        {t.searchCase.title}
      </h3>
      <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-[var(--color-fg-muted)] md:text-base">
        {t.searchCase.note}
      </p>

      <ul ref={gridRef} className="mt-10 grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
        {MEDI24_SEARCH_CASE_METRICS.map((metric) => {
          const copy = t.searchCase.metrics[metric.key];
          const template = metric.unit === "percent" ? "{count}%" : t.searchCase.countValue;
          const format = (value: number) => template.replace("{count}", FORMAT.format(value));
          const bars = [
            { key: "initial", label: t.searchCase.initial, value: metric.first, tone: "bg-[var(--color-chart-base)]" },
            { key: "after", label: elapsedLabel(metric.elapsed), value: metric.last, tone: "bg-[var(--color-primary)]" },
          ];
          return (
            <li key={metric.key} className="flex">
              <figure className="flex w-full flex-col rounded-[var(--radius-card)] bg-white p-4 shadow-[var(--shadow-card)] ring-1 ring-black/5 md:p-6">
                <figcaption>
                  <span className="sr-only">+{metric.increase}% </span>
                  <span
                    aria-hidden
                    data-count
                    className="tabular block text-[2.1rem] leading-none font-extrabold tracking-[-0.04em] text-[var(--color-primary)] md:text-5xl"
                  >
                    +{metric.increase}%
                  </span>
                  <span className="mt-3 block min-h-[2.8em] text-[14px] leading-snug font-semibold break-keep text-[var(--color-fg)] md:text-[15px] [&:lang(ja)]:break-normal">
                    {copy.title}
                  </span>
                </figcaption>
                <ul className="mt-4 flex h-40 items-end justify-center gap-4 border-b-2 border-[var(--color-primary)]/80 md:h-48 md:gap-7">
                  {bars.map((bar) => (
                    <li key={bar.key} className="flex h-full w-16 flex-col items-center justify-end gap-1.5 md:w-20">
                      <span className="sr-only">{`${bar.label} ${format(bar.value)}`}</span>
                      <span
                        aria-hidden
                        data-value={bar.value}
                        data-template={template}
                        className="tabular text-[13px] font-bold text-[var(--color-fg)] md:text-[15px]"
                      >
                        {format(bar.value)}
                      </span>
                      <span
                        aria-hidden
                        data-bar
                        className={`w-9 origin-bottom rounded-t-lg md:w-12 ${bar.tone}`}
                        style={{ height: `${(bar.value / metric.last) * 78}%` }}
                      />
                    </li>
                  ))}
                </ul>
                <p aria-hidden className="mt-2 flex justify-center gap-4 text-[12px] text-[var(--color-fg-muted)] md:gap-7 md:text-[13px]">
                  {bars.map((bar) => (
                    <span key={bar.key} className="w-16 text-center break-keep md:w-20 [&:lang(ja)]:break-normal">
                      {bar.label}
                    </span>
                  ))}
                </p>
                <p className="mt-auto pt-4 text-[12px] text-[var(--color-fg-muted)] md:text-[13px]">{copy.source}</p>
              </figure>
            </li>
          );
        })}
      </ul>

      <div className="mt-5 flex justify-end">
        <a
          href={MEDI24_SEARCH_CASE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-[var(--color-primary)] underline-offset-4 hover:underline"
        >
          {t.searchCase.sourceLink}
          <span aria-hidden>↗</span>
        </a>
      </div>
    </div>
  );
}
