// KVNamespace, RateLimit available as ambient globals via tsconfig "types": ["@cloudflare/workers-types"]

export interface Env {
  // [vars]
  ALLOWED_ORIGINS: string;
  RESEND_FROM: string;
  OPS_ALERT_TO: string;
  // dahaejo platform ingest endpoint (design 013 Phase 4). Sink for contact
  // inquiries — the API owns the authoritative row + best-effort GitHub issue.
  INGEST_API_URL: string;

  // secrets
  // Dedicated secret for the API's X-Internal-Secret gate (design 013 Phase 4).
  SUPPORT_INGEST_SECRET: string;
  RESEND_API_KEY: string;
  TURNSTILE_SECRET_KEY?: string;
  // Honeypot (see SECRETS.md): #security-alerts webhook, optional dedicated
  // canary/PoW signing key, and exempt IPs (office) — all secrets.
  SECURITY_ALERTS_DISCORD_WEBHOOK_URL?: string;
  HONEYPOT_SIGNING_KEY?: string;
  HONEYPOT_ALLOW_IPS?: string;
  // [vars] upper bound of the decoy tarpit delay in ms (default 8000).
  HONEYPOT_TARPIT_MAX_MS?: string;
  // [vars] PoW ladder: difficulty bits per step, and seconds to wait (poll)
  // after each solved step. Comma separated; see src/honeypot/pow.ts.
  HONEYPOT_POW_LADDER?: string;
  HONEYPOT_POW_WAITS?: string;
  // [vars] target solve seconds per step, difficulty cap in bits, and the
  // rate assumed for an unmeasured fast_native client (hashes/s).
  HONEYPOT_POW_TARGETS?: string;
  HONEYPOT_POW_MAX_BITS?: string;
  HONEYPOT_POW_NATIVE_HPS?: string;
  // [vars] mass-scan surge alert threshold (distinct IPs) and sliding window (seconds).
  HONEYPOT_SURGE_UNIQUE_IPS?: string;
  HONEYPOT_SURGE_WINDOW_SECONDS?: string;

  // KV namespaces
  DEAD_LETTER: KVNamespace;

  // Rate limit bindings
  RATE_LIMIT_BURST: RateLimit;
  CONTACT_LIMITS: DurableObjectNamespace;
}
