import type { FigureId } from "@/lib/i18n/i18n.types";
import { MEDI24_SEARCH_CASE_METRICS } from "@/lib/medi24-search-case.constants";
import { OMA_REPO_URL } from "@/lib/oma-content";
import { SOLUTIONS } from "@/lib/solutions";

/**
 * Figures for the numbers section. Every value comes from a public source
 * named in its label; update the value and the date in the dictionaries
 * together.
 *
 * - founders: founders who chose First Fluke's AI solutions in 모두의 창업,
 *   the programme's own count (owner, 2026-12-12). One constant for
 *   the numbers card, its intro line and the 서비스 구축 row.
 * - products: the live products in `SOLUTIONS`.
 * - stars: GitHub REST API `repos/first-fluke/oh-my-agent`
 *   `stargazers_count`, read 2026-12-12.
 * - OMA_STARS_TOP_PERCENT: GitHub search API, 2026-12-13: 46,116 public
 *   repositories have 1,506 stars or more (`stars:>=1506 is:public`) out of
 *   371,481,408 public repositories (`is:public`), 0.0124%. The card says
 *   top 0.02% of all open source on GitHub (0.01% would not hold). Re-check
 *   it when the star count changes.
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
  /** Where the source line links; without one the source is plain text. */
  href?: string;
  /** Fills `{percent}` in the figure's `rank` line. */
  topPercent?: number;
  external: boolean;
}

export const MODOO_FOUNDERS = 300;

/** oh-my-agent's place among all public GitHub repositories, as a top percentage. */
export const OMA_STARS_TOP_PERCENT = 0.02;

const googleViews = MEDI24_SEARCH_CASE_METRICS[0];

/** The figure the numbers intro quotes next to the founders. */
export const SEARCH_CASE_INCREASE = MEDI24_SEARCH_CASE_METRICS[0].increase;

/** The first figure leads the section as its large card. */
export const SITE_FIGURES: readonly SiteFigure[] = [
  { id: "founders", value: MODOO_FOUNDERS, external: false },
  { id: "products", value: SOLUTIONS.length, href: "#solutions", external: false },
  { id: "stars", value: 1506, href: OMA_REPO_URL, external: true, topPercent: OMA_STARS_TOP_PERCENT },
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
