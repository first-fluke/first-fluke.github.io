"use client";

import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { useI18n } from "@/lib/i18n/use-i18n";
import { localizedPath } from "@/lib/i18n/locale-routing";

interface WordmarkProps {
  className?: string;
  /** `light` sets the name in the light ink used on the deep-water grounds. */
  tone?: "brand" | "light";
}

export function Wordmark({ className, tone = "brand" }: WordmarkProps) {
  const { locale, t } = useI18n();

  return (
    <Link
      href={localizedPath(locale)}
      prefetch={false}
      aria-label={t.header.homeAria}
      className={cn(
        "inline-flex items-center gap-2",
        tone === "light" ? "text-[var(--color-on-dark)]" : "text-[var(--color-primary)]",
        className,
      )}
    >
      <Image
        src="/logo-small.webp"
        alt=""
        width={40}
        height={40}
        loading="eager"
        unoptimized
        className="h-9 w-auto md:h-10"
      />
      <span className="text-base font-bold tracking-[0.04em]">FIRST FLUKE</span>
    </Link>
  );
}
