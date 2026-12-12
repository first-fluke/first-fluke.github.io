import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/i18n.types";

export function ProductFaq({ locale }: { locale: Locale }) {
  const { faq } = DICTIONARIES[locale];

  return (
    <section id="product-guide" aria-labelledby="product-guide-heading" className="bg-[var(--color-bg-soft)] py-28 md:py-40">
      <div className="wrap grid gap-12 lg:grid-cols-[4fr_8fr] lg:gap-20">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <p className="eyebrow text-[var(--color-primary)]">Guide</p>
          <h2 id="product-guide-heading" className="display-2 mt-3 text-[var(--color-primary)]">
            {faq.heading}
          </h2>
          <p className="mt-5 text-[16px] leading-relaxed text-[var(--color-fg-muted)] md:text-lg">{faq.intro}</p>
        </div>
        <ol className="flex flex-col">
          {faq.items.map((item, index) => (
            <li key={item.question} className="grid gap-x-6 border-t border-[var(--color-primary)]/15 py-8 first:border-t-0 first:pt-0 md:grid-cols-[3rem_1fr] md:py-10">
              <span aria-hidden className="font-mono text-[14px] font-semibold text-[var(--color-primary)]/60 tabular">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div>
                <h3 className="text-xl leading-snug font-bold text-[var(--color-primary)] md:text-[22px]">{item.question}</h3>
                <p className="mt-3 text-[16px] leading-[1.8] text-[var(--color-fg)]">{item.answer}</p>
                <div className="mt-3 flex justify-end">
                  <a href={item.href} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-[var(--color-primary)] underline decoration-[var(--color-primary)]/30 underline-offset-4 transition-colors hover:decoration-current">
                    {item.linkLabel}
                    <span aria-hidden>→</span>
                  </a>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
