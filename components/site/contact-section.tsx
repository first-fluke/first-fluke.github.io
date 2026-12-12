"use client";

import { ContactFormLoader } from "@/components/site/contact-form-loader";
import { ContactLightRays } from "@/components/site/contact-light-rays";
import { Mascot } from "@/components/site/mascot";
import { useI18n } from "@/lib/i18n/use-i18n";

export function ContactSection({ mascotCover }: { mascotCover: string }) {
  const { t } = useI18n();

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="on-dark relative isolate overflow-hidden bg-[var(--color-abyss)] py-28 text-[var(--color-on-dark)] md:py-40"
    >
      <ContactLightRays />
      <div className="wrap relative grid gap-12 lg:grid-cols-[5fr_7fr] lg:gap-20">
        <div className="flex flex-col">
          <h2 id="contact-heading" className="display-2">
            {t.contact.heading}
          </h2>
          <p className="mt-5 text-[17px] leading-relaxed text-[var(--color-on-dark-muted)] md:text-lg">{t.contact.subtitle}</p>
          <div className="mt-8 lg:mt-12">
            <Mascot sizeClassName="h-[132px] w-[132px] lg:h-[220px] lg:w-[220px]" autoPlay={false} cover={mascotCover} />
          </div>
        </div>
        <div className="rounded-[28px] bg-white p-6 text-[var(--color-fg)] shadow-[var(--shadow-panel)] md:p-10">
          <ContactFormLoader />
        </div>
      </div>
    </section>
  );
}
