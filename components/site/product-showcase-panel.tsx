import Image from "next/image";
import { ResponsiveImage } from "@/components/site/responsive-image";
import { cn } from "@/lib/cn";
import type { SolutionCopy } from "@/lib/i18n/i18n.types";
import type { Solution } from "@/lib/solutions";

/** Screenshot `sizes`: full panel width on phones, 7/12 of the wrap from lg. */
const PANEL_IMAGE_SIZES =
  "(max-width: 767px) calc(100vw - 80px), (max-width: 1023px) calc(100vw - 160px), (max-width: 1279px) calc((100vw - 96px) * 0.58 - 64px), 640px";

const ICON_FRAMES: Record<string, { container: string; image: string }> = {
  "contents-haejo": { container: "bg-[#1373f4]", image: "h-9 w-9" },
  shopzy: { container: "bg-white", image: "h-8 w-8" },
  medisupporter: { container: "bg-white", image: "h-9 w-9" },
  fortunebom: { container: "bg-white", image: "h-9 w-9" },
};

interface ProductShowcasePanelProps {
  product: Solution;
  copy: SolutionCopy;
  badge: string;
  cta: string;
  /** Screen-reader name of the external link. */
  ctaAria: string;
  /** "01 / 05" position in a series; omitted for a single case. */
  position?: string;
  className?: string;
}

/**
 * One product in focus: what it is, what it does, its real screen and its
 * link. Shared by the Solutions stack and the website case.
 */
export function ProductShowcasePanel({
  product,
  copy,
  badge,
  cta,
  ctaAria,
  position,
  className,
}: ProductShowcasePanelProps) {
  const frame = ICON_FRAMES[product.id];
  const host = new URL(product.href).host.replace(/^www\./, "");

  return (
    <article
      className={cn(
        "grid overflow-hidden rounded-[28px] bg-white shadow-[var(--shadow-panel)] ring-1 ring-black/5 lg:grid-cols-[5fr_7fr]",
        className,
      )}
    >
      <div className="order-2 flex flex-col p-6 md:p-10 lg:order-1 lg:p-12">
        <div className="flex items-center gap-3">
          {product.iconSrc ? (
            <span
              aria-hidden
              className={cn(
                "grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full shadow-[0_2px_8px_rgba(15,23,42,0.08)] ring-1 ring-black/5",
                frame?.container ?? "bg-[var(--color-bg-soft)]",
              )}
            >
              <Image
                src={product.iconSrc}
                alt=""
                width={44}
                height={44}
                unoptimized
                className={cn("object-cover", frame?.image ?? "h-full w-full")}
              />
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-bg-soft)] px-3 py-1 text-[12px] font-semibold text-[var(--color-primary)]">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[var(--color-primary)]" />
            {badge}
          </span>
          {position && (
            <span className="ml-auto font-mono text-[13px] text-[var(--color-fg-muted)] tabular">{position}</span>
          )}
        </div>

        <h3 className="mt-5 text-[28px] leading-tight font-extrabold tracking-[-0.02em] text-[var(--color-primary)] md:mt-7 md:text-[40px]">
          {copy.name}
        </h3>
        <p className="mt-1 text-[13px] font-medium text-[var(--color-fg-muted)]">{copy.category}</p>
        <p className="mt-3 text-[16px] leading-relaxed text-[var(--color-fg)] md:mt-5 md:text-lg">{copy.tagline}</p>

        {copy.features.length > 0 && (
          <ul className="mt-4 flex flex-col gap-2 md:mt-6 md:gap-2.5">
            {copy.features.map((feature) => (
              <li key={feature} className="flex items-start gap-2.5 text-[14px] leading-snug text-[var(--color-fg)] md:text-[15px]">
                <span aria-hidden className="mt-px shrink-0 font-bold text-[var(--color-accent)]">✓</span>
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        )}

        <a
          href={product.href}
          target="_blank"
          rel="noopener noreferrer"
          data-form-actions
          className="group mt-6 inline-flex h-12 w-fit items-center gap-2 self-end rounded-full bg-[var(--color-primary)] px-6 text-[15px] font-semibold text-white transition-[background-color,transform] duration-150 hover:-translate-y-px hover:bg-[#0c3f30] active:scale-[0.98] md:mt-auto lg:self-start"
        >
          {cta}
          <span className="sr-only">{ctaAria}</span>
          <span aria-hidden className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span>
        </a>
      </div>

      <div className="order-1 bg-[var(--color-bg-soft)] p-3 md:p-6 lg:order-2 lg:flex lg:items-center lg:p-10">
        <div className="w-full overflow-hidden rounded-xl bg-white shadow-[0_18px_40px_-18px_rgb(15_76_58/0.35)] ring-1 ring-black/5 md:rounded-2xl">
          <div aria-hidden className="flex items-center gap-1.5 border-b border-[var(--color-border)] bg-[#f4f6f2] px-3 py-2 md:px-4 md:py-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#e5e7e2]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#e5e7e2]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#e5e7e2]" />
            <span className="ml-3 truncate rounded-full bg-white px-3 py-0.5 font-mono text-[11px] text-[var(--color-fg-muted)]">{host}</span>
          </div>
          <div className="relative aspect-[16/10] overflow-hidden">
            {product.screenshotSrc && (
              <ResponsiveImage
                src={product.screenshotSrc}
                alt={`${copy.name}: ${copy.tagline}`}
                fill
                unoptimized
                sizes={PANEL_IMAGE_SIZES}
                className="object-cover object-top"
              />
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
