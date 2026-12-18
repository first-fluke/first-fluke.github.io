"use client";

import { Fragment, useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import Link from "next/link";
import { LanguageSwitcher } from "@/components/site/language-switcher";
import { Wordmark } from "@/components/site/wordmark";
import { LinkButton } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { LOCALES, LOCALE_LABELS, type NavItemsCopy } from "@/lib/i18n/i18n.types";
import { localizedPath } from "@/lib/i18n/locale-routing";
import { useI18n } from "@/lib/i18n/use-i18n";
import { pauseSmoothScroll, resumeSmoothScroll, scrollToTarget } from "@/lib/smooth-scroll";

type NavKey = keyof NavItemsCopy;

interface NavGroup {
  /** `run`: what FIRST FLUKE runs itself; `build`: what it builds for customers. */
  id: "company" | "run" | "build" | "engineering" | "people";
  items: { key: NavKey; href: string }[];
}

/**
 * The menu follows the page's section order and keeps what FIRST FLUKE runs
 * (Solutions) apart from what it builds for customers (service and website
 * builds): DESIGN.md section 4, Header.
 */
const NAV_GROUPS: NavGroup[] = [
  { id: "company", items: [{ key: "about", href: "#about" }] },
  { id: "run", items: [{ key: "solutions", href: "#solutions" }] },
  {
    id: "build",
    items: [
      { key: "buildService", href: "#build-service" },
      { key: "buildWebsite", href: "#websites" },
    ],
  },
  {
    id: "engineering",
    items: [
      { key: "engineering", href: "#oma" },
      { key: "architecture", href: "#architecture" },
    ],
  },
  { id: "people", items: [{ key: "team", href: "#team" }] },
];

const ALL_ITEMS = NAV_GROUPS.flatMap((group) => group.items);

export function SiteHeader() {
  const { locale, t } = useI18n();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeHref, setActiveHref] = useState<string | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  // Mark the section crossing the middle of the viewport.
  useEffect(() => {
    const sections = [...ALL_ITEMS, { href: "#contact" }]
      .map((item) => document.querySelector<HTMLElement>(item.href))
      .filter((node): node is HTMLElement => node !== null);
    if (sections.length === 0 || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveHref(`#${entry.target.id}`);
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const closeMenu = useCallback((returnFocus: boolean) => {
    setOpen(false);
    resumeSmoothScroll();
    if (returnFocus) menuButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    pauseSmoothScroll();
    panelRef.current?.querySelector<HTMLElement>("[data-menu-close]")?.focus();
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") closeMenu(true);
    };
    const desktop = window.matchMedia("(min-width: 1280px)");
    const onDesktop = () => {
      if (desktop.matches) closeMenu(false);
    };
    document.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onDesktop);
    return () => {
      document.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onDesktop);
    };
  }, [open, closeMenu]);

  // Keep Tab inside the open menu.
  const trapFocus = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const focusables = panelRef.current?.querySelectorAll<HTMLElement>("a[href], button");
    if (!focusables || focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const goFromMenu = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    const target = document.querySelector<HTMLElement>(href);
    if (!target) return;
    event.preventDefault();
    closeMenu(false);
    history.replaceState(null, "", href);
    requestAnimationFrame(() => scrollToTarget(target));
  };

  const label = (key: NavKey) => t.nav.items[key];
  const groupLabel = (id: NavGroup["id"]) =>
    id === "run" ? t.nav.groupRun : id === "build" ? t.nav.groupBuild : null;

  return (
    <>
      <a
        href="#main"
        className="fixed left-4 top-3 z-[70] -translate-y-24 rounded-full bg-[var(--color-glow)] px-4 py-3 text-sm font-semibold text-[var(--color-abyss)] focus:translate-y-0"
      >
        {t.nav.skipToContent}
      </a>
      <header
        className={cn(
          "on-dark fixed inset-x-0 top-0 z-50 transition-[background-color,backdrop-filter,box-shadow] duration-300",
          scrolled
            ? "bg-[rgb(4_20_15/0.92)] shadow-[0_1px_0_rgb(255_255_255/0.06)] backdrop-blur-md"
            : "bg-transparent",
        )}
      >
        <div className="wrap flex h-16 items-center justify-between gap-3 md:h-[72px] md:gap-6">
          <Wordmark tone="light" className="shrink-0" />

          <nav aria-label={t.nav.sectionsAria} className="hidden xl:block">
            <ul className="flex items-center gap-1">
              {NAV_GROUPS.map((group, index) => (
                <Fragment key={group.id}>
                  {index > 0 && (
                    <li aria-hidden className="mx-1 h-4 w-px bg-white/20" />
                  )}
                  {group.items.map((item) => (
                    <li key={item.href}>
                      <a
                        href={item.href}
                        aria-current={activeHref === item.href ? "location" : undefined}
                        className={cn(
                          "inline-flex h-11 items-center rounded-full px-2.5 text-[14.5px] font-medium whitespace-nowrap transition-colors 2xl:px-3",
                          activeHref === item.href
                            ? "text-[var(--color-glow)]"
                            : "text-[var(--color-on-dark)]/80 hover:text-[var(--color-on-dark)]",
                        )}
                      >
                        {group.id === "build" && <span className="sr-only">{t.nav.groupBuild}: </span>}
                        {label(item.key)}
                      </a>
                    </li>
                  ))}
                </Fragment>
              ))}
            </ul>
          </nav>

          <div className="flex shrink-0 items-center">
            <LanguageSwitcher tone="dark" size="sm" className="hidden sm:inline-flex" />
            <LinkButton href="#contact" variant="inverse" size="sm" className="ml-2 hidden h-11 px-5 md:inline-flex">
              {label("contact")}
            </LinkButton>
            <div
              className={cn(
                "grid transition-[grid-template-columns,opacity] duration-250 ease-out md:hidden",
                scrolled
                  ? "grid-cols-[1fr] opacity-100 sm:ml-2"
                  : "pointer-events-none ml-0 grid-cols-[0fr] opacity-0",
              )}
            >
              <div
                className={cn(
                  "min-w-0 overflow-hidden transition-[padding,margin] duration-250",
                  scrolled ? "-m-1 p-1" : "m-0 p-0",
                )}
              >
                <LinkButton
                  href="#contact"
                  variant="inverse"
                  size="sm"
                  aria-hidden={!scrolled}
                  tabIndex={scrolled ? undefined : -1}
                  className="h-11 whitespace-nowrap px-3.5 font-semibold"
                >
                  {t.nav.mobileContact}
                </LinkButton>
              </div>
            </div>
            <button
              ref={menuButtonRef}
              type="button"
              aria-expanded={open}
              aria-controls="site-menu"
              aria-label={open ? t.nav.menuClose : t.nav.menuOpen}
              onClick={() => setOpen(true)}
              className="ml-2 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-[var(--color-on-dark)] ring-1 ring-white/20 transition-colors hover:bg-white/10 xl:hidden"
            >
              <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
                <path d="M4 7h16M4 12h16M4 17h10" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <div
        id="site-menu"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={t.nav.sectionsAria}
        hidden={!open}
        onKeyDown={trapFocus}
        data-lenis-prevent
        className="on-dark fixed inset-0 z-[60] overflow-y-auto overscroll-contain bg-[var(--color-abyss)] text-[var(--color-on-dark)]"
      >
        <div className="wrap flex min-h-full flex-col pb-10">
          <div className="flex h-16 items-center justify-between md:h-[72px]">
            <Wordmark tone="light" />
            <button
              type="button"
              data-menu-close
              aria-label={t.nav.menuClose}
              onClick={() => closeMenu(true)}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full ring-1 ring-white/20 transition-colors hover:bg-white/10"
            >
              <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <nav aria-label={t.nav.sectionsAria} className="mt-6 flex-1">
            <ul className="flex flex-col gap-6">
              {NAV_GROUPS.map((group) => {
                const heading = groupLabel(group.id);
                return (
                  <li key={group.id}>
                    {heading && (
                      <p className="eyebrow mb-1 text-[var(--color-glow)]">{heading}</p>
                    )}
                    <ul className="flex flex-col">
                      {group.items.map((item) => (
                        <li key={item.href}>
                          <a
                            href={item.href}
                            onClick={(event) => goFromMenu(event, item.href)}
                            aria-current={activeHref === item.href ? "location" : undefined}
                            className="flex min-h-12 items-center text-[28px] font-bold tracking-tight transition-colors hover:text-[var(--color-glow)] aria-[current=location]:text-[var(--color-glow)]"
                          >
                            {label(item.key)}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="mt-10 flex flex-col gap-6">
            <LinkButton
              href="#contact"
              variant="inverse"
              size="lg"
              onClick={(event) => goFromMenu(event, "#contact")}
            >
              {label("contact")}
            </LinkButton>
            <nav aria-label={t.languageSwitcher.groupAria} className="flex flex-wrap gap-2">
              {LOCALES.map((code) => (
                <Link
                  key={code}
                  prefetch={false}
                  href={localizedPath(code)}
                  lang={code}
                  hrefLang={code}
                  aria-current={code === locale ? "page" : undefined}
                  className="inline-flex h-11 items-center rounded-full px-4 text-sm font-medium ring-1 ring-white/20 transition-colors hover:bg-white/10 aria-[current=page]:bg-white/10 aria-[current=page]:text-[var(--color-glow)]"
                >
                  {LOCALE_LABELS[code]}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </div>
    </>
  );
}
