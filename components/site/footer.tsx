"use client";

import Link from "next/link";
import { SITE } from "@/lib/site";
import { useI18n } from "@/lib/i18n/use-i18n";
import { LOCALES, LOCALE_LABELS } from "@/lib/i18n/i18n.types";
import { localizedPath } from "@/lib/i18n/locale-routing";

function ThreadsIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
      className={className}
    >
      <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.781 3.631 2.695 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.84 7.355c.98-1.454 2.568-2.256 4.475-2.256h.044c3.188.02 5.087 1.973 5.276 5.388.108.046.216.094.32.143 1.45.683 2.51 1.717 3.061 2.992.77 1.781.842 4.687-1.532 7.012C17.69 22.31 15.612 23.985 12.186 24zm1.353-9.495c-.92 0-1.764.14-2.34.404-.62.28-.88.71-.85 1.158.07 1.018 1.16 1.604 2.61 1.526 1.32-.07 2.36-.71 3.18-1.96-.42-.13-.91-.22-1.46-.27a8.36 8.36 0 0 0-1.16-.05c-.05 0-.1 0-.16.02h-.05a.215.215 0 0 1-.05-.01z" />
    </svg>
  );
}

function BusinessInfoDisclosure() {
  const { t } = useI18n();

  return (
    <details className="w-full max-w-xl">
      <summary className="inline-flex min-h-11 cursor-pointer items-center text-[var(--color-on-dark)] underline decoration-dotted underline-offset-4">
        © 2026 FIRST FLUKE · {t.footer.business.title}
      </summary>
      <dl className="mt-4 space-y-2 rounded-2xl bg-[var(--color-deep)] p-5">
        {t.footer.business.rows.map((row) => (
          <div key={row.label} className="grid gap-1 text-sm leading-relaxed sm:grid-cols-[9rem_1fr]">
            <dt className="text-[var(--color-on-dark-muted)]">{row.label}</dt>
            <dd className="break-words text-[var(--color-on-dark)]">{row.value}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

export function Footer() {
  const { locale, t } = useI18n();

  return (
    <footer className="on-dark bg-[var(--color-abyss)] pb-12 text-[var(--color-on-dark-muted)]">
      <div className="wrap flex flex-col gap-8 border-t border-[var(--color-deep-line)] pt-12 text-sm">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-[clamp(2.25rem,6vw,4.5rem)] leading-none font-extrabold tracking-[-0.04em] text-[var(--color-on-dark)]">
              FIRST FLUKE
            </p>
            <p className="mt-3">
              <span className="font-mono italic text-[var(--color-on-dark)]">fluke (n.)</span>{" "}
              {t.footer.flukeDefinition}
            </p>
          </div>
          <a
            href={`https://www.threads.com/@${SITE.threadsHandle}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 transition-colors hover:text-[var(--color-on-dark)]"
          >
            <ThreadsIcon className="h-4 w-4" />
            <span className="font-semibold tracking-tight text-[var(--color-on-dark)]">Threads</span>
            <span>@{SITE.threadsHandle}</span>
          </a>
        </div>
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <BusinessInfoDisclosure />
          <nav aria-label={t.footer.legalAria} className="flex items-center gap-4">
            <Link
              prefetch={false}
              href={localizedPath(locale, "/privacy")}
              className="inline-flex min-h-11 items-center transition-colors hover:text-[var(--color-on-dark)]"
            >
              {t.footer.privacyLabel}
            </Link>
          </nav>
        </div>
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <a href={`mailto:${SITE.contactEmail}`} className="inline-flex min-h-11 w-fit items-center underline underline-offset-4 hover:text-[var(--color-on-dark)]">
            {SITE.contactEmail}
          </a>
          <nav aria-label={t.languageSwitcher.groupAria} className="flex flex-wrap gap-2">
            {LOCALES.map((code) => (
              <Link
                prefetch={false}
                key={code}
                href={localizedPath(code)}
                lang={code}
                hrefLang={code}
                aria-current={code === locale ? "page" : undefined}
                className="inline-flex min-h-11 items-center rounded-full px-3 transition-colors hover:text-[var(--color-on-dark)] aria-[current=page]:text-[var(--color-glow)]"
              >
                {LOCALE_LABELS[code]}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
