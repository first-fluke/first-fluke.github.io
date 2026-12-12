"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LOCALES, LOCALE_LABELS } from "@/lib/i18n/i18n.types";
import { useI18n } from "@/lib/i18n/use-i18n";
import { cn } from "@/lib/cn";
import { localizedPath } from "@/lib/i18n/locale-routing";

interface LanguageSwitcherProps {
  size?: "sm" | "md";
  /** `dark` for the header over the deep-water grounds. */
  tone?: "light" | "dark";
  className?: string;
}

function GlobeIcon({ className }: { className: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z" />
    </svg>
  );
}

/**
 * Language menu: a disclosure button with three plain links. Kept free of a
 * menu library so it stays out of the first-load JavaScript.
 */
export function LanguageSwitcher({ size = "md", tone = "light", className }: LanguageSwitcherProps) {
  const { locale, t } = useI18n();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onFocus = (event: FocusEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocus);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={t.languageSwitcher.groupAria}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "inline-flex cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2",
          tone === "dark"
            ? "bg-white/5 text-[var(--color-on-dark)] ring-1 ring-white/20 hover:bg-white/10 focus-visible:ring-[var(--color-glow)] aria-expanded:bg-white/10"
            : "bg-white text-[var(--color-fg-muted)] ring-1 ring-[var(--color-border)] hover:text-[var(--color-primary)] focus-visible:ring-[var(--color-primary)] aria-expanded:text-[var(--color-primary)]",
          size === "md" ? "h-11 w-11" : "h-9 w-9",
        )}
      >
        <GlobeIcon className={size === "md" ? "h-[18px] w-[18px]" : "h-4 w-4"} />
      </button>
      <ul
        id={listId}
        hidden={!open}
        className="absolute top-full right-0 z-50 mt-2 min-w-[9rem] overflow-hidden rounded-2xl border border-[var(--color-border)] bg-white p-1 text-[var(--color-fg)] shadow-[0_8px_30px_rgba(15,76,58,0.12)]"
      >
        {LOCALES.map((code) => {
          const active = code === locale;
          return (
            <li key={code}>
              <Link
                prefetch={false}
                href={localizedPath(code, pathname)}
                lang={code}
                hrefLang={code}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 text-sm font-medium transition-colors hover:bg-[var(--color-primary)]/8 focus-visible:bg-[var(--color-primary)]/8 focus-visible:outline-none",
                  active ? "text-[var(--color-primary)]" : "text-[var(--color-fg-muted)]",
                )}
              >
                {LOCALE_LABELS[code]}
                {active && (
                  <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} className="h-4 w-4">
                    <path d="m5 12.5 4.5 4.5L19 7.5" />
                  </svg>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
