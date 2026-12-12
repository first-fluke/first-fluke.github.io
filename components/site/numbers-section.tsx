import { CountUpNumber } from "@/components/site/count-up-number";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/i18n.types";
import { OMA_REPO_URL } from "@/lib/oma-content";
import { SITE } from "@/lib/site";
import { SITE_FIGURES } from "@/lib/site-figures.constants";

/**
 * Large figures, one line on what each measures, and where it comes from.
 * Only publicly checkable values: see `lib/site-figures.constants.ts`.
 */
export function NumbersSection({ locale }: { locale: Locale }) {
  const { numbers, buildService } = DICTIONARIES[locale];

  return (
    <section
      id="numbers"
      aria-labelledby="numbers-heading"
      className="on-dark bg-[var(--color-abyss)] py-28 text-[var(--color-on-dark)] md:py-40"
    >
      <div className="wrap">
        <p className="eyebrow text-[var(--color-glow)]">In numbers</p>
        <h2 id="numbers-heading" className="display-2 mt-3 max-w-3xl">
          {numbers.heading}
        </h2>
        <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-[var(--color-on-dark-muted)]">
          {numbers.intro}
        </p>

        <ul className="mt-14 grid gap-4 md:mt-20 md:grid-cols-2 md:gap-5">
          {SITE_FIGURES.map((figure) => {
            const copy = numbers.items[figure.id];
            return (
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
                <p className="mt-5 text-lg leading-snug font-semibold md:text-xl">{copy.label}</p>
                <p className="mt-auto pt-6 text-[13.5px] leading-relaxed text-[var(--color-on-dark-muted)]">
                  <a
                    href={figure.href}
                    {...(figure.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="underline decoration-white/30 underline-offset-4 transition-colors hover:text-[var(--color-on-dark)] hover:decoration-current"
                  >
                    {copy.source}
                    {figure.external && <span aria-hidden> ↗</span>}
                  </a>
                  {copy.linkLabel && (
                    <>
                      {" · "}
                      <a
                        href={figure.href}
                        className="font-semibold text-[var(--color-glow)] underline-offset-4 hover:underline"
                      >
                        {copy.linkLabel} →
                      </a>
                    </>
                  )}
                </p>
              </li>
            );
          })}
        </ul>

        <ul className="mt-6 flex flex-wrap gap-3 text-[14px]">
          <li>
            <a
              href={SITE.selectionPageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--color-deep)] px-5 transition-colors hover:bg-[var(--color-deep-raised)]"
            >
              {buildService.proofs.selection}
              <span aria-hidden>↗</span>
            </a>
          </li>
          <li className="inline-flex min-h-11 items-center rounded-full bg-[var(--color-deep)] px-5">
            {numbers.facts.founded}
          </li>
          <li>
            <a
              href={OMA_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--color-deep)] px-5 transition-colors hover:bg-[var(--color-deep-raised)]"
            >
              {numbers.facts.openSource}
              <span aria-hidden>↗</span>
            </a>
          </li>
        </ul>
      </div>
    </section>
  );
}
