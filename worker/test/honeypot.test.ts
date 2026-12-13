import { readFileSync } from "node:fs";
import { crc32 as zlibCrc32 } from "node:zlib";
import { describe, expect, it } from "vitest";
import { buildSecurityCard, clientContext, escapeMd, type ClientContext } from "../src/honeypot/alerts";
import { credentialText, findCanaries, mintCanary } from "../src/honeypot/canary";
import { ipTag } from "../src/honeypot/crypto";
import { buildZip, crc32, DECOYS, matchDecoy } from "../src/honeypot/decoys";
import type { HpDecision } from "../src/honeypot/ledger";
import {
  challengeBody, displaySteps, jobOrigin, meetsDifficulty, mintJob, mintToken, parseJobPath, partialResult,
  formatRate, observedRate, pickDifficulty, POW_PARAM, powConfig, progressFor, stepName, ttlFor, verifySolve,
} from "../src/honeypot/pow";
import { heldNow, hold, MAX_HELD, summarizeBody, tarpitMs } from "../src/honeypot/shared";
import { solve } from "./support";

const env = { SUPPORT_INGEST_SECRET: "unit-secret" };

describe("decoy matching", () => {
  it.each(["/.env", "/.env.production", "/.git/config", "/WP-LOGIN.PHP", "/wp-admin/", "/backup.zip",
    "/db.sql", "/config.json", "/openapi.json", "/docs", "/api/v1/users", "/admin", "/phpmyadmin/"])(
    "treats %s as a decoy", (path) => {
      expect(matchDecoy(path)).not.toBeNull();
    },
  );

  it.each(["/", "/en", "/ko/privacy", "/_next/static/chunk.js", "/favicon.png", "/team/a.webp"])(
    "leaves the real path %s alone", (path) => {
      expect(matchDecoy(path)).toBeNull();
    },
  );
});

describe("firstfluke.com routes", () => {
  const toml = readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8");
  const patterns = [...toml.matchAll(/pattern = "([^"]+)"/g)].map((m) => m[1]);

  it("routes only decoy paths, on both hosts, for every decoy", () => {
    for (const host of ["firstfluke.com", "www.firstfluke.com"]) {
      const paths = patterns.filter((p) => p.startsWith(`${host}/`)).map((p) => p.slice(host.length).replace(/\*$/, ""));
      expect(paths.length).toBe(DECOYS.length);
      for (const path of paths) expect(matchDecoy(path)).not.toBeNull();
      for (const decoy of DECOYS) expect(paths.some((p) => matchDecoy(p)?.kind === decoy.kind)).toBe(true);
    }
    expect(patterns.every((p) => !p.endsWith("/*") || p.includes("/.git/"))).toBe(true);
  });
});

describe("canaries", () => {
  it("verifies minted canaries, rejects forged ones and points back to the origin IP", async () => {
    const tag = await ipTag(env, "203.0.113.9");
    const key = await mintCanary(env, "ffk_live", tag);
    const pw = await mintCanary(env, "cn", tag);
    expect(key).toMatch(/^ffk_live_[0-9a-f]{24}_[0-9a-f]{12}$/);
    const forged = key.slice(0, -1) + (key.endsWith("0") ? "1" : "0");
    const found = await findCanaries(env, `x-api-key: ${key}\npassword=${pw}\n${forged}`);
    expect(found.map((f) => f.token)).toEqual([key, pw]);
    expect(found[0].originTag).toBe(tag);
    expect(await findCanaries({ SUPPORT_INGEST_SECRET: "other" }, key)).toEqual([]);
  });

  it("reads keys presented through HTTP Basic auth", async () => {
    const headers = new Headers({ Authorization: `Basic ${btoa("deploy:ffk_live_abc")}` });
    expect(credentialText(headers)).toContain("deploy:ffk_live_abc");
  });
});

