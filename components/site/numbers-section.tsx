import { CountUpNumber } from "@/components/site/count-up-number";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/i18n.types";
import { MODOO_FOUNDERS, SEARCH_CASE_INCREASE, SITE_FIGURES, type SiteFigure } from "@/lib/site-figures.constants";

const FORMAT = new Intl.NumberFormat("en-US");

/**
 * Large figures, one line on what each measures, and where it comes from.
 * The first figure leads as a full-width card. Values and their sources:
 * `lib/site-figures.constants.ts`.
 */
export function NumbersSection({ locale }: { locale: Locale }) {
  const { numbers, buildService } = DICTIONARIES[locale];
  const [lead, ...rest] = SITE_FIGURES;
  const intro = numbers.intro
    .replace("{founders}", FORMAT.format(MODOO_FOUNDERS))
    .replace("{increase}", FORMAT.format(SEARCH_CASE_INCREASE));

  const rank = (figure: SiteFigure) => {
    const line = numbers.items[figure.id].rank;
    if (!line || figure.topPercent === undefined) return null;
    return (
      <p className="mt-2 text-lg leading-snug font-bold text-[var(--color-glow)] md:text-xl">
        {line.replace("{percent}", String(figure.topPercent))}
      </p>
    );
  };

  const source = (figure: SiteFigure) => {
    const copy = numbers.items[figure.id];
    return (
      <div className="mt-auto flex flex-wrap items-end justify-between gap-x-4 gap-y-1 pt-6 text-[13.5px] leading-relaxed text-[var(--color-on-dark-muted)]">
        {copy.linkLabel || !figure.href ? (
          <p>{copy.source}</p>
        ) : (
          <a
            href={figure.href}
            {...(figure.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="underline decoration-white/30 underline-offset-4 transition-colors hover:text-[var(--color-on-dark)] hover:decoration-current"
          >
            {copy.source}
            {figure.external && <span aria-hidden> ↗</span>}
          </a>
        )}
        {copy.linkLabel && figure.href && (
          <a
            href={figure.href}
            className="ml-auto inline-flex min-h-11 items-center font-semibold text-[var(--color-glow)] underline-offset-4 hover:underline"
          >
            {copy.linkLabel} →
          </a>
        )}
      </div>
    );
  };

  return (
    <section
      id="numbers"
      aria-labelledby="numbers-heading"
      className="on-dark bg-[var(--color-abyss)] py-28 text-[var(--color-on-dark)] md:py-40"
    >
      <div className="wrap">
        <h2 id="numbers-heading" className="display-2 max-w-3xl [&:lang(ja)]:break-keep">
          {numbers.heading}
        </h2>
        <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-[var(--color-on-dark-muted)] md:text-lg [&:lang(ja)]:[word-break:auto-phrase]">
          {intro}
        </p>

        <ul className="mt-14 grid gap-4 md:mt-20 md:grid-cols-2 md:gap-5">
          {/* The lead figure: full width, larger, figure and line side by side from md. */}
          <li className="flex flex-col rounded-[var(--radius-card)] bg-[var(--color-deep-raised)] p-7 md:col-span-2 md:p-10 lg:p-12">
            <div className="flex flex-col gap-5 md:flex-row md:items-end md:gap-12">
              <CountUpNumber
                value={lead.value}
                prefix={lead.prefix}
                suffix={lead.suffix}
                className="block shrink-0 text-[clamp(4.5rem,13vw,10rem)] leading-[0.9] font-extrabold tracking-[-0.05em] text-[var(--color-glow)]"
              />
              <div className="max-w-xl md:pb-3">
                <p className="text-xl leading-snug font-bold md:text-[26px]">{numbers.items[lead.id].label}</p>
                {rank(lead)}
              </div>
            </div>
            {source(lead)}
          </li>
          {rest.map((figure) => (
            <li
              key={figure.id}
              className="flex flex-col rounded-[var(--radius-card)] bg-[var(--color-deep)] p-7 md:p-10"
            >
              <CountUpNumber
                value={figure.value}
                prefix={figure.prefix}
                suffix={figure.suffix}
                className="block text-[clamp(3.5rem,8vw,6.75rem)] leading-none font-extrabold tracking-[-0.045em] text-[var(--color-glow)]"
              />
              <p className="mt-5 text-lg leading-snug font-semibold md:text-xl">{numbers.items[figure.id].label}</p>
              {rank(figure)}
              {source(figure)}
            </li>
          ))}
        </ul>

        <p className="mt-6 text-[14px] leading-relaxed text-[var(--color-on-dark-muted)]">
          {buildService.proofs.selection}
        </p>
      </div>
    </section>
  );
}
