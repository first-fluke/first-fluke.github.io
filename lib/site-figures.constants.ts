import type { FigureId } from "@/lib/i18n/i18n.types";
import { MEDI24_SEARCH_CASE_METRICS } from "@/lib/medi24-search-case.constants";
import { OMA_REPO_URL } from "@/lib/oma-content";
import { SOLUTIONS } from "@/lib/solutions";

/**
 * Figures for the numbers section. Every value comes from a public source
 * named in its label; update the value and the date in the dictionaries
 * together.
 *
 * - products: the live products in `SOLUTIONS`.
 * - stars: GitHub REST API `repos/first-fluke/oh-my-agent`
 *   `stargazers_count`, read 2026-12-12.
 * - downloads: npm `api.npmjs.org/downloads/point/2026-01-01:2026-12-11/oh-my-agent`,
 *   read 2026-12-12.
 * - searchCase: the first Medi24 search-visibility metric (medi-24.com).
 */
export interface SiteFigure {
  id: FigureId;
  /** Number the counter rolls to. */
  value: number;
  prefix?: string;
  suffix?: string;
  /** Where the source line links. */
  href: string;
  external: boolean;
}

const googleViews = MEDI24_SEARCH_CASE_METRICS[0];

export const SITE_FIGURES: readonly SiteFigure[] = [
  { id: "products", value: SOLUTIONS.length, href: "#solutions", external: false },
  { id: "stars", value: 1506, href: OMA_REPO_URL, external: true },
  {
    id: "downloads",
    value: 157681,
    href: "https://www.npmjs.com/package/oh-my-agent",
    external: true,
  },
  {
    id: "searchCase",
    value: googleViews.increase,
    prefix: "+",
    suffix: "%",
    href: "#search-case",
    external: false,
  },
];
