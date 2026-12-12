import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/i18n.types";

export function ProductFaq({ locale }: { locale: Locale }) {
  const { faq } = DICTIONARIES[locale];

  return (
    <section id="product-guide" aria-labelledby="product-guide-heading" className="bg-[var(--color-bg)] py-20 md:py-28">
      <div className="wrap">
        <h2 id="product-guide-heading" className="display-2 text-[var(--color-primary)]">
          {faq.heading}
        </h2>
        <ol className="mt-8 grid gap-x-10 md:mt-12 lg:grid-cols-3">
          {faq.items.map((item) => (
            <li key={item.question} className="flex flex-col border-t border-[var(--color-primary)]/15 pt-6 pb-4 lg:pt-8">
              <h3 className="text-lg leading-snug font-bold text-[var(--color-primary)] md:text-xl">{item.question}</h3>
              {item.points && (
                <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-[16px] leading-[1.6] text-[var(--color-fg)] marker:text-[var(--color-accent)]">
                  {item.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-[16px] leading-[1.75] text-[var(--color-fg)]">{item.answer}</p>
              <div className="mt-auto pt-2">
                <a href={item.href} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-[var(--color-primary)] underline decoration-[var(--color-primary)]/30 underline-offset-4 transition-colors hover:decoration-current">
                  {item.linkLabel}
                  <span aria-hidden>→</span>
                </a>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
