/**
 * Integration tests for the Worker entry (`src/index.ts`).
 * Exercises the full fetch + scheduled pipeline with stub env bindings.
 *
 * Design 013 Phase 4: the sink is now the dahaejo ingest API
 * (`INGEST_API_URL`), not GitHub-App issue creation. Tests mock that endpoint.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";

import worker from "../src/index";

const INGEST_URL = "https://haejo-api.firstfluke.com/v1/support/inquiries";

function makeKV() {
  const store = new Map<string, string>();
  return {
    store,
    get: vi.fn(async (k: string) => store.get(k) ?? null),
    put: vi.fn(async (k: string, v: string) => { store.set(k, v); }),
    delete: vi.fn(async (k: string) => { store.delete(k); }),
    list: vi.fn(async ({ prefix }: { prefix: string }) => ({
      keys: [...store.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })),
      list_complete: true,
    })),
  };
}

function makeEnv(overrides: Record<string, unknown> = {}) {
  const DEAD_LETTER = makeKV();
  return {
    env: {
      ALLOWED_ORIGINS: "https://firstfluke.com,https://www.firstfluke.com",
      RESEND_FROM: "FIRST FLUKE <contact@mail.firstfluke.com>",
      OPS_ALERT_TO: "ops@example.com",
      INGEST_API_URL: INGEST_URL,
      SUPPORT_INGEST_SECRET: "test-ingest-secret",
      RESEND_API_KEY: "re_fake",
      TURNSTILE_SECRET_KEY: undefined, // grace skip
      HONEYPOT_TARPIT_MAX_MS: "0",
      DEAD_LETTER,
      RATE_LIMIT_BURST: { limit: vi.fn(async () => ({ success: true })) } as unknown as RateLimit,
      CONTACT_LIMITS: { getByName: () => ({ fetch: async () => new Response(null) }) },
      ...overrides,
    } as unknown as Parameters<typeof worker.fetch>[1],
    DEAD_LETTER,
  };
}

const validBody = {
  email: "user@firstfluke.com",
  message: "Hello",
  agree: true,
  product: "shopzy",
  _hp: "",
};

function makeRequest(body: unknown) {
  return new Request("https://worker.dev/", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://firstfluke.com" },
    body: JSON.stringify(body),
  });
}

const mockCtx = { waitUntil: vi.fn(), passThroughOnException: vi.fn() } as unknown as ExecutionContext;

describe("Worker integration — fetch handler", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it.each([null, "null", "https://firstfluke.com.evil.test", "http://localhost:3000"])(
    "blocks origin %s before parsing or forwarding", async (origin) => {
      const { env } = makeEnv();
      const req = makeRequest(validBody);
      if (origin) req.headers.set("Origin", origin);
      else req.headers.delete("Origin");
      const res = await worker.fetch(req, env, mockCtx);
      expect(res.status).toBe(403);
      expect(res.headers.has("Access-Control-Allow-Origin")).toBe(false);
      expect(req.bodyUsed).toBe(false);
    },
  );

  it("records Cloudflare network metadata even on forbidden origins", async () => {
    const info = vi.spyOn(console, "info");
    const req = makeRequest(validBody);
    req.headers.delete("Origin");
    req.headers.set("CF-Connecting-IP", "192.0.2.1");
    Object.assign(req, { cf: { country: "DE", asn: 64512 } });
    await worker.fetch(req, makeEnv().env, mockCtx);
    expect(info).toHaveBeenCalledWith("[contact] POST", {
      requestId: expect.any(String), country: "DE", asn: 64512, originAllowed: false,
    });
    expect(JSON.stringify(info.mock.calls)).not.toContain("192.0.2.1");
  });

  it("accepts the www origin", async () => {
    const req = makeRequest({ ...validBody, _hp: "bot" });
    req.headers.set("Origin", "https://www.firstfluke.com");
    expect((await worker.fetch(req, makeEnv().env, mockCtx)).status).toBe(200);
  });

  // Honeypot: a failed challenge gets the normal success body (fake accept)
  // and is never forwarded — the only outbound call is siteverify itself.
  it.each([undefined, "bad-token"])("fake-accepts a missing or rejected Turnstile token (%s)", async (turnstileToken) => {
    const verify = vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json({ success: false }));
    const { env, DEAD_LETTER } = makeEnv({ TURNSTILE_SECRET_KEY: "test" });
    const req = makeRequest({ ...validBody, turnstileToken });
    const res = await worker.fetch(req, env, mockCtx);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(verify).toHaveBeenCalledTimes(turnstileToken ? 1 : 0);
    // Only the honeypot's own "hp:" limiter keys — the contact limit never runs.
    const keys = vi.mocked(env.RATE_LIMIT_BURST.limit).mock.calls.map(([arg]) => (arg as { key: string }).key);
    expect(keys.every((key) => key.startsWith("hp:"))).toBe(true);
    expect(DEAD_LETTER.put).not.toHaveBeenCalled();
  });

  it("happy path: POST valid body → 200 + POSTs to ingest API", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : (input as Request).url;
      if (url === INGEST_URL) {
        return new Response(JSON.stringify({ id: "row-1", github_issue_number: 7 }), { status: 201 });
      }
      throw new Error(`unmocked fetch: ${url}`);
    });

    const { env, DEAD_LETTER } = makeEnv();
    const res = await worker.fetch(makeRequest(validBody), env, mockCtx);

    expect(res.status).toBe(200);
    const json = (await res.json()) as { ok: boolean };
    expect(json.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(INGEST_URL, expect.any(Object));
    // secret + product forwarded
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)["X-Internal-Secret"]).toBe("test-ingest-secret");
    expect(JSON.parse(init.body as string).product_slug).toBe("shopzy");
    const dlqCalls = DEAD_LETTER.put.mock.calls.filter(([k]) => String(k).startsWith("dlq:"));
    expect(dlqCalls).toHaveLength(0);
  });

  it("ingest 5xx 3x → DEAD_LETTER push + 200 to user", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      new Response("server error", { status: 503 }),
    );

    const { env, DEAD_LETTER } = makeEnv();
    const res = await worker.fetch(makeRequest(validBody), env, mockCtx);

    expect(res.status).toBe(200);
    const dlqCalls = DEAD_LETTER.put.mock.calls.filter(([k]) => String(k).startsWith("dlq:"));
    expect(dlqCalls).toHaveLength(1);
  });

  it("honeypot non-empty → 200 silently", async () => {
    vi.spyOn(globalThis, "fetch");
    const { env, DEAD_LETTER } = makeEnv();
    const res = await worker.fetch(
      makeRequest({ ...validBody, _hp: "i-am-a-bot" }),
      env,
      mockCtx,
    );

    expect(res.status).toBe(200);
    const dlqCalls = DEAD_LETTER.put.mock.calls.filter(([k]) => String(k).startsWith("dlq:"));
    expect(dlqCalls).toHaveLength(0);
  });

  it("rate-limit burst exceeded → 429", async () => {
    const { env } = makeEnv({
      RATE_LIMIT_BURST: { limit: vi.fn(async () => ({ success: false })) },
    });
    const res = await worker.fetch(makeRequest(validBody), env, mockCtx);
    expect(res.status).toBe(429);
  });

  it.each([400, 403, 429])("does not retry or enqueue ingest %i", async (status) => {
    const sink = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status }));
    const { env, DEAD_LETTER } = makeEnv();
    expect((await worker.fetch(makeRequest(validBody), env, mockCtx)).status).toBe(status);
    expect(sink).toHaveBeenCalledOnce();
    expect(DEAD_LETTER.put).not.toHaveBeenCalled();
  });

  it("ignores forwarded IPs and product changes for burst limits", async () => {
    const limit = vi.fn(async () => ({ success: false }));
    const { env } = makeEnv({ RATE_LIMIT_BURST: { limit } });
    for (const product of ["etc", "shopzy"]) {
      const req = makeRequest({ ...validBody, product });
      req.headers.set("CF-Connecting-IP", "192.0.2.1");
      req.headers.set("X-Forwarded-For", product === "etc" ? "192.0.2.2" : "192.0.2.3");
      expect((await worker.fetch(req, env, mockCtx)).status).toBe(429);
    }
    expect(limit.mock.calls[0]).toEqual([{ key: "37fcff24bf62" }]);
    expect(limit.mock.calls[1]).toEqual(limit.mock.calls[0]);
  });

  // A slug the form still offers but `support_products` no longer accepts
  // (row removed or is_active=false) — the schema passes it through and the
  // API is the one that rejects it.
  it("ingest 422 (unknown product) → 422, no dead-letter", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      new Response(JSON.stringify({ detail: "unknown or inactive product_slug" }), { status: 422 }),
    );
    const { env, DEAD_LETTER } = makeEnv();
    const res = await worker.fetch(makeRequest(validBody), env, mockCtx);
    expect(res.status).toBe(422);
    const json = (await res.json()) as { error: string };
    expect(json.error).toBe("unknown_product");
    const dlqCalls = DEAD_LETTER.put.mock.calls.filter(([k]) => String(k).startsWith("dlq:"));
    expect(dlqCalls).toHaveLength(0);
  });

  it("validation fail (empty message) → 400", async () => {
    const { env } = makeEnv();
    const res = await worker.fetch(
      makeRequest({ ...validBody, message: "" }),
      env,
      mockCtx,
    );
    expect(res.status).toBe(400);
  });

  it("OPTIONS preflight → 204 with CORS headers", async () => {
    const { env } = makeEnv();
    const req = new Request("https://worker.dev/", {
      method: "OPTIONS",
      headers: { Origin: "https://firstfluke.com" },
    });
    const res = await worker.fetch(req, env, mockCtx);
    expect(res.status).toBe(204);
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("https://firstfluke.com");
  });
});

describe("Worker integration — scheduled handler", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("processes a stale dead-letter entry: ingest success → KV.delete", async () => {
    const { env, DEAD_LETTER } = makeEnv();
    DEAD_LETTER.store.set("dlq:abc", JSON.stringify({
      id: "abc",
      payload: validBody,
      ipHash: "abc123",
      receivedAt: new Date().toISOString(),
      attempts: 3,
      firstFailedAt: new Date().toISOString(),
      lastError: "503",
    }));

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : (input as Request).url;
      if (url === INGEST_URL) {
        return new Response(JSON.stringify({ id: "row-2", github_issue_number: 8 }), { status: 201 });
      }
      throw new Error(`unmocked: ${url}`);
    });

    await worker.scheduled!({} as ScheduledController, env, mockCtx);

    expect(DEAD_LETTER.delete).toHaveBeenCalledWith("dlq:abc");
  });

  it("removes existing dead letters rejected with 429", async () => {
    const { env, DEAD_LETTER } = makeEnv();
    DEAD_LETTER.store.set("dlq:old", JSON.stringify({
      id: "old", payload: validBody, firstFailedAt: new Date().toISOString(), attempts: 3,
    }));
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 429 }));
    await worker.scheduled({} as ScheduledController, env, mockCtx);
    expect(DEAD_LETTER.delete).toHaveBeenCalledWith("dlq:old");
    expect(DEAD_LETTER.put).not.toHaveBeenCalled();
  });

  it("24h+ stale entry triggers Resend ops-alert exactly once", async () => {
    const { env, DEAD_LETTER } = makeEnv();
    const yesterday = new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString();
    DEAD_LETTER.store.set("dlq:old", JSON.stringify({
      id: "old",
      payload: validBody,
      ipHash: "abc123",
      receivedAt: yesterday,
      attempts: 3,
      firstFailedAt: yesterday,
      lastError: "503",
    }));

    let resendCalls = 0;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : (input as Request).url;
      if (url.includes("api.resend.com")) {
        resendCalls++;
        return new Response("{}", { status: 200 });
      }
      // ingest still failing (5xx keeps the entry queued)
      return new Response("server error", { status: 503 });
    });

    await worker.scheduled!({} as ScheduledController, env, mockCtx);

    expect(resendCalls).toBe(1);
    // Entry should be updated with alertedAt, not deleted
    expect(DEAD_LETTER.put).toHaveBeenCalled();
  });
});
