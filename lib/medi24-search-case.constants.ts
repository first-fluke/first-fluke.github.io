import type { SearchMetricId } from "@/lib/i18n/i18n.types";

/**
 * Search-visibility figures published on https://medi-24.com in the section
 * "메디24 도입 후 검색 노출 변화", measured on a clinic website that adopted
 * Medi24. Copied unchanged from the Medi24 landing page source
 * (dahaejo `apps/medi24-web/src/features/landing/components/
 * landing-case-study.constants.ts`, origin/main c5724973c4) and checked against
 * the live page on 2026-12-12.
 *
 * medi-24.com shows them only while the source clinic's showcase consent
 * holds: when they are removed there, remove them here too.
 */
export interface SearchCaseMetric {
  key: SearchMetricId;
  first: number;
  last: number;
  /** Percent increase as medi-24.com states it. */
  increase: number;
  unit: "count" | "percent";
  elapsed: "eightWeeks" | "threeWeeks";
}

export const MEDI24_SEARCH_CASE_URL = "https://medi-24.com";

export const MEDI24_SEARCH_CASE_METRICS: readonly SearchCaseMetric[] = [
  { key: "googleViews", first: 18, last: 82, increase: 356, unit: "count", elapsed: "eightWeeks" },
  { key: "googleShare", first: 13.5, last: 21.5, increase: 59, unit: "percent", elapsed: "eightWeeks" },
  { key: "chatgptRequests", first: 77, last: 146, increase: 90, unit: "count", elapsed: "threeWeeks" },
  { key: "chatgptAnswers", first: 7, last: 16, increase: 129, unit: "count", elapsed: "threeWeeks" },
];
