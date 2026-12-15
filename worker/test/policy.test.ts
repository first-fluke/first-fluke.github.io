import { afterEach, describe, expect, it } from "vitest";
import { IMMEDIATE_COOLDOWN_MS } from "../src/honeypot/ledger";
import {
  classifyAlert,
  DEFAULT_SURGE_UNIQUE_IPS,
  DEFAULT_SURGE_WINDOW_SECONDS,
  resetImmediateCooldowns,
  shouldSendImmediateAlert,
  surgeConfig,
} from "../src/honeypot/policy";

describe("alert classification policy", () => {
  const tagA = "aaaaaaaaaaaaaaaa";
  const tagB = "bbbbbbbbbbbbbbbb";

  it("fires immediately when a fake operational key (ffk_live_*) is reused from the same or another IP", () => {
    expect(
      classifyAlert({
        category: "canary_reuse",
        canaries: [{ token: "ffk_live_aaa", originTag: tagA }],
        currentIpTag: tagA,
      }),
    ).toEqual({ immediate: true, reason: "fake_key_reuse" });

    expect(
      classifyAlert({
        category: "canary_reuse",
        canaries: [{ token: "ffk_live_aaa", originTag: tagA }],
        currentIpTag: tagB,
      }),
    ).toEqual({ immediate: true, reason: "fake_key_reuse" });
  });

  it("fires immediately when a generic canary (cn_*) is replayed from a different IP, but digests same-IP reuse", () => {
    expect(
      classifyAlert({
        category: "canary_reuse",
        canaries: [{ token: "cn_aaa", originTag: tagA }],
        currentIpTag: tagB,
      }),
    ).toEqual({ immediate: true, reason: "canary_cross_ip" });

    expect(
      classifyAlert({
        category: "canary_reuse",
        canaries: [{ token: "cn_aaa", originTag: tagA }],
        currentIpTag: tagA,
      }),
    ).toEqual({ immediate: false, reason: null });
  });

  it("fires immediately when PoW is solved", () => {
    expect(
      classifyAlert({ category: "pow", currentIpTag: tagA, powSolved: true }),
    ).toEqual({ immediate: true, reason: "pow_solved" });

    expect(
      classifyAlert({ category: "pow", currentIpTag: tagA }),
    ).toEqual({ immediate: true, reason: "pow_solved" });
  });

  it("fires immediately only when a blocked actor attempts signup or payment", () => {
    expect(
      classifyAlert({
        category: "decoy",
        currentIpTag: tagA,
        blocked: true,
        sensitiveAction: "signup",
      }),
    ).toEqual({ immediate: true, reason: "blocked_sensitive_action" });

    expect(
      classifyAlert({
        category: "decoy",
        currentIpTag: tagA,
        blocked: true,
        sensitiveAction: "payment",
      }),
    ).toEqual({ immediate: true, reason: "blocked_sensitive_action" });

    expect(
      classifyAlert({
        category: "decoy",
        currentIpTag: tagA,
        blocked: false,
        sensitiveAction: "signup",
      }),
    ).toEqual({ immediate: false, reason: null });
  });

  it("routes routine decoy hits, credentials, auto-blocks, blocked repeats, and contact fake-accepts to the daily digest", () => {
    for (const category of ["decoy", "credential", "fake_submit"] as const) {
      expect(
        classifyAlert({ category, currentIpTag: tagA, blocked: false }),
      ).toEqual({ immediate: false, reason: null });
      expect(
        classifyAlert({ category, currentIpTag: tagA, blocked: true }),
      ).toEqual({ immediate: false, reason: null });
    }
  });
});

describe("surgeConfig", () => {
  it("uses defaults (50 unique IPs in 600s) and honors valid overrides", () => {
    expect(surgeConfig({})).toEqual({
      uniqueIps: DEFAULT_SURGE_UNIQUE_IPS,
      windowMs: DEFAULT_SURGE_WINDOW_SECONDS * 1000,
    });
    expect(
      surgeConfig({ HONEYPOT_SURGE_UNIQUE_IPS: "25", HONEYPOT_SURGE_WINDOW_SECONDS: "300" }),
    ).toEqual({ uniqueIps: 25, windowMs: 300_000 });
    expect(surgeConfig({ HONEYPOT_SURGE_UNIQUE_IPS: "0" }).uniqueIps).toBe(0);
  });

  it("falls back to defaults on invalid or out-of-range values", () => {
    expect(
      surgeConfig({ HONEYPOT_SURGE_UNIQUE_IPS: "-5", HONEYPOT_SURGE_WINDOW_SECONDS: "10" }),
    ).toEqual({ uniqueIps: 50, windowMs: 600_000 });
    expect(
      surgeConfig({ HONEYPOT_SURGE_UNIQUE_IPS: "abc", HONEYPOT_SURGE_WINDOW_SECONDS: "99999" }),
    ).toEqual({ uniqueIps: 50, windowMs: 600_000 });
  });
});

describe("shouldSendImmediateAlert fallback throttling", () => {
  afterEach(() => resetImmediateCooldowns());

  it("enforces the 15s cooldown when decision is null (burst-denied or ledger failure)", () => {
    const route = { immediate: true, reason: "fake_key_reuse" as const };
    const t0 = 1_700_000_000_000;
    expect(shouldSendImmediateAlert(route, null, "tag_1", "canary_reuse", t0)).toBe(true);
    for (let i = 1; i < 10; i++) {
      expect(shouldSendImmediateAlert(route, null, "tag_1", "canary_reuse", t0 + i * 1_000)).toBe(false);
    }
    expect(
      shouldSendImmediateAlert(route, null, "tag_1", "canary_reuse", t0 + IMMEDIATE_COOLDOWN_MS),
    ).toBe(true);
  });
});