describe("proof-of-work ladder", () => {
  const cfg = powConfig({});

  it("defaults to 20 → 28 bits, reads overrides, and ignores junk", () => {
    expect(cfg.ladder).toEqual([20, 22, 24, 26, 28]);
    expect(cfg.waits[0]).toBe(5);
    expect(cfg).toMatchObject({ targets: [60, 300, 1_200, 3_600, 10_800], maxBits: 40, nativeHps: 42_000_000 });
    expect(powConfig({
      HONEYPOT_POW_LADDER: "18, 21,x,60", HONEYPOT_POW_WAITS: "2,4", HONEYPOT_POW_TARGETS: "30,0,90",
      HONEYPOT_POW_MAX_BITS: "20", HONEYPOT_POW_NATIVE_HPS: "0",
    })).toEqual({ ladder: [18, 20], waits: [2, 4], targets: [30, 90], maxBits: 20, nativeHps: 0 });
    expect(powConfig({ HONEYPOT_POW_MAX_BITS: "99" }).maxBits).toBe(40);
  });

  it("sizes each step to its target time from the measured hash rate", () => {
    const at42 = (step: number) => pickDifficulty(cfg, step, 42_000_000).diff;
    expect([at42(0), at42(1), at42(2), at42(3), at42(4), at42(9)]).toEqual([31, 34, 36, 37, 39, 39]);
    expect(pickDifficulty(cfg, 0, 42_000_000)).toMatchObject({ targetS: 60, basis: "measured" });
    // No measurement: the ladder is the floor; a slow browser keeps the floor too.
    expect(pickDifficulty(cfg, 0, 0)).toEqual({ diff: 20, targetS: 60, basis: "ladder" });
    expect(pickDifficulty(cfg, 0, 10_000).diff).toBe(20);
    // Never below the chain's previous step, never above the cap.
    expect(pickDifficulty(cfg, 0, 10_000, 33).diff).toBe(33);
    expect(pickDifficulty(cfg, 4, 1e12).diff).toBe(40);
  });

  it("measures rate as expected work over real time and formats it", () => {
    expect(observedRate(28, 6_400)).toBe(41_943_040);
    expect(formatRate(41_943_040)).toBe("41.9 MH/s");
    expect(formatRate(1_024)).toBe("1.0 kH/s");
    expect(formatRate(0)).toBe("미측정");
  });

  it("checks difficulty at bit level", () => {
    expect(meetsDifficulty(Uint8Array.from([0, 0, 0x0f, 0xff]), 20)).toBe(true);
    expect(meetsDifficulty(Uint8Array.from([0, 0, 0x1f, 0xff]), 20)).toBe(false);
    expect(meetsDifficulty(Uint8Array.from([0, 0, 0, 0x7f]), 25)).toBe(true);
  });

  it("never finishes: progress parks at 99% and one more step is always left", () => {
    expect(progressFor(cfg, 0)).toBeLessThan(progressFor(cfg, 4));
    expect(progressFor(cfg, 4)).toBeLessThan(99);
    expect(progressFor(cfg, 5)).toBe(99);
    expect(progressFor(cfg, 40)).toBe(99);
    expect(displaySteps(cfg, 40)).toBe(42);
    expect(stepName(cfg, 1)).toBe("export");
    expect(stepName(cfg, 6)).toBe("integrity-check-2");
    const body = challengeBody(cfg, { job: "job_x", step: 9, diff: 28, token: "t", submitPath: "/admin/_job/job_x/z", expiresAt: 0 });
    expect(body).toMatchObject({ progress: 99, remaining_steps: 2, difficulty_bits: 28 });
    expect(String(body.message)).toContain("integrity verification");
    // Twice the target time, between 10 minutes and 24 hours.
    expect(ttlFor(60)).toBe(10 * 60_000);
    expect(ttlFor(3_600)).toBe(2 * 3_600_000);
    expect(ttlFor(86_400)).toBe(24 * 3_600_000);
  });

  it("verifies a solve with one hash, bound to path, IP, expiry and difficulty", async () => {
    const tag = await ipTag(env, "198.51.100.1");
    const now = Date.UTC(2026, 11, 14);
    const job = await mintJob(env, tag);
    const path = `/admin/_job/${job}/verify`;
    const token = await mintToken(env, { y: "c", p: path, t: tag, j: job, k: 0, d: 10, i: now, e: now + 60_000, o: [0, 0, 1] });
    const nonce = solve(token, 10);
    const url = (p: string, n = nonce) => new URL(`https://firstfluke.com${p}?${POW_PARAM}=${token}~${n}~850`);

    expect(await verifySolve(env, url(path), tag, now + 4_000))
      .toMatchObject({ status: "ok", nonce, clientMs: 850, elapsedMs: 4_000 });
    expect(await verifySolve(env, url("/admin/_job/x/verify"), tag, now)).toMatchObject({ reason: "path" });
    expect(await verifySolve(env, url(path), "0".repeat(16), now)).toMatchObject({ reason: "ip" });
    expect(await verifySolve(env, url(path), tag, now + 61_000)).toMatchObject({ reason: "expired" });
    const forged = token.replace(/.$/, (c) => (c === "0" ? "1" : "0"));
    const bad = await verifySolve(env, new URL(`https://firstfluke.com${path}?${POW_PARAM}=${forged}~${nonce}~1`), tag, now);
    expect(bad).toMatchObject({ status: "invalid", reason: "signature" });
    expect(parseJobPath("/admin", path)).toEqual({ job, leaf: "verify" });
    expect(await jobOrigin(env, job)).toBe(tag);
  });

  it("derives fake partial output from the job seed (no real data)", () => {
    const a = partialResult("job_0123abcd" + "0".repeat(16) + "_" + "0".repeat(12), 2, 40);
    const b = partialResult("job_0123abcd" + "0".repeat(16) + "_" + "0".repeat(12), 2, 40);
    expect(a).toEqual(b);
    expect((a.preview as unknown[]).length).toBe(3);
    expect(Number(a.records_ready)).toBeLessThan(Number(a.records_total));
  });
});

