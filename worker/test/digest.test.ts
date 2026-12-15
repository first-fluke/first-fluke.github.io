import { describe, expect, it } from "vitest";
import { buildDailyDigestCard, buildSurgeCard, type ClientContext } from "../src/honeypot/alerts";
import {
  CLAIM_LEASE_MS,
  claimDailyDigest,
  DIGEST_RETENTION_DAYS,
  geoKey,
  incrementBounded,
  kstDay,
  kstParts,
  MAX_SEEN_TAGS,
  markDailyDigestSent,
  markSurgeAlertFailed,
  markSurgeAlertSent,
  previousKstDay,
  pruneDigest,
  recordDigestEvent,
  releaseDailyDigest,
  SURGE_RETRY_BACKOFF_MS,
  topEntries,
  type DigestEvent,
} from "../src/honeypot/digest";
import { memoryStorage } from "./support";

const ev = (over: Partial<DigestEvent> = {}): DigestEvent => ({
  ip: "203.0.113.10",
  ipTag: "tag0000000000010",
  country: "NL",
  asn: "14061",
  path: "/.env",
  category: "decoy",
  blocked: false,
  exempt: false,
  immediateSent: false,
  immediateReason: null,
  surgeThreshold: 50,
  surgeWindowMs: 600_000,
  ...over,
});

describe("KST calendar and geo helpers", () => {
  it("computes exact KST day boundaries and yesterday at 09:00 KST", () => {
    expect(kstDay(Date.UTC(2026, 11, 14, 14, 59, 59))).toBe("2026-12-14");
    expect(kstDay(Date.UTC(2026, 11, 14, 15, 0, 0))).toBe("2026-12-15");
    const morning9Kst = Date.UTC(2026, 11, 15, 0, 0, 0);
    expect(kstParts(morning9Kst)).toEqual({ day: "2026-12-15", hour: 9, minute: 0 });
    expect(previousKstDay(morning9Kst)).toBe("2026-12-14");
  });

  it("formats geo/network key from country+ASN, falling back to /24 or /48 prefix", () => {
    expect(geoKey("nl", "14061", "203.0.113.5")).toBe("NL/AS14061");
    expect(geoKey("KR", "", "203.0.113.5")).toBe("KR");
    expect(geoKey("", "AS15169", "203.0.113.5")).toBe("AS15169");
    expect(geoKey("", "", "203.0.113.5")).toBe("203.0.113.0/24");
    expect(geoKey("", "", "2001:db8:abcd:1::42")).toBe("2001:db8:abcd::/48");
    expect(geoKey("", "", "unknown")).toBe("미확인");
  });
});

