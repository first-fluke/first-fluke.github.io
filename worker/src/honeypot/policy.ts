// Alert routing policy for #security-alerts.
// Principle: automatic defenses (blocks, tarpits, fake responses, decoy hits,
// observation-tier events) roll up into the 09:00 KST daily digest; only
// operator-actionable events fire an immediate Discord card.

import type { FoundCanary } from "./canary";
import type { HpCategory } from "./ledger";

export const DEFAULT_SURGE_UNIQUE_IPS = 50;
export const DEFAULT_SURGE_WINDOW_SECONDS = 600;

export type SensitiveAction = "signup" | "payment";

export type ImmediateReason =
  | "fake_key_reuse"
  | "canary_cross_ip"
  | "pow_solved"
  | "blocked_sensitive_action"
  | "mass_scan_surge";

export interface AlertClassificationInput {
  category: HpCategory;
  canaries?: readonly FoundCanary[];
  currentIpTag: string;
  powSolved?: boolean;
  blocked?: boolean;
  sensitiveAction?: SensitiveAction | null;
}

export interface AlertRoute {
  immediate: boolean;
  reason: ImmediateReason | null;
}

export interface SurgeEnv {
  HONEYPOT_SURGE_UNIQUE_IPS?: string;
  HONEYPOT_SURGE_WINDOW_SECONDS?: string;
}

export interface SurgeConfig {
  // Strictly greater than `uniqueIps` distinct IPs in `windowMs` triggers a
  // single "대량 탐색 시작" card. 0 disables surge alerting.
  uniqueIps: number;
  windowMs: number;
}

function parseIntSetting(
  raw: string | undefined,
  min: number,
  max: number,
  fallback: number,
): number {
  if (raw === undefined || raw.trim() === "") return fallback;
  const n = Number(raw);
  return Number.isInteger(n) && n >= min && n <= max ? n : fallback;
}

export function surgeConfig(env: SurgeEnv): SurgeConfig {
  const uniqueIps = parseIntSetting(
    env.HONEYPOT_SURGE_UNIQUE_IPS,
    0,
    10_000,
    DEFAULT_SURGE_UNIQUE_IPS,
  );
  const windowSeconds = parseIntSetting(
    env.HONEYPOT_SURGE_WINDOW_SECONDS,
    60,
    3_600,
    DEFAULT_SURGE_WINDOW_SECONDS,
  );
  return { uniqueIps, windowMs: windowSeconds * 1000 };
}

export function classifyAlert(input: AlertClassificationInput): AlertRoute {
  const canaries = input.canaries ?? [];
  // 1. Fake operational API/deploy key captured in actual reuse.
  if (canaries.some((c) => c.token.startsWith("ffk_live_"))) {
    return { immediate: true, reason: "fake_key_reuse" };
  }
  // 2. Any canary token replayed from a different IP than the one issued to.
  if (canaries.some((c) => c.originTag !== input.currentIpTag)) {
    return { immediate: true, reason: "canary_cross_ip" };
  }
  // 3. Attacker solved a PoW ladder step.
  if (input.powSolved || input.category === "pow") {
    return { immediate: true, reason: "pow_solved" };
  }
  // 4. Already-blocked IP or fingerprint attempting signup or payment.
  if (
    input.blocked &&
    (input.sensitiveAction === "signup" || input.sensitiveAction === "payment")
  ) {
    return { immediate: true, reason: "blocked_sensitive_action" };
  }
  // Everything else (decoy scans, [관찰] cards, auto-blocks, repeat hits from
  // blocked IPs, routine contact fake-accepts) aggregates into the daily digest.
  return { immediate: false, reason: null };
}
