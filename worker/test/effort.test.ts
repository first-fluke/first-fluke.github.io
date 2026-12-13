import { describe, expect, it } from "vitest";
import { applyEffort, blendRate, FAST_NATIVE_HPS, MAX_OPEN, type EffortStats } from "../src/honeypot/effort";
import { headerFingerprint } from "../src/honeypot/fingerprint";
import { recordEvent, type HpEvent } from "../src/honeypot/ledger";
import { ContactLimits } from "../src/ratelimit";
import { memoryStorage } from "./support";

const T0 = Date.UTC(2026, 11, 14, 0, 0, 0);
const TOP = 4;

describe("attacker effort", () => {
  it("adds puzzle time, wait time and requests, and remembers the highest step", () => {
    let stats: EffortStats | undefined;
    const step = (delta: Parameters<typeof applyEffort>[1], at: number) => {
      const applied = applyEffort(stats, delta, at);
      stats = applied.stats;
      return applied.result;
    };
    expect(step({ phase: "issue", top: TOP }, T0)).toMatchObject({ start: 0, reqs: 1 });
    expect(step({ phase: "solve", step: 0, ms: 4_100, top: TOP }, T0 + 4_100)).toMatchObject({ powMs: 4_100, max: 1 });
    expect(step({ phase: "poll", top: TOP }, T0 + 6_000)).toMatchObject({ reqs: 3 });
    expect(step({ phase: "next", step: 1, ms: 15_000, top: TOP }, T0 + 20_000))
      .toMatchObject({ start: 1, waitMs: 15_000, reqs: 4 });
    expect(step({ phase: "solve", step: 1, ms: 61_000, top: TOP }, T0 + 81_000))
      .toMatchObject({ powMs: 65_100, solves: 2, max: 2 });

    // Coming back later (abandoned mid-ladder) starts at the highest step, never lower.
    expect(step({ phase: "issue", top: TOP }, T0 + 3_600_000)).toMatchObject({ start: 2 });
    expect(step({ phase: "issue", floor: 3, top: TOP }, T0 + 3_600_001)).toMatchObject({ start: 3, max: 3 });
    expect(step({ phase: "issue", top: TOP }, T0 + 3_600_002)).toMatchObject({ start: 3 });
  });

  it("keeps a measured hash rate that only a faster reading can raise outright", () => {
    expect(blendRate(0, 42e6)).toBe(42e6);
    expect(blendRate(42e6, 50e6)).toBe(50e6);
    expect(blendRate(42e6, 2e6)).toBe(22e6);
    expect(blendRate(42e6, 0)).toBe(42e6);

    let stats: EffortStats | undefined;
    const solve = (hps: number, at: number) => {
      const applied = applyEffort(stats, { phase: "solve", step: 0, ms: 6_000, hps, top: TOP }, at);
      stats = applied.stats;
      return applied.result;
    };
    expect(solve(150_000, T0)).toMatchObject({ hps: 150_000, fast: false });
    expect(solve(42_000_000, T0 + 1)).toMatchObject({ hps: 42_000_000, fast: true });
    // Once classified fast_native, a fingerprint stays that way.
    expect(solve(100, T0 + 2).fast).toBe(true);
    expect(FAST_NATIVE_HPS).toBeLessThan(42_000_000);
  });

  it("marks a fingerprint fast_native from a non-browser client before any solve", () => {
    const applied = applyEffort(undefined, { phase: "issue", fast: true, top: TOP }, T0);
    expect(applied.result).toMatchObject({ fast: true, hps: 0 });
  });

  it("serves the top step once too many challenges are open at once", () => {
    let stats: EffortStats | undefined;
    for (let i = 0; i < MAX_OPEN; i++) {
      const applied = applyEffort(stats, { phase: "issue", top: TOP }, T0 + i);
      stats = applied.stats;
      expect(applied.result).toMatchObject({ start: 0, capped: false });
    }
    const capped = applyEffort(stats, { phase: "issue", top: TOP }, T0 + 10);
    expect(capped.result).toMatchObject({ start: TOP, capped: true });
    expect(capped.stats.open).toHaveLength(MAX_OPEN);
  });

  it("starts a blocked IP at the top step", async () => {
    const { storage } = memoryStorage();
    const ev = (over: Partial<HpEvent>): HpEvent => ({
      ip: "203.0.113.5", category: "decoy", points: 30, path: "GET /.env", ua: "x",
      immediate: false, exempt: false, ...over,
    });
    for (let i = 0; i < 4; i++) await recordEvent(storage, ev({}), T0 + i);
    const d = await recordEvent(storage, ev({ points: 0, effort: { phase: "issue", top: TOP } }), T0 + 10);
    expect(d.blocked).toBe(true);
    expect(d.effort).toMatchObject({ start: TOP });
  });

  it("keeps fingerprint effort in its own object and prunes it after 7 days", async () => {
    const { storage, data } = memoryStorage();
    const limits = new ContactLimits({ storage } as unknown as DurableObjectState);
    const res = await limits.fetch(new Request("https://limits.internal/hp/effort", {
      method: "POST",
      body: JSON.stringify({ phase: "solve", step: 2, ms: 90_000, top: TOP }),
    }));
    expect(await res.json()).toMatchObject({ powMs: 90_000, max: 3, reqs: 1 });
    const stats = data.get("effort") as EffortStats;
    data.set("effort", { ...stats, lastAt: Date.now() - 8 * 24 * 3_600_000 });
    await limits.alarm();
    expect(data.has("effort")).toBe(false);
  });
});

describe("header fingerprint", () => {
  const req = (ip: string, ua: string, extra: Record<string, string> = {}) =>
    new Request("https://firstfluke.com/admin", {
      headers: { "CF-Connecting-IP": ip, "User-Agent": ua, Accept: "*/*", "Accept-Language": "en", ...extra },
    });

  it("stays the same across IPs and User-Agents for one tool, and differs for another", async () => {
    const a = await headerFingerprint(req("203.0.113.1", "python-requests/2.31"));
    const b = await headerFingerprint(req("198.51.100.2", "Mozilla/5.0"));
    const c = await headerFingerprint(req("203.0.113.1", "python-requests/2.31", { "X-Custom": "1" }));
    expect(a).toMatch(/^hfp_[0-9a-f]{12}$/);
    expect(b).toBe(a);
    expect(c).not.toBe(a);
  });
});