describe("daily digest aggregation and claim lifecycle", () => {
  const DAY1_NOON_KST = Date.UTC(2026, 11, 14, 3, 0, 0);
  const DAY2_0900_KST = Date.UTC(2026, 11, 15, 0, 0, 0);

  it("aggregates counts, unique IPs, top 3 geo/ASN, top IPs, top paths, and immediate alerts", async () => {
    const { storage } = memoryStorage();
    await recordDigestEvent(storage, ev({ ip: "203.0.113.1", ipTag: "tag_a0000001", country: "NL", asn: "14061", path: "/.env" }), DAY1_NOON_KST);
    await recordDigestEvent(storage, ev({ ip: "203.0.113.1", ipTag: "tag_a0000001", country: "NL", asn: "14061", path: "/.env" }), DAY1_NOON_KST + 1000);
    await recordDigestEvent(storage, ev({ ip: "203.0.113.1", ipTag: "tag_a0000001", country: "NL", asn: "14061", path: "/.git/config" }), DAY1_NOON_KST + 2000);
    await recordDigestEvent(storage, ev({ ip: "198.51.100.2", ipTag: "tag_b0000002", country: "US", asn: "16509", path: "/wp-login.php", category: "credential" }), DAY1_NOON_KST + 3000);
    await recordDigestEvent(storage, ev({ ip: "192.0.2.3", ipTag: "tag_c0000003", country: "DE", asn: "24940", path: "/api/v1/users", category: "canary_reuse", immediateSent: true, immediateReason: "fake_key_reuse" }), DAY1_NOON_KST + 4000);
    await recordDigestEvent(storage, ev({ ip: "192.0.2.4", ipTag: "tag_d0000004", country: "SG", asn: "45102", path: "POST / (문의 폼)", category: "fake_submit", blocked: true }), DAY1_NOON_KST + 5000);

    const claim = await claimDailyDigest(storage, "2026-12-14", DAY2_0900_KST);
    expect(claim.send).toBe(true);
    expect(claim.summary).toMatchObject({
      day: "2026-12-14",
      totalEvents: 6,
      uniqueIps: 4,
      immediateAlerts: 1,
      immediateByReason: { fake_key_reuse: 1 },
      topGeo: [
        { key: "NL/AS14061", count: 3 },
        { key: "DE/AS24940", count: 1 },
        { key: "SG/AS45102", count: 1 },
      ],
      topIps: [
        { key: "203.0.113.1", count: 3 },
        { key: "192.0.2.3", count: 1 },
        { key: "192.0.2.4", count: 1 },
        { key: "198.51.100.2", count: 1 },
      ],
      topPaths: [
        { key: "/.env", count: 2 },
        { key: "/.git/config", count: 1 },
        { key: "/api/v1/users", count: 1 },
        { key: "/wp-login.php", count: 1 },
        { key: "POST / (문의 폼)", count: 1 },
      ],
    });
  });

  it("enforces transactional claim/release/mark-sent idempotency and supports 0-event quiet days", async () => {
    const { storage } = memoryStorage();
    const first = await claimDailyDigest(storage, "2026-12-14", DAY2_0900_KST);
    expect(first).toMatchObject({ send: true, reason: "claimed" });
    expect(first.summary.totalEvents).toBe(0);
    expect(first.summary.uniqueIps).toBe(0);

    // Concurrent claim within the 60s lease is rejected.
    const dup = await claimDailyDigest(storage, "2026-12-14", DAY2_0900_KST + 1_000);
    expect(dup).toMatchObject({ send: false, reason: "in_flight" });

    // Releasing on transient webhook error allows retry.
    await releaseDailyDigest(storage, "2026-12-14", DAY2_0900_KST + 2_000);
    const retry = await claimDailyDigest(storage, "2026-12-14", DAY2_0900_KST + 3_000);
    expect(retry).toMatchObject({ send: true, reason: "claimed" });

    // Expired lease also allows retry.
    const afterLease = await claimDailyDigest(storage, "2026-12-14", DAY2_0900_KST + 3_000 + CLAIM_LEASE_MS + 1);
    expect(afterLease).toMatchObject({ send: true, reason: "claimed" });

    // Once marked sent, it never sends again.
    await markDailyDigestSent(storage, "2026-12-14", DAY2_0900_KST + 4_000);
    const again = await claimDailyDigest(storage, "2026-12-14", DAY2_0900_KST + 300_000);
    expect(again).toMatchObject({ send: false, reason: "already_sent" });
  });

  it("prunes buckets older than DIGEST_RETENTION_DAYS", async () => {
    const { storage, data } = memoryStorage();
    await recordDigestEvent(storage, ev(), DAY1_NOON_KST);
    expect(data.has("digest:days")).toBe(true);
    await pruneDigest(storage, DAY1_NOON_KST + (DIGEST_RETENTION_DAYS + 2) * 24 * 3_600_000);
    expect(data.has("digest:days")).toBe(false);
    expect(data.has("digest:surge")).toBe(false);
  });

  it("caps unique IP count as a truthful lower bound instead of inflating on repeat overflow hits", async () => {
    const { storage, data } = memoryStorage();
    // Seed a full seenTags bucket at MAX_SEEN_TAGS without looping 2,000 transactions.
    const fullTags = Array.from({ length: MAX_SEEN_TAGS }, (_, i) => i.toString(16).padStart(8, "0"));
    data.set("digest:days", {
      "2026-12-14": {
        day: "2026-12-14",
        totalEvents: MAX_SEEN_TAGS,
        exemptEvents: 0,
        blockedEvents: 0,
        immediateAlerts: 0,
        immediateByReason: {},
        categories: { decoy: MAX_SEEN_TAGS },
        ipCounts: {},
        seenTags: fullTags,
        uniqueIpsCapped: false,
        geoCounts: {},
        pathCounts: {},
      },
    });

    // 25 repeat hits from one overflow IP must NOT add 25 to uniqueIps.
    for (let i = 0; i < 25; i++) {
      await recordDigestEvent(
        storage,
        ev({ ip: "198.51.100.250", ipTag: "ffffffff00000001", surgeThreshold: 0 }),
        DAY1_NOON_KST + i,
      );
    }

    const claim = await claimDailyDigest(storage, "2026-12-14", DAY2_0900_KST);
    expect(claim.summary.totalEvents).toBe(MAX_SEEN_TAGS + 25);
    expect(claim.summary.uniqueIps).toBe(MAX_SEEN_TAGS);
    expect(claim.summary.uniqueIpsCapped).toBe(true);

    const card = buildDailyDigestCard(claim.summary, DAY2_0900_KST);
    expect(card.content).toContain(`IP ${MAX_SEEN_TAGS}+개`);
  });

  it("tracks new heavy hitters even after a counter map reaches capacity with counts >= 2", () => {
    const counts: Record<string, number> = {};
    for (let i = 0; i < 10; i++) {
      incrementBounded(counts, `203.0.113.${i}`, 10);
      incrementBounded(counts, `203.0.113.${i}`, 10);
    }
    for (let i = 0; i < 50; i++) {
      incrementBounded(counts, "198.51.100.99", 10);
    }
    expect(Object.keys(counts).length).toBeLessThanOrEqual(10);
    expect(topEntries(counts, 1)[0].key).toBe("198.51.100.99");
  });
});

