import { describe, expect, it } from "vitest";
import {
  BLOCK_MS,
  IMMEDIATE_COOLDOWN_MS,
  RETENTION_MS,
  checkPayload,
  peekRecord,
  recordEvent,
  type HpEvent,
} from "../src/honeypot/ledger";
import { ContactLimits } from "../src/ratelimit";
import { memoryStorage } from "./support";

const T0 = Date.UTC(2026, 11, 14, 0, 0, 0);
const event = (over: Partial<HpEvent> = {}): HpEvent => ({
  ip: "203.0.113.5",
  category: "decoy",
  points: 30,
  path: "GET /.env",
  ua: "python-requests/2.31",
  immediate: false,
  exempt: false,
  ...over,
});

describe("honeypot ledger", () => {
  it("tracks routine events without firing immediate alerts or suppressed-count noise", async () => {
    const { storage } = memoryStorage();
    const first = await recordEvent(storage, event(), T0);
    expect(first).toMatchObject({ firstSeen: true, alert: false, suppressed: 0, score: 30, hits: 1, blocked: false });

    const second = await recordEvent(storage, event({ points: 0, path: "GET /wp-login.php" }), T0 + 1_000);
    const third = await recordEvent(storage, event({ points: 0, path: "GET /admin" }), T0 + 2_000);
    expect(second).toMatchObject({ firstSeen: false, alert: false, suppressed: 0 });
    expect(third).toMatchObject({ alert: false, suppressed: 0 });
    expect(third.recentPaths).toEqual(["GET /.env", "GET /wp-login.php", "GET /admin"]);
  });

  it("sends immediate events (canary reuse, PoW) and throttles rapid repeats per category", async () => {
    const { storage } = memoryStorage();
    await recordEvent(storage, event(), T0);
    const reuse = await recordEvent(storage, event({ category: "canary_reuse", immediate: true, points: 0 }), T0 + 1_000);
    expect(reuse).toMatchObject({ alert: true, suppressed: 0 });

    const repeat = await recordEvent(storage, event({ category: "canary_reuse", immediate: true, points: 0 }), T0 + 2_000);
    expect(repeat.alert).toBe(false);

    const afterCooldown = await recordEvent(
      storage,
      event({ category: "canary_reuse", immediate: true, points: 0 }),
      T0 + 1_000 + IMMEDIATE_COOLDOWN_MS,
    );
    expect(afterCooldown).toMatchObject({ alert: true, suppressed: 1 });
  });

  it("blocks for two hours once the score reaches 100 without firing routine block alerts", async () => {
    const { storage } = memoryStorage();
    for (let i = 0; i < 3; i++) {
      expect((await recordEvent(storage, event(), T0 + i)).blocked).toBe(false);
    }
    const fourth = await recordEvent(storage, event(), T0 + 3);
    expect(fourth).toMatchObject({ blocked: true, newlyBlocked: true, alert: false, score: 120 });
    expect(fourth.blockedUntil).toBe(T0 + 3 + BLOCK_MS);

    const fifth = await recordEvent(storage, event(), T0 + 4);
    expect(fifth).toMatchObject({ blocked: true, newlyBlocked: false, alert: false });
    expect((await peekRecord(storage, T0 + 5)).blocked).toBe(true);
    expect((await peekRecord(storage, T0 + 3 + BLOCK_MS + 1)).blocked).toBe(false);
  });

  it("never scores or blocks an allowlisted IP", async () => {
    const { storage } = memoryStorage();
    for (let i = 0; i < 6; i++) {
      const d = await recordEvent(storage, event({ exempt: true }), T0 + i);
      expect(d).toMatchObject({ score: 0, blocked: false });
    }
  });

  it("decays the score by 10 points an hour and forgets the IP after 7 days", async () => {
    const { storage } = memoryStorage();
    await recordEvent(storage, event({ points: 60 }), T0);
    expect((await peekRecord(storage, T0 + 3 * 3_600_000)).score).toBe(30);
    const again = await recordEvent(storage, event(), T0 + RETENTION_MS + 1);
    expect(again).toMatchObject({ firstSeen: true, score: 30 });
  });

  it("remembers flagged payloads across IPs for 7 days", async () => {
    const { storage } = memoryStorage();
    expect(await checkPayload(storage, "abc", false, T0)).toBe(false);
    expect(await checkPayload(storage, "abc", true, T0)).toBe(false);
    expect(await checkPayload(storage, "abc", false, T0 + 1)).toBe(true);
    expect(await checkPayload(storage, "abc", false, T0 + RETENTION_MS + 1)).toBe(false);
  });

  it("is served by the ContactLimits object under /hp/ and pruned by its alarm", async () => {
    const { storage, data } = memoryStorage();
    const limits = new ContactLimits({ storage } as unknown as DurableObjectState);
    const res = await limits.fetch(new Request("https://limits.internal/hp/record", {
      method: "POST",
      body: JSON.stringify(event()),
    }));
    expect(await res.json()).toMatchObject({ firstSeen: true, score: 30 });
    const peek = await limits.fetch(new Request("https://limits.internal/hp/peek", { method: "POST", body: "{}" }));
    expect(await peek.json()).toMatchObject({ exists: true, ip: "203.0.113.5" });

    // The contact rate limiter on the same class is untouched.
    const hit = await limits.fetch(new Request("https://limits.internal/", { method: "POST", body: "iphash" }));
    expect(hit.status).toBe(204);

    const record = data.get("hp") as { lastAt: number };
    data.set("hp", { ...record, lastAt: Date.now() - RETENTION_MS - 1 });
    await limits.alarm();
    expect(data.has("hp")).toBe(false);
  });
});
