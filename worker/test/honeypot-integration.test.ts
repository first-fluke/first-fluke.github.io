/**
 * Honeypot through the real Worker entry: decoys on firstfluke.com routes
 * and the guarantee that real site visitors are untouched. Durable Objects run in memory (test/support.ts).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { collectingCtx, memoryLimits, solve } from "./support";

const INGEST_URL = "https://haejo-api.firstfluke.com/v1/support/inquiries";
const DISCORD_URL = "https://discord.test/api/webhooks/1/x";
const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

type Card = { content: string; embeds: { title: string; fields: { name: string; value: string }[] }[] };

let cards: Card[];
let ingested: Record<string, unknown>[];
let siteverifyCalls: number;
let originHits: string[];

beforeEach(() => {
  cards = [];
  ingested = [];
  siteverifyCalls = 0;
  originHits = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (url === DISCORD_URL) {
      cards.push(JSON.parse(String(init?.body)));
      return new Response(null, { status: 204 });
    }
    if (url === SITEVERIFY) {
      siteverifyCalls++;
      const token = (init?.body as URLSearchParams).get("response");
      return Response.json(token === "good-token"
        ? { success: true, "error-codes": [] }
        : { success: false, "error-codes": ["invalid-input-response"] });
    }
    if (url === INGEST_URL) {
      ingested.push(JSON.parse(String(init?.body)));
      return Response.json({ id: "row", github_issue_number: 9 }, { status: 201 });
    }
    if (url.startsWith("https://firstfluke.com/")) {
      originHits.push(url);
      return new Response("<html>site</html>", { status: 200 });
    }
    throw new Error(`unmocked fetch ${url}`);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

function setup(overrides: Record<string, unknown> = {}) {
  const limits = memoryLimits();
  const env = {
    ALLOWED_ORIGINS: "https://firstfluke.com,https://www.firstfluke.com",
    RESEND_FROM: "FIRST FLUKE <contact@mail.firstfluke.com>",
    OPS_ALERT_TO: "ops@example.com",
    INGEST_API_URL: INGEST_URL,
    SUPPORT_INGEST_SECRET: "test-ingest-secret",
    RESEND_API_KEY: "re_fake",
    TURNSTILE_SECRET_KEY: "turnstile-secret",
    SECURITY_ALERTS_DISCORD_WEBHOOK_URL: DISCORD_URL,
    HONEYPOT_TARPIT_MAX_MS: "0",
    DEAD_LETTER: { put: vi.fn(), get: vi.fn(), delete: vi.fn(), list: vi.fn() },
    RATE_LIMIT_BURST: { limit: vi.fn(async () => ({ success: true })) },
    CONTACT_LIMITS: limits.ns,
    ...overrides,
  } as unknown as Parameters<typeof worker.fetch>[1];
  const { ctx, flush } = collectingCtx();
  return { env, ctx, flush, limits };
}

function get(url: string, ip: string, headers: Record<string, string> = {}) {
  const req = new Request(url, {
    headers: { "CF-Connecting-IP": ip, "User-Agent": "python-requests/2.31", ...headers },
  });
  Object.assign(req, { cf: { country: "NL", asn: 14061, asOrganization: "DigitalOcean", colo: "AMS" } });
  return req;
}

const cardText = (card: Card) => JSON.stringify(card);

describe("decoys", () => {
  it("serves a canary .env on firstfluke.com and posts a first-seen card", async () => {
    const { env, ctx, flush } = setup();
    const res = await worker.fetch(get("https://firstfluke.com/.env", "203.0.113.7"), env, ctx);
    await flush();
    expect(res.status).toBe(200);
    const body = await res.text();
    expect(body).toMatch(/FF_API_KEY=ffk_live_[0-9a-f]{24}_[0-9a-f]{12}/);
    expect(body).toContain("FF_API_BASE=https://firstfluke.com/api/v1");
    expect(cards).toHaveLength(1);
    const text = cardText(cards[0]);
    for (const piece of ["203.0.113.7", "처음 보는 IP", "AS14061", "DigitalOcean", "python-requests", "GET /.env", "decoy:env", "ffk_live_"]) {
      expect(text).toContain(piece);
    }
  });

  it("passes every non-decoy site path straight through to GitHub Pages", async () => {
    const { env, ctx, flush, limits } = setup();
    const res = await worker.fetch(get("https://firstfluke.com/en", "203.0.113.8"), env, ctx);
    await flush();
    expect(await res.text()).toBe("<html>site</html>");
    expect(originHits).toEqual(["https://firstfluke.com/en"]);
    expect(limits.objects.size).toBe(0);
    expect(cards).toHaveLength(0);
  });

  it("blocks an IP for two hours after repeated sensitive hits", async () => {
    const { env, ctx, flush } = setup();
    const ip = "203.0.113.20";
    const statuses: number[] = [];
    for (const path of ["/.env", "/.git/config", "/db.sql", "/.env.local", "/config.json"]) {
      statuses.push((await worker.fetch(get(`https://firstfluke.com${path}`, ip), env, ctx)).status);
    }
    await flush();
    expect(statuses).toEqual([200, 200, 200, 403, 403]);
    const block = cards.find((c) => c.content.includes("[차단]"));
    expect(block?.embeds[0].title).toContain("차단 시작");
    expect(cardText(block!)).toContain("HONEYPOT_ALLOW_IPS");
  });

  it("never blocks an allowlisted IP and marks its cards", async () => {
    const { env, ctx, flush } = setup({ HONEYPOT_ALLOW_IPS: "198.51.100.9, 198.51.100.10" });
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      statuses.push((await worker.fetch(get("https://firstfluke.com/.env", "198.51.100.9"), env, ctx)).status);
    }
    await flush();
    expect(statuses.every((s) => s === 200)).toBe(true);
    expect(cards[0].content).toContain("[허용 IP]");
  });

  it("puts page decoys behind a proof-of-work wall and reports the solve", async () => {
    const { env, ctx, flush } = setup();
    const ip = "203.0.113.30";
    const wall = await worker.fetch(get("https://firstfluke.com/admin", ip), env, ctx);
    const page = await wall.text();
    expect(page).toContain("Checking your browser");
    const challenge = /const c = "([^"]+)"/.exec(page)![1];
    const nonce = solve(challenge);
    const tel = btoa(JSON.stringify({ wd: true, hc: 8, lang: "en-US", tz: "UTC", sw: 800, sh: 600, pl: "Linux" }));
    const solved = await worker.fetch(
      get(`https://firstfluke.com/admin?__ffpow=${challenge}~${nonce}~900&__fft=${tel}`, ip), env, ctx);
    await flush();
    expect(await solved.text()).toContain("Admin Console");
    const card = cards.find((c) => c.embeds[0].title.includes("PoW"));
    expect(cardText(card!)).toContain("PoW 텔레메트리");
    expect(cardText(card!)).toContain("webdriver=true");

    const forged = await worker.fetch(
      get(`https://firstfluke.com/admin?__ffpow=${challenge}~${nonce + 1}~1`, "203.0.113.31"), env, ctx);
    expect(await forged.text()).toContain("Checking your browser");
  });

  it("reports a honey key replayed from another IP with the IP it was issued to", async () => {
    const { env, ctx, flush } = setup();
    const leaked = await (await worker.fetch(get("https://firstfluke.com/.env", "203.0.113.40"), env, ctx)).text();
    const key = /FF_API_KEY=(\S+)/.exec(leaked)![1];
    const res = await worker.fetch(
      get("https://firstfluke.com/api/v1/users", "192.0.2.77", { "X-API-Key": key }), env, ctx);
    await flush();
    expect(res.status).toBe(200);
    const card = cards.find((c) => c.embeds[0].title.includes("카나리 재사용"));
    const text = cardText(card!);
    expect(text).toContain("192.0.2.77");
    expect(text).toContain("최초 발급 IP: `203.0.113.40`");
    expect(text).toContain(key);
  });

  it("catches the fake git remote's key when git retries with Basic auth", async () => {
    const { env, ctx, flush } = setup();
    const config = await (await worker.fetch(get("https://firstfluke.com/.git/config", "203.0.113.41"), env, ctx)).text();
    const key = /deploy:(ffk_live_[0-9a-f_]+)@/.exec(config)![1];
    const challenge = await worker.fetch(get("https://firstfluke.com/api/git/firstfluke/site.git/info/refs", "203.0.113.42"), env, ctx);
    expect(challenge.status).toBe(401);
    expect(challenge.headers.get("WWW-Authenticate")).toContain("Basic");
    await worker.fetch(get("https://firstfluke.com/api/git/firstfluke/site.git/info/refs", "203.0.113.42",
      { Authorization: `Basic ${btoa(`deploy:${key}`)}` }), env, ctx);
    await flush();
    expect(cards.some((c) => c.embeds[0].title.includes("카나리 재사용"))).toBe(true);
  });

  it("captures wp-login attempts with the password masked", async () => {
    const { env, ctx, flush } = setup();
    const req = new Request("https://firstfluke.com/wp-login.php", {
      method: "POST",
      headers: { "CF-Connecting-IP": "203.0.113.50", "Content-Type": "application/x-www-form-urlencoded" },
      body: "log=admin&pwd=hunter2",
    });
    const res = await worker.fetch(req, env, ctx);
    await flush();
    expect(await res.text()).toContain("incorrect");
    const text = cardText(cards[0]);
    expect(text).toContain("log=admin");
    expect(text).toContain("pwd=****(7자)");
    expect(text).not.toContain("hunter2");
  });
});