describe("mass-scan surge detector", () => {
  const T0 = Date.UTC(2026, 11, 14, 4, 0, 0);
  const WINDOW = 600_000;

  it("fires once when unique IPs exceed threshold, stays silent during the wave, and resets after cooldown", async () => {
    const { storage } = memoryStorage();
    const hit = (i: number, now: number) =>
      recordDigestEvent(
        storage,
        ev({
          ip: `203.0.113.${i}`,
          ipTag: `tag_${String(i).padStart(12, "0")}`,
          surgeThreshold: 3,
          surgeWindowMs: WINDOW,
        }),
        now,
      );

    // 3 unique IPs: at threshold (not exceeding) → no surge.
    expect((await hit(1, T0)).surgeStarted).toBe(false);
    expect((await hit(2, T0 + 1_000)).surgeStarted).toBe(false);
    expect((await hit(3, T0 + 2_000)).surgeStarted).toBe(false);
    // Repeat from an existing IP still does not exceed 3 unique IPs.
    expect((await hit(1, T0 + 3_000)).surgeStarted).toBe(false);

    // 4th unique IP (> 3) → triggers ONCE, then delivery is confirmed.
    const triggered = await hit(4, T0 + 4_000);
    expect(triggered).toMatchObject({ surgeStarted: true, surgeUniqueIps: 4, surgeThreshold: 3 });
    expect(triggered.sampleIps).toContain("203.0.113.4");
    await markSurgeAlertSent(storage, triggered.day, T0 + 4_000);

    // 5th and 6th unique IPs while wave is active → suppressed.
    expect((await hit(5, T0 + 5_000)).surgeStarted).toBe(false);
    expect((await hit(6, T0 + 6_000)).surgeStarted).toBe(false);

    // Hysteresis: after old entries age out leaving 2 active (> floor(3/2)=1), wave stays active.
    expect((await hit(7, T0 + WINDOW + 4_500)).surgeStarted).toBe(false); // 5, 6, 7 active
    expect((await hit(8, T0 + WINDOW + 4_600)).surgeStarted).toBe(false); // 5, 6, 7, 8 active

    // After full cooldown (active drops <= 1), wave resets and a fresh wave triggers once.
    const T_NEXT = T0 + 3 * WINDOW;
    expect((await hit(101, T_NEXT)).surgeStarted).toBe(false);
    expect((await hit(102, T_NEXT + 1_000)).surgeStarted).toBe(false);
    expect((await hit(103, T_NEXT + 2_000)).surgeStarted).toBe(false);
    expect((await hit(104, T_NEXT + 3_000)).surgeStarted).toBe(true);
  });

  it("retries failed surge alert after backoff and counts immediateAlerts only on successful delivery", async () => {
    const { storage } = memoryStorage();
    const hit = (i: number, now: number) =>
      recordDigestEvent(
        storage,
        ev({
          ip: `203.0.113.${i}`,
          ipTag: `retry_tag_${i}`,
          surgeThreshold: 1,
          surgeWindowMs: WINDOW,
        }),
        now,
      );

    expect((await hit(1, T0)).surgeStarted).toBe(false);
    const first = await hit(2, T0 + 1_000);
    expect(first.surgeStarted).toBe(true);

    // Delivery failed: immediateAlerts must stay 0, and hits within backoff do not spam.
    await markSurgeAlertFailed(storage, T0 + 1_000);
    expect((await hit(3, T0 + 5_000)).surgeStarted).toBe(false);
    const beforeSuccess = await claimDailyDigest(storage, first.day, T0 + 6_000);
    expect(beforeSuccess.summary.immediateAlerts).toBe(0);
    await releaseDailyDigest(storage, first.day, T0 + 6_000);

    // Past SURGE_RETRY_BACKOFF_MS while wave is still active: retries once.
    const retry = await hit(4, T0 + 1_000 + SURGE_RETRY_BACKOFF_MS + 1);
    expect(retry.surgeStarted).toBe(true);
    await markSurgeAlertSent(storage, retry.day, T0 + 1_000 + SURGE_RETRY_BACKOFF_MS + 1);

    // Once delivered, no further alerts fire during the wave and immediateAlerts is 1.
    expect((await hit(5, T0 + 1_000 + 2 * SURGE_RETRY_BACKOFF_MS)).surgeStarted).toBe(false);
    const afterSuccess = await claimDailyDigest(storage, first.day, T0 + 1_000 + 2 * SURGE_RETRY_BACKOFF_MS);
    expect(afterSuccess.summary.immediateAlerts).toBe(1);
    expect(afterSuccess.summary.immediateByReason).toEqual({ mass_scan_surge: 1 });
  });

  it("never triggers surge when disabled (threshold=0) or for exempt IPs", async () => {
    const { storage } = memoryStorage();
    for (let i = 1; i <= 5; i++) {
      const res = await recordDigestEvent(
        storage,
        ev({ ip: `198.51.100.${i}`, ipTag: `tag_${i}`, surgeThreshold: 0, surgeWindowMs: WINDOW }),
        T0 + i,
      );
      expect(res.surgeStarted).toBe(false);
    }
    for (let i = 1; i <= 5; i++) {
      const res = await recordDigestEvent(
        storage,
        ev({ ip: `198.51.100.${i}`, ipTag: `exempt_${i}`, exempt: true, surgeThreshold: 2, surgeWindowMs: WINDOW }),
        T0 + 100 + i,
      );
      expect(res.surgeStarted).toBe(false);
    }
  });

  it("computes surge topGeo from the active sliding window rather than stale earlier-day traffic", async () => {
    const { storage } = memoryStorage();
    // 1 hour earlier: heavy NL traffic (in daily bucket, outside 10-min surge window).
    const earlier = T0 - 3_600_000;
    for (let i = 0; i < 20; i++) {
      await recordDigestEvent(
        storage,
        ev({ ip: "203.0.113.1", ipTag: "nl_old_tag_1", country: "NL", asn: "14061", surgeThreshold: 3, surgeWindowMs: WINDOW }),
        earlier + i * 1_000,
      );
    }
    // Now: 4 distinct US IPs trigger the surge.
    let res = null;
    for (let i = 1; i <= 4; i++) {
      res = await recordDigestEvent(
        storage,
        ev({ ip: `198.51.100.${i}`, ipTag: `us_tag_${i}`, country: "US", asn: "16509", surgeThreshold: 3, surgeWindowMs: WINDOW }),
        T0 + i * 1_000,
      );
    }
    expect(res?.surgeStarted).toBe(true);
    expect(res?.topGeo).toEqual([{ key: "US/AS16509", count: 4 }]);
  });
});

