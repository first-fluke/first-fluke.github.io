// Small helpers shared by the decoy handler and the contact screen.

export interface TarpitEnv {
  HONEYPOT_TARPIT_MAX_MS?: string;
  HONEYPOT_ALLOW_IPS?: string;
}

const DEFAULT_TARPIT_MAX_MS = 8000;

export function tarpitMax(env: TarpitEnv): number {
  const n = Number(env.HONEYPOT_TARPIT_MAX_MS);
  return Number.isFinite(n) && n >= 0 ? n : DEFAULT_TARPIT_MAX_MS;
}

// Wall-clock delay only (no CPU), scaled by how bad the IP already looks.
export function tarpitMs(env: TarpitEnv, score: number | null): number {
  const max = tarpitMax(env);
  if (max === 0) return 0;
  const base = score === null ? max : 800 + Math.min(score, 200) * 30;
  return Math.min(max, base + Math.floor(Math.random() * 500));
}

export function sleep(ms: number): Promise<void> {
  return ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve();
}

// Holding a connection open is the only server-side waiting we do, so it is
// capped per isolate: past MAX_HELD concurrent holds the response goes out at
// once. Long waits are the client's job (PoW and Retry-After polling).
export const MAX_HELD = 24;
let held = 0;

export async function hold(ms: number): Promise<boolean> {
  if (ms <= 0 || held >= MAX_HELD) return false;
  held += 1;
  try {
    await sleep(ms);
  } finally {
    held -= 1;
  }
  return true;
}

export function heldNow(): number {
  return held;
}

// Exempt addresses (office, monitoring) set as a Worker secret, never in git.
export function isAllowlisted(env: TarpitEnv, ip: string): boolean {
  return (env.HONEYPOT_ALLOW_IPS ?? "")
    .split(/[\s,]+/)
    .filter(Boolean)
    .includes(ip);
}

export async function readBoundedText(request: Request, limit: number): Promise<string> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let out = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      out += decoder.decode(value, { stream: true });
      if (out.length >= limit) {
        await reader.cancel().catch(() => undefined);
        break;
      }
    }
  } catch {
    // truncated body is fine for intel purposes
  }
  return out.slice(0, limit);
}

const SECRET_FIELD = /pass|pwd|secret|token|key|auth|session|cookie|credential/i;

export function maskValue(key: string, value: string): string {
  const v = value.replace(/\s+/g, " ").trim();
  if (SECRET_FIELD.test(key)) {
    if (/^(?:ffk_live|cn)_[0-9a-f]{24}_[0-9a-f]{12}$/.test(v)) return v; // our own canary
    return v.length ? `****(${v.length}자)` : "(빈 값)";
  }
  return v.length > 80 ? `${v.slice(0, 80)}…(${v.length}자)` : v;
}

// Field-level summary of a decoy POST body, secrets masked.
export function summarizeBody(body: string, contentType: string): string[] {
  if (!body) return [];
  const lines: string[] = [];
  try {
    if (contentType.includes("application/x-www-form-urlencoded")) {
      for (const [k, v] of new URLSearchParams(body)) {
        lines.push(`${k.slice(0, 40)}=${maskValue(k, v)}`);
        if (lines.length >= 10) break;
      }
      return lines;
    }
    if (contentType.includes("json")) {
      const data = JSON.parse(body) as unknown;
      if (data && typeof data === "object" && !Array.isArray(data)) {
        for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
          const raw = typeof v === "string" ? v : JSON.stringify(v) ?? "";
          lines.push(`${k.slice(0, 40)}=${maskValue(k, raw)}`);
          if (lines.length >= 10) break;
        }
        return lines;
      }
    }
  } catch {
    // fall through to raw preview
  }
  return [`본문(${body.length}자): ${maskValue("body", body)}`];
}
