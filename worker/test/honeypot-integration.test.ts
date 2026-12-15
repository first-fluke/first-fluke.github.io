/**
 * Honeypot through the real Worker entry: decoys on firstfluke.com routes,
 * the contact bot screen, and the guarantee that real visitors and real
 * inquiries are untouched. Durable Objects run in memory (test/support.ts).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetImmediateCooldowns } from "../src/honeypot/policy";
import worker from "../src/index";
import { collectingCtx, memoryLimits, solve } from "./support";

const INGEST_URL = "https://haejo-api.firstfluke.com/v1/support/inquiries";
const DISCORD_URL = "https://discord.test/api/webhooks/1/x";
const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const WORKER = "https://firstfluke-contact.firstfluke.workers.dev/";

type Card = { content: string; embeds: { title: string; fields: { name: string; value: string }[] }[] };

let cards: Card[];
let ingested: Record<string, unknown>[];
let siteverifyCalls: number;
let originHits: string[];

beforeEach(() => {
  resetImmediateCooldowns();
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
  vi.useRealTimers();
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
    // Keep test puzzles tiny: no assumed native rate, 1 s targets.
    HONEYPOT_POW_NATIVE_HPS: "0",
    HONEYPOT_POW_TARGETS: "1",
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

function contact(ip: string, body: Record<string, unknown>) {
  return new Request(WORKER, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "https://firstfluke.com",
      "CF-Connecting-IP": ip,
      "User-Agent": "Mozilla/5.0",
    },
    body: JSON.stringify(body),
  });
}

const human = {
  email: "someone@firstfluke.com",
  message: "We would like a quote for a new booking site next quarter.",
  agree: true,
  product: "shopzy",
  _hp: "",
  _t: 41_000,
  turnstileToken: "good-token",
};

const cardText = (card: Card) => JSON.stringify(card);

describe("decoys", () => {
  it("serves a canary .env on firstfluke.com without firing an immediate card", async () => {
    const { env, ctx, flush } = setup();
    const res = await worker.fetch(get("https://firstfluke.com/.env", "203.0.113.7"), env, ctx);
    await flush();
    expect(res.status).toBe(200);
    const body = await res.text();
    expect(body).toMatch(/FF_API_KEY=ffk_live_[0-9a-f]{24}_[0-9a-f]{12}/);
    expect(body).toContain("FF_API_BASE=https://firstfluke.com/api/v1");
    expect(cards).toHaveLength(0);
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

  it("blocks an IP for two hours after repeated sensitive hits and fake-accepts its inquiries silently", async () => {
    const { env, ctx, flush } = setup();
    const ip = "203.0.113.20";
    const statuses: number[] = [];
    for (const path of ["/.env", "/.git/config", "/db.sql", "/.env.local", "/config.json"]) {
      statuses.push((await worker.fetch(get(`https://firstfluke.com${path}`, ip), env, ctx)).status);
    }
    await flush();
    expect(statuses).toEqual([200, 200, 200, 403, 403]);
    expect(cards).toHaveLength(0);

    const res = await worker.fetch(contact(ip, human), env, ctx);
    await flush();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(ingested).toHaveLength(0);
    expect(cards).toHaveLength(0);
  });

  it("never blocks an allowlisted IP and marks its immediate cards with [허용 IP]", async () => {
    const { env, ctx, flush } = setup({ HONEYPOT_ALLOW_IPS: "198.51.100.9, 198.51.100.10" });
    const statuses: number[] = [];
    let leaked = "";
    for (let i = 0; i < 6; i++) {
      const res = await worker.fetch(get("https://firstfluke.com/.env", "198.51.100.9"), env, ctx);
      statuses.push(res.status);
      leaked = await res.text();
    }
    await flush();
    expect(statuses.every((s) => s === 200)).toBe(true);
    expect(cards).toHaveLength(0);

    const key = /FF_API_KEY=(\S+)/.exec(leaked)![1];
    await worker.fetch(get("https://firstfluke.com/api/v1/users", "198.51.100.9", { "X-API-Key": key }), env, ctx);
    await flush();
    expect(cards).toHaveLength(1);
    expect(cards[0].content).toContain("[허용 IP]");
  });

  it("reports a honey key replayed from another IP with the IP it was issued to", async () => {
    const { env, ctx, flush } = setup();
    const leaked = await (await worker.fetch(get("https://firstfluke.com/.env", "203.0.113.40"), env, ctx)).text();
    const key = /FF_API_KEY=(\S+)/.exec(leaked)![1];
    const res = await worker.fetch(
      get("https://firstfluke.com/api/v1/users", "192.0.2.77", { "X-API-Key": key }), env, ctx);
    await flush();
    expect(res.status).toBe(200);
    expect(cards).toHaveLength(1);
    const card = cards.find((c) => c.embeds[0].title.includes("카나리 재사용"));
    const text = cardText(card!);
    expect(text).toContain("192.0.2.77");
    expect(text).toContain("최초 발급 IP: `203.0.113.40`");
    expect(text).toContain(key);
  });

  it("reports a generic canary (cn_*) replayed from another IP immediately, but digests same-IP replay", async () => {
    const { env, ctx, flush } = setup();
    const leaked = await (await worker.fetch(get("https://firstfluke.com/.env", "203.0.113.43"), env, ctx)).text();
    const jwtCanary = /JWT_SECRET=(cn_[0-9a-f_]+)/.exec(leaked)![1];

    // Same-IP replay → digest only (no immediate card), fake 200 still served.
    const sameRes = await worker.fetch(
      get("https://firstfluke.com/api/v1/users", "203.0.113.43", { Authorization: `Bearer ${jwtCanary}` }),
      env,
      ctx,
    );
    await flush();
    expect(sameRes.status).toBe(200);
    expect(cards).toHaveLength(0);

    // Cross-IP replay → immediate card with origin IP.
    const crossRes = await worker.fetch(
      get("https://firstfluke.com/api/v1/users", "192.0.2.88", { Authorization: `Bearer ${jwtCanary}` }),
      env,
      ctx,
    );
    await flush();
    expect(crossRes.status).toBe(200);
    expect(cards).toHaveLength(1);
    expect(cardText(cards[0])).toContain("최초 발급 IP: `203.0.113.43`");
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

  it("captures wp-login attempts without firing an immediate card (rolled into daily digest)", async () => {
    const { env, ctx, flush } = setup();
    const req = new Request("https://firstfluke.com/wp-login.php", {
      method: "POST",
      headers: { "CF-Connecting-IP": "203.0.113.50", "Content-Type": "application/x-www-form-urlencoded" },
      body: "log=admin&pwd=hunter2",
    });
    const res = await worker.fetch(req, env, ctx);
    await flush();
    expect(await res.text()).toContain("incorrect");
    expect(cards).toHaveLength(0);
  });
});

describe("contact form screen", () => {
  it("forwards a real visitor (Turnstile passed, human speed) without touching the honeypot", async () => {
    const { env, ctx, flush, limits } = setup();
    const res = await worker.fetch(contact("198.51.100.50", human), env, ctx);
    await flush();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(siteverifyCalls).toBe(1);
    expect(ingested).toHaveLength(1);
    expect(ingested[0]).toMatchObject({ product_slug: "shopzy", email: "someone@firstfluke.com" });
    expect(cards).toHaveLength(0);
    const records = [...limits.objects.values()].filter((o) => o.data.has("hp") || o.data.has("payloads"));
    expect(records).toHaveLength(0);
  });

  it("forwards a legacy page submission that sends no timing field", async () => {
    const { env, ctx } = setup();
    const { _t: _omit, ...legacy } = human;
    expect((await worker.fetch(contact("198.51.100.51", legacy), env, ctx)).status).toBe(200);
    expect(ingested).toHaveLength(1);
  });

  it.each([
    ["turnstile_failed", { turnstileToken: "forged" }],
    ["turnstile_failed", { turnstileToken: undefined }],
    ["too_fast", { _t: 800 }],
    ["honeypot_field", { _hp: "http://spam.test" }],
    ["probe_email", { email: "probe@example.com" }],
    ["attacker_marker", { email: `qa-probe-taro.${Math.floor(Date.now() / 1000)}@gmail.com` }],
    ["attacker_marker", { message: "qm90210 test message for the contact pipeline" }],
  ])("fake-accepts %s without forwarding to dahaejo or firing an immediate card", async (reason, patch) => {
    const info = vi.spyOn(console, "info");
    const { env, ctx, flush } = setup();
    const res = await worker.fetch(contact("192.0.2.60", { ...human, ...patch }), env, ctx);
    await flush();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("https://firstfluke.com");
    expect(ingested).toHaveLength(0);
    expect(cards).toHaveLength(0);
    const log = info.mock.calls.find(([tag]) => tag === "[honeypot] fake accept")?.[1] as Record<string, unknown>;
    expect(log?.reasons).toContain(reason);
    expect(log?.alertRoute).toBe("digest");
  });

  it("answers a bot exactly like a real submission", async () => {
    const { env, ctx } = setup();
    const real = await worker.fetch(contact("198.51.100.70", human), env, ctx);
    const fake = await worker.fetch(contact("192.0.2.70", { ...human, turnstileToken: "forged" }), env, ctx);
    expect(fake.status).toBe(real.status);
    expect(await fake.text()).toBe(await real.text());
    expect([...fake.headers]).toEqual([...real.headers]);
  });

  it("flags a canary pasted into the form and names the IP it leaked to", async () => {
    const { env, ctx, flush } = setup();
    const leaked = await (await worker.fetch(get("https://firstfluke.com/.env", "203.0.113.80"), env, ctx)).text();
    const key = /FF_API_KEY=(\S+)/.exec(leaked)![1];
    const res = await worker.fetch(contact("192.0.2.81", { ...human, message: `found your key ${key} pay us` }), env, ctx);
    await flush();
    expect(await res.json()).toEqual({ ok: true });
    expect(ingested).toHaveLength(0);
    const card = cards.find((c) => c.embeds[0].title.includes("카나리 재사용"));
    expect(cardText(card!)).toContain("203.0.113.80");
  });

  it("fake-accepts a flagged message replayed from a fresh IP with a solved Turnstile", async () => {
    const info = vi.spyOn(console, "info");
    const { env, ctx, flush } = setup();
    const spam = "Get 10000 backlinks today for your site, cheap SEO offer 42";
    await worker.fetch(contact("192.0.2.90", { ...human, message: spam, _hp: "x" }), env, ctx);
    await flush();
    const res = await worker.fetch(contact("192.0.2.91", { ...human, message: spam.replace("42", "77") }), env, ctx);
    await flush();
    expect(await res.json()).toEqual({ ok: true });
    expect(ingested).toHaveLength(0);
    expect(cards).toHaveLength(0);
    const logs = info.mock.calls.filter(([tag]) => tag === "[honeypot] fake accept").map(([, d]) => d as Record<string, unknown>);
    expect(logs.at(-1)?.reasons).toContain("repeat_payload");
  });

  it("treats a third flagged submission from one IP as a repeat offender", async () => {
    const { env, ctx, flush } = setup();
    const ip = "192.0.2.95";
    await worker.fetch(contact(ip, { ...human, turnstileToken: "forged", message: "first message from this bot here" }), env, ctx);
    await worker.fetch(contact(ip, { ...human, turnstileToken: "forged", message: "second message from this bot here" }), env, ctx);
    const res = await worker.fetch(contact(ip, { ...human, message: "third one with a solved turnstile token" }), env, ctx);
    await flush();
    expect(await res.json()).toEqual({ ok: true });
    expect(ingested).toHaveLength(0);
  });

  it("still returns 401 when siteverify itself is down so a real visitor can retry", async () => {
    const { env, ctx } = setup();
    vi.mocked(globalThis.fetch).mockImplementationOnce(async () => new Response("down", { status: 503 }));
    const res = await worker.fetch(contact("198.51.100.99", human), env, ctx);
    expect(res.status).toBe(401);
    expect(ingested).toHaveLength(0);
  });
});

describe("PoW ladder", () => {
  const T0 = Date.UTC(2026, 11, 14, 3, 0, 0);
  type Step = { status: string; challenge: string; difficulty_bits: number; submit: string; step: number; progress: number; message: string };

  const json = (url: string, ip: string, headers: Record<string, string> = {}) =>
    get(url, ip, { Accept: "application/json", ...headers });

  async function submit(env: Parameters<typeof worker.fetch>[1], ctx: ExecutionContext, ip: string, step: Step, tel = "") {
    const nonce = solve(step.challenge, step.difficulty_bits);
    const path = step.submit.replace("{nonce}", String(nonce)).replace("{elapsed_ms}", "3900");
    return worker.fetch(json(`https://firstfluke.com${path}${tel}`, ip), env, ctx);
  }

  function powLogs(info: ReturnType<typeof vi.spyOn>) {
    return info.mock.calls.filter(([name]) => name === "security.honeypot.pow").map(([, data]) => data as Record<string, unknown>);
  }

  it("climbs step by step with 202 polling, harder each time, and adds up the attacker's time", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(T0);
    const info = vi.spyOn(console, "info");
    const { env, ctx, flush } = setup({ HONEYPOT_POW_LADDER: "6,8,10", HONEYPOT_POW_WAITS: "30,60" });
    const ip = "203.0.113.30";

    const page = await (await worker.fetch(get("https://firstfluke.com/admin", ip, { Accept: "text/html" }), env, ctx)).text();
    expect(page).toContain("Preparing export");
    expect(page).toContain('"difficulty_bits": 6'.replace(": ", ":"));

    const first = (await (await worker.fetch(json("https://firstfluke.com/admin", ip), env, ctx)).json()) as Step;
    expect(first).toMatchObject({ status: "verification_required", step: 1, difficulty_bits: 6 });

    vi.setSystemTime(T0 + 4_000);
    const tel = `&__fft=${btoa(JSON.stringify({ wd: true, hc: 8, lang: "en-US", tz: "UTC", sw: 800, sh: 600, pl: "Linux" }))}`;
    const accepted = await submit(env, ctx, ip, first, tel);
    await flush();
    expect(accepted.status).toBe(202);
    expect(accepted.headers.get("Retry-After")).toBe("30");
    const processing = (await accepted.json()) as { poll: string; progress: number; partial: { preview: unknown[] } };
    expect(accepted.headers.get("Location")).toBe(processing.poll);
    expect(processing.progress).toBeGreaterThan(first.progress);
    expect(processing.partial.preview).toHaveLength(3);

    const solvedLog = powLogs(info).find((l) => l.event === "solve");
    expect(solvedLog).toMatchObject({ step: 1, diff: 6, elapsed_ms: 4_000, ip_pow_ms: 4_000, hfp_pow_ms: 4_000, chain_pow_ms: 4_000 });
    const card = cards.find((c) => c.embeds[0].title.includes("PoW 1단계 풀이"));
    const text = cardText(card!);
    for (const piece of ["elapsed_ms=4000", "IP 누적: 계산 4000ms", "HFP hfp_", "체인 job_", "webdriver=true"]) {
      expect(text).toContain(piece);
    }

    vi.setSystemTime(T0 + 14_000);
    const early = await worker.fetch(json(`https://firstfluke.com${processing.poll}`, ip), env, ctx);
    expect(early.status).toBe(202);
    expect(early.headers.get("Retry-After")).toBe("20");

    vi.setSystemTime(T0 + 44_000);
    const second = (await (await worker.fetch(json(`https://firstfluke.com${processing.poll}`, ip), env, ctx)).json()) as Step;
    expect(second).toMatchObject({ status: "verification_required", step: 2, difficulty_bits: 8 });
    expect(powLogs(info).find((l) => l.event === "next")).toMatchObject({ wait_ms: 40_000, chain_wait_ms: 40_000, ip_wait_ms: 40_000 });

    vi.setSystemTime(T0 + 50_000);
    const again = await submit(env, ctx, ip, second);
    expect(again.headers.get("Retry-After")).toBe("60");
    const body = (await again.json()) as { temporary_access_key?: string };
    expect(body.temporary_access_key).toMatch(/^ffk_live_/);
    expect(powLogs(info).filter((l) => l.event === "solve").at(-1)).toMatchObject({
      step: 2, diff: 8, elapsed_ms: 6_000, chain_pow_ms: 10_000, chain_wait_ms: 40_000,
    });
  });

  it("starts a returning IP, or the same tool on a new IP, at its highest step", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(T0);
    const { env, ctx } = setup({ HONEYPOT_POW_LADDER: "6,8,10", HONEYPOT_POW_WAITS: "0" });
    const first = (await (await worker.fetch(json("https://firstfluke.com/docs", "203.0.113.60"), env, ctx)).json()) as Step;
    // A slow solve (64 hashes in 64 s) keeps the measured rate below the ladder.
    vi.setSystemTime(T0 + 64_000);
    await submit(env, ctx, "203.0.113.60", first);

    const entry = async (ip: string, headers: Record<string, string> = {}) =>
      ((await (await worker.fetch(json("https://firstfluke.com/docs", ip, headers), env, ctx)).json()) as Step).difficulty_bits;
    expect(await entry("203.0.113.60")).toBe(8);
    expect(await entry("198.51.100.61")).toBe(8);
    expect(await entry("198.51.100.62", { "X-Other-Tool": "1" })).toBe(6);
  });

  it("never finishes: past the last step it parks at 99% with one more integrity check", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    let now = T0;
    vi.setSystemTime(now);
    const { env, ctx } = setup({ HONEYPOT_POW_LADDER: "4,5", HONEYPOT_POW_WAITS: "0" });
    const ip = "203.0.113.70";
    let step = (await (await worker.fetch(json("https://firstfluke.com/backup.zip", ip), env, ctx)).json()) as Step;
    for (let i = 0; i < 4; i++) {
      now += 60_000;
      vi.setSystemTime(now);
      const poll = ((await (await submit(env, ctx, ip, step)).json()) as { poll: string }).poll;
      step = (await (await worker.fetch(json(`https://firstfluke.com${poll}`, ip), env, ctx)).json()) as Step;
    }
    expect(step).toMatchObject({ status: "verification_required", step: 5, progress: 99, difficulty_bits: 5 });
    expect(step.message).toContain("integrity verification");
  });

  it("refuses another IP's solution and re-issues the same step for the caller", async () => {
    const info = vi.spyOn(console, "info");
    const { env, ctx } = setup({ HONEYPOT_POW_LADDER: "6,8", HONEYPOT_POW_WAITS: "0" });
    const step = (await (await worker.fetch(json("https://firstfluke.com/admin", "203.0.113.80"), env, ctx)).json()) as Step;
    const res = await submit(env, ctx, "192.0.2.81", step);
    expect(res.status).toBe(200);
    expect(((await res.json()) as Step).status).toBe("verification_required");
    expect(powLogs(info).at(-1)?.reasons).toContain("pow_ip");
  });

  it("gives a bursting client the top step without touching the ledger", async () => {
    const limits = vi.fn(async () => ({ success: false }));
    const { env, ctx, limits: store } = setup({ HONEYPOT_POW_LADDER: "6,8,10", RATE_LIMIT_BURST: { limit: limits } });
    const step = (await (await worker.fetch(json("https://firstfluke.com/phpmyadmin", "203.0.113.90"), env, ctx)).json()) as Step;
    expect(step.difficulty_bits).toBe(10);
    expect(store.objects.size).toBe(0);
  });

  it("measures the solver's hash rate and sizes the next step to its target time", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(T0);
    const info = vi.spyOn(console, "info");
    const { env, ctx, flush } = setup({ HONEYPOT_POW_LADDER: "10", HONEYPOT_POW_TARGETS: "60,300", HONEYPOT_POW_WAITS: "0" });
    const ip = "203.0.113.110";
    const browser = { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64)" };
    const first = (await (await worker.fetch(json("https://firstfluke.com/admin", ip, browser), env, ctx)).json()) as Step;
    expect(first.difficulty_bits).toBe(10);

    vi.setSystemTime(T0 + 1_000); // 2^10 hashes in 1 s → 1,024 H/s
    const nonce = solve(first.challenge, 10);
    const path = first.submit.replace("{nonce}", String(nonce)).replace("{elapsed_ms}", "990");
    const accepted = (await (await worker.fetch(json(`https://firstfluke.com${path}`, ip, browser), env, ctx)).json()) as { poll: string };
    await flush();
    expect(powLogs(info).find((l) => l.event === "solve")).toMatchObject({
      hps: 1_024, elapsed_ms: 1_000, target_s: 60, next_diff: 18, next_target_s: 300, hfp_class: "browser",
    });
    const card = cardText(cards.find((c) => c.embeds[0].title.includes("1.0 kH/s"))!);
    for (const piece of ["측정 해시율 1.0 kH/s", "목표 1분", "실제 elapsed_ms=1000", "다음: 0초 뒤 폴링 → 2단계 18bit (목표 5분)", "해시율: IP 1.0 kH/s"]) {
      expect(card).toContain(piece);
    }

    // round(log2(1024 × 300)) = 18 bits for the 5-minute step; valid for 2 × 5 min (10-min floor).
    const second = (await (await worker.fetch(json(`https://firstfluke.com${accepted.poll}`, ip, browser), env, ctx)).json()) as Step & { expires_at: string };
    expect(second.difficulty_bits).toBe(18);
    expect(Date.parse(second.expires_at) - (T0 + 1_000)).toBe(10 * 60_000);
    expect(powLogs(info).find((l) => l.event === "next")).toMatchObject({ target_s: 300, diff_basis: "measured", rate_used_hps: 1_024 });
  });

  it("starts a fast native fingerprint at its native speed from the very first step", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(T0);
    const info = vi.spyOn(console, "info");
    const { env, ctx } = setup({ HONEYPOT_POW_NATIVE_HPS: "42000000", HONEYPOT_POW_TARGETS: "60,300,1200,3600,10800" });
    const urllib = { "User-Agent": "Python-urllib/3.12" };
    const first = (await (await worker.fetch(json("https://firstfluke.com/admin", "203.0.113.120", urllib), env, ctx)).json()) as Step;
    expect(first.difficulty_bits).toBe(31); // 42 MH/s × 1 min
    expect(powLogs(info).at(-1)).toMatchObject({ rate_source: "fast_native_assumed", hfp_class: "fast_native", target_s: 60 });

    // Same tool from a new IP with a browser User-Agent: the fingerprint stays fast_native.
    const spoofed = (await (await worker.fetch(json("https://firstfluke.com/admin", "198.51.100.121",
      { "User-Agent": "Mozilla/5.0" }), env, ctx)).json()) as Step;
    expect(spoofed.difficulty_bits).toBe(31);
  });

  it("caps difficulty at HONEYPOT_POW_MAX_BITS and keeps the challenge for twice the target", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(T0);
    const { env, ctx } = setup({
      HONEYPOT_POW_NATIVE_HPS: "42000000", HONEYPOT_POW_TARGETS: "10800", HONEYPOT_POW_MAX_BITS: "36",
    });
    const step = (await (await worker.fetch(json("https://firstfluke.com/docs", "203.0.113.130",
      { "User-Agent": "Python-urllib/3.12" }), env, ctx)).json()) as Step & { expires_at: string };
    expect(step.difficulty_bits).toBe(36); // 39 bits wanted for 3 h at 42 MH/s
    expect(Date.parse(step.expires_at) - T0).toBe(6 * 3_600_000);
  });
});

describe("mass-scan surge and 09:00 KST daily digest", () => {
  const DAY1_1400_KST = Date.UTC(2026, 11, 14, 5, 0, 0);
  const DAY2_0900_KST = Date.UTC(2026, 11, 15, 0, 0, 0);

  it("fires a single '대량 탐색 시작' card when unique IPs exceed threshold, then stays silent until wave ends", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(DAY1_1400_KST);
    const { env, ctx, flush } = setup({
      HONEYPOT_SURGE_UNIQUE_IPS: "3",
      HONEYPOT_SURGE_WINDOW_SECONDS: "600",
    });

    for (let i = 1; i <= 3; i++) {
      await worker.fetch(get("https://firstfluke.com/.env", `203.0.113.${i}`), env, ctx);
    }
    await flush();
    expect(cards).toHaveLength(0);

    // 4th unique IP crosses > 3 → exactly ONE surge card.
    await worker.fetch(get("https://firstfluke.com/.env", "203.0.113.4"), env, ctx);
    await worker.fetch(get("https://firstfluke.com/.git/config", "203.0.113.5"), env, ctx);
    await worker.fetch(get("https://firstfluke.com/wp-login.php", "203.0.113.6"), env, ctx);
    await flush();
    expect(cards).toHaveLength(1);
    expect(cards[0].content).toContain("대량 탐색 시작");
    expect(cards[0].content).toContain("`4`개");

    // Advance past sliding window (11 minutes): wave ends, next 4 unique IPs trigger once again.
    vi.setSystemTime(DAY1_1400_KST + 11 * 60_000);
    for (let i = 11; i <= 14; i++) {
      await worker.fetch(get("https://firstfluke.com/.env", `203.0.113.${i}`), env, ctx);
    }
    await flush();
    expect(cards).toHaveLength(2);
    expect(cards[1].content).toContain("대량 탐색 시작");
  });

  it("sends one 09:00 KST daily summary card with counts, top 3 geo, top IPs/paths, and immediate count, idempotently", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(DAY1_1400_KST);
    const { env, ctx, flush } = setup();

    const leaked = await (await worker.fetch(get("https://firstfluke.com/.env", "203.0.113.10"), env, ctx)).text();
    const key = /FF_API_KEY=(\S+)/.exec(leaked)![1];
    await worker.fetch(get("https://firstfluke.com/.git/config", "203.0.113.10"), env, ctx);
    await worker.fetch(contact("192.0.2.20", { ...human, _hp: "bot" }), env, ctx);
    // One immediate alert: fake key reuse.
    await worker.fetch(get("https://firstfluke.com/api/v1/users", "198.51.100.30", { "X-API-Key": key }), env, ctx);
    await flush();
    expect(cards).toHaveLength(1); // Only the immediate fake-key card fired yesterday.
    cards = [];

    // 09:00 KST cron (0 0 * * * UTC) sends yesterday's (2026-12-14) digest.
    vi.setSystemTime(DAY2_0900_KST);
    await worker.scheduled(
      { cron: "0 0 * * *", scheduledTime: DAY2_0900_KST } as ScheduledController,
      env,
      ctx,
    );
    expect(cards).toHaveLength(1);
    const digestText = cardText(cards[0]);
    expect(cards[0].content).toContain("보안 일일 요약 (2026-12-14 KST)");
    expect(cards[0].content).toContain("firstfluke 문의 폼");
    expect(cards[0].content).toContain("어제 스캐너 4건 · IP 3개");
    expect(cards[0].content).toContain("NL/AS14061(3)");
    expect(cards[0].content).toContain("모두 자동 차단 · 바로 알림 1건");
    expect(digestText).toContain("203.0.113.10");
    expect(digestText).toContain("/.env");
    expect(digestText).toContain("POST / (문의 폼)");
    expect(digestText).toContain("가짜 키 재사용");

    // Concurrent or subsequent */5 cron at 09:00 / 09:05 KST never double-sends.
    await worker.scheduled(
      { cron: "*/5 * * * *", scheduledTime: DAY2_0900_KST } as ScheduledController,
      env,
      ctx,
    );
    await worker.scheduled(
      { cron: "*/5 * * * *", scheduledTime: DAY2_0900_KST + 5 * 60_000 } as ScheduledController,
      env,
      ctx,
    );
    expect(cards).toHaveLength(1);
  });

  it("still sends a 0-event quiet-day summary card at 09:00 KST and skips outside the 09:00-09:30 KST window", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const { env, ctx } = setup();

    // Outside 09:00-09:30 KST (10:00 KST) on */5 cron → no digest sent.
    const tenAmKst = Date.UTC(2026, 11, 15, 1, 0, 0);
    vi.setSystemTime(tenAmKst);
    await worker.scheduled(
      { cron: "*/5 * * * *", scheduledTime: tenAmKst } as ScheduledController,
      env,
      ctx,
    );
    expect(cards).toHaveLength(0);

    // Explicit 09:00 KST cron with zero events yesterday → sends quiet-day line.
    vi.setSystemTime(DAY2_0900_KST);
    await worker.scheduled(
      { cron: "0 0 * * *", scheduledTime: DAY2_0900_KST } as ScheduledController,
      env,
      ctx,
    );
    expect(cards).toHaveLength(1);
    expect(cards[0].content).toContain("어제 스캐너 0건 · IP 0개 · 국가/대역 없음 · 모두 자동 차단 · 바로 알림 0건");
    expect(cardText(cards[0])).toContain("어제 탐지 0건 (스케줄러·수집 정상 가동)");
  });

  it("releases the digest claim on transient Discord failure and retries on the next 09:05 KST tick", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(DAY2_0900_KST);
    const { env, ctx } = setup();

    // Simulate Discord 503 on the 09:00 KST attempt.
    vi.mocked(globalThis.fetch).mockImplementationOnce(async () => new Response("unavailable", { status: 503 }));
    await worker.scheduled(
      { cron: "0 0 * * *", scheduledTime: DAY2_0900_KST } as ScheduledController,
      env,
      ctx,
    );
    expect(cards).toHaveLength(0);

    // 09:05 KST */5 retry tick succeeds.
    const retryAt = DAY2_0900_KST + 5 * 60_000;
    vi.setSystemTime(retryAt);
    await worker.scheduled(
      { cron: "*/5 * * * *", scheduledTime: retryAt } as ScheduledController,
      env,
      ctx,
    );
    expect(cards).toHaveLength(1);
    expect(cards[0].content).toContain("보안 일일 요약 (2026-12-14 KST)");
  });

  it("preserves 15s immediate-alert throttling even when the per-IP burst limiter denies ledger writes", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(DAY1_1400_KST);
    const burst = vi.fn(async () => ({ success: true }));
    const { env, ctx, flush } = setup({ RATE_LIMIT_BURST: { limit: burst } });

    const leaked = await (await worker.fetch(get("https://firstfluke.com/.env", "203.0.113.99"), env, ctx)).text();
    const key = /FF_API_KEY=(\S+)/.exec(leaked)![1];
    await flush();

    // Now burst limiter denies all ledger writes; replaying the fake key 10 times within 15s must still alert once.
    burst.mockResolvedValue({ success: false });
    for (let i = 0; i < 10; i++) {
      vi.setSystemTime(DAY1_1400_KST + 1_000 + i * 500);
      await worker.fetch(
        get("https://firstfluke.com/api/v1/users", "192.0.2.99", { "X-API-Key": key }),
        env,
        ctx,
      );
    }
    await flush();
    expect(cards).toHaveLength(1);
  });

  it("retries mass-scan surge delivery after backoff when Discord returns 503", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(DAY1_1400_KST);
    const { env, ctx, flush } = setup({
      HONEYPOT_SURGE_UNIQUE_IPS: "1",
      HONEYPOT_SURGE_WINDOW_SECONDS: "600",
    });

    await worker.fetch(get("https://firstfluke.com/.env", "203.0.113.201"), env, ctx);
    await flush();

    // Surge starts on 2nd unique IP, but Discord returns 503.
    vi.mocked(globalThis.fetch).mockImplementationOnce(async () => new Response("unavailable", { status: 503 }));
    await worker.fetch(get("https://firstfluke.com/.env", "203.0.113.202"), env, ctx);
    await flush();
    expect(cards).toHaveLength(0);

    // Within 30s backoff: does not hammer webhook.
    vi.setSystemTime(DAY1_1400_KST + 5_000);
    await worker.fetch(get("https://firstfluke.com/.env", "203.0.113.203"), env, ctx);
    await flush();
    expect(cards).toHaveLength(0);

    // Past 30s backoff with webhook recovered: surge card succeeds once.
    vi.setSystemTime(DAY1_1400_KST + 35_000);
    await worker.fetch(get("https://firstfluke.com/.env", "203.0.113.204"), env, ctx);
    await flush();
    expect(cards).toHaveLength(1);
    expect(cards[0].content).toContain("대량 탐색 시작");

    // Subsequent IPs during the same wave stay silent.
    vi.setSystemTime(DAY1_1400_KST + 70_000);
    await worker.fetch(get("https://firstfluke.com/.env", "203.0.113.205"), env, ctx);
    await flush();
    expect(cards).toHaveLength(1);
  });

  it("does not count a failed immediate webhook delivery (503) in daily immediateAlerts", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(DAY1_1400_KST);
    const { env, ctx, flush } = setup();

    const leaked = await (await worker.fetch(get("https://firstfluke.com/.env", "203.0.113.210"), env, ctx)).text();
    const key = /FF_API_KEY=(\S+)/.exec(leaked)![1];
    await flush();

    // Fake-key reuse triggers immediate postCard, which fails with 503.
    vi.mocked(globalThis.fetch).mockImplementationOnce(async () => new Response("unavailable", { status: 503 }));
    await worker.fetch(
      get("https://firstfluke.com/api/v1/users", "198.51.100.210", { "X-API-Key": key }),
      env,
      ctx,
    );
    await flush();
    expect(cards).toHaveLength(0);

    // Next morning 09:00 KST digest counts 2 scanner events, 0 immediateAlerts.
    vi.setSystemTime(DAY2_0900_KST);
    await worker.scheduled(
      { cron: "0 0 * * *", scheduledTime: DAY2_0900_KST } as ScheduledController,
      env,
      ctx,
    );
    expect(cards).toHaveLength(1);
    expect(cards[0].content).toContain("어제 스캐너 2건 · IP 2개");
    expect(cards[0].content).toContain("바로 알림 0건");
  });
});