describe("daily digest and surge Discord cards", () => {
  const NOW = Date.UTC(2026, 11, 15, 0, 0, 0);

  it("renders a quiet-day card with 0 counts so operators can distinguish quiet days from outages", () => {
    const card = buildDailyDigestCard(
      {
        day: "2026-12-14",
        totalEvents: 0,
        uniqueIps: 0,
        uniqueIpsCapped: false,
        exemptEvents: 0,
        blockedEvents: 0,
        immediateAlerts: 0,
        immediateByReason: {},
        categories: {},
        topGeo: [],
        topIps: [],
        topPaths: [],
      },
      NOW,
    );
    const text = JSON.stringify(card);
    expect(card.content).toContain("보안 일일 요약 (2026-12-14 KST)");
    expect(card.content).toContain("firstfluke 문의 폼");
    expect(card.content).toContain("어제 스캐너 0건 · IP 0개 · 국가/대역 없음 · 모두 자동 차단 · 바로 알림 0건");
    expect(text).toContain("어제 탐지 0건 (스케줄러·수집 정상 가동)");
    expect(text).toContain("신고 자료 보관");
    expect(card.allowed_mentions).toEqual({ parse: [] });
  });

  it("renders an active-day card with top 3 geo/ASN, top IPs, top paths, immediate reasons, and safe escaping", () => {
    const card = buildDailyDigestCard(
      {
        day: "2026-12-14",
        totalEvents: 12,
        uniqueIps: 5,
        uniqueIpsCapped: false,
        exemptEvents: 0,
        blockedEvents: 8,
        immediateAlerts: 2,
        immediateByReason: { fake_key_reuse: 1, pow_solved: 1 },
        categories: { decoy: 9, fake_submit: 2, pow: 1 },
        topGeo: [
          { key: "NL/AS14061", count: 7 },
          { key: "US/AS16509", count: 3 },
          { key: "DE/AS24940", count: 2 },
        ],
        topIps: [{ key: "203.0.113.7", count: 6 }],
        topPaths: [{ key: "/.env`@everyone`", count: 5 }],
      },
      NOW,
    );
    const text = JSON.stringify(card);
    expect(card.content).toContain("어제 스캐너 12건 · IP 5개");
    expect(card.content).toContain("국가/대역 상위 3: NL/AS14061(7), US/AS16509(3), DE/AS24940(2)");
    expect(card.content).toContain("모두 자동 차단 · 바로 알림 2건");
    expect(text).toContain("203.0.113.7");
    expect(text).toContain("가짜 키 재사용");
    expect(text).toContain("PoW 풀이");
    expect(text).not.toContain("`@everyone`");
    expect(card.allowed_mentions).toEqual({ parse: [] });
  });

  it("renders a mass-scan surge card with window, threshold, top bands, and sample IPs", () => {
    const ctx: ClientContext = {
      ip: "203.0.113.51",
      method: "GET",
      path: "/.env",
      ua: "python-requests/2.31",
      hints: [],
      claimedForward: null,
      country: "NL",
      city: "Amsterdam",
      asn: "14061",
      asOrg: "DigitalOcean",
      colo: "AMS",
      protocol: "HTTP/2 · TLSv1.3",
    };
    const card = buildSurgeCard(
      ctx,
      {
        day: "2026-12-14",
        surgeStarted: true,
        surgeUniqueIps: 51,
        surgeWindowMs: 600_000,
        surgeThreshold: 50,
        topGeo: [{ key: "NL/AS14061", count: 30 }],
        sampleIps: ["203.0.113.51", "203.0.113.50"],
      },
      "req-surge-1",
      NOW,
    );
    const text = JSON.stringify(card);
    expect(card.content).toContain("대량 탐색 시작");
    expect(card.content).toContain("`51`개");
    expect(card.content).toContain("임계값 50개 초과");
    expect(text).toContain("종료까지 재알림 없음");
    expect(text).toContain("NL/AS14061");
    expect(text).toContain("203.0.113.51");
    expect(card.allowed_mentions).toEqual({ parse: [] });
  });
});