describe("fake backup archive", () => {
  it("is a valid stored zip with correct CRCs", () => {
    const zip = buildZip([{ name: "a/.env", data: "KEY=1\n" }, { name: "a/db.sql", data: "-- dump\n" }]);
    const view = new DataView(zip.buffer);
    const end = zip.length - 22;
    expect(view.getUint32(end, true)).toBe(0x06054b50);
    expect(view.getUint16(end + 10, true)).toBe(2);
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    const data = new TextEncoder().encode("KEY=1\n");
    expect(view.getUint32(14, true)).toBe(zlibCrc32(data));
    expect(crc32(data)).toBe(zlibCrc32(data));
    expect(new TextDecoder().decode(zip.slice(30 + 6, 30 + 6 + data.length))).toBe("KEY=1\n");
  });
});

describe("security card", () => {
  const ctx: ClientContext = {
    ip: "203.0.113.7", method: "GET", path: "/.env", ua: "curl/8.4 `@everyone`",
    hints: ["lang: en-US"], claimedForward: "10.0.0.1", country: "NL", city: "Amsterdam",
    asn: "14061", asOrg: "DigitalOcean", colo: "AMS", protocol: "HTTP/2 · TLSv1.3",
  };
  const decision: HpDecision = {
    firstSeen: true, score: 120, hits: 4, blocked: true, blockedUntil: Date.UTC(2026, 11, 14, 2),
    newlyBlocked: true, alert: true, suppressed: 3, recentPaths: ["GET /.env", "GET /db.sql"], uaCount: 1, fakeSubmits: 0,
  };

  it("carries network, fingerprint, reasons and unblock steps without mentions", () => {
    const card = buildSecurityCard(ctx, {
      title: "차단 시작 · 미끼 적중 /.env", severity: "block", reasons: ["decoy:env"],
      inputs: ["pwd=****(7자)"], canary: "ffk_live_x", requestId: "req-1",
    }, decision, Date.UTC(2026, 11, 13, 16, 0, 0));
    const text = JSON.stringify(card);
    expect(card.content).toContain("`203.0.113.7`");
    expect(card.content).toContain("[차단]");
    expect(card.content).toContain("직전 3건 생략");
    for (const piece of ["처음 보는 IP", "AS14061", "DigitalOcean", "위조 헤더", "decoy:env", "HONEYPOT_ALLOW_IPS",
      "ip.src in {203.0.113.7}", "2026-12-14 01:00:00 KST", "ffk_live_x", "pwd=****(7자)"]) {
      expect(text).toContain(piece);
    }
    expect(text).not.toContain("`@everyone`");
    expect(card.allowed_mentions).toEqual({ parse: [] });
  });

  it("reports only forwarded addresses the client added, not the one Cloudflare appends", () => {
    const url = new URL("https://firstfluke.com/.env");
    const plain = new Request(url, { headers: { "CF-Connecting-IP": "203.0.113.7", "X-Forwarded-For": "203.0.113.7" } });
    expect(clientContext(plain, url).claimedForward).toBeNull();
    const spoofed = new Request(url, {
      headers: { "CF-Connecting-IP": "203.0.113.7", "X-Forwarded-For": "10.0.0.1, 203.0.113.7" },
    });
    expect(clientContext(spoofed, url).claimedForward).toBe("10.0.0.1");
  });

  it("escapes Discord markdown in attacker-controlled text", () => {
    expect(escapeMd("**bold** _x_ [link](http://a)")).toBe("\\*\\*bold\\*\\* \\_x\\_ \\[link\\]\\(http://a\\)");
  });
});

describe("shared helpers", () => {
  it("masks secret-looking fields in decoy form posts", () => {
    expect(summarizeBody("log=admin&pwd=hunter2", "application/x-www-form-urlencoded"))
      .toEqual(["log=admin", "pwd=****(7자)"]);
  });

  it("holds at most MAX_HELD connections at once and releases the rest immediately", async () => {
    const holds = Array.from({ length: MAX_HELD + 6 }, () => hold(30));
    expect(heldNow()).toBe(MAX_HELD);
    const results = await Promise.all(holds);
    expect(results.filter(Boolean)).toHaveLength(MAX_HELD);
    expect(heldNow()).toBe(0);
  });

  it("disables the tarpit when the max is 0", () => {
    expect(tarpitMs({ HONEYPOT_TARPIT_MAX_MS: "0" }, 500)).toBe(0);
    expect(tarpitMs({}, null)).toBeLessThanOrEqual(8000);
  });
});
