// Proof-of-work wall for decoy pages only. The page makes the browser find a
// nonce whose SHA-256 starts with 16 zero bits (~65k hashes, about a second),
// then reloads with the answer. Non-JS scanners stall here; JS-capable bots
// reveal themselves along with their hash rate and a little telemetry.
//
// Challenges are stateless: an HMAC-signed payload bound to path, IP tag and
// a 10-minute expiry. Real pages never see this module.

import { base64UrlDecode, base64UrlEncode, hmacHex, randomHex, safeEqual, sha256Hex, type SigningEnv } from "./crypto";

export const POW_PARAM = "__ffpow";
export const TELEMETRY_PARAM = "__fft";
export const POW_PREFIX = "0000";
const TTL_MS = 10 * 60_000;

export type PowVerdict =
  | { status: "absent" }
  | { status: "ok"; nonce: number; ms: number }
  | { status: "invalid"; reason: "format" | "signature" | "expired" | "path" | "ip" | "work" };

export async function mintChallenge(
  env: SigningEnv,
  path: string,
  tag: string,
  now = Date.now(),
): Promise<string> {
  const payload = base64UrlEncode(JSON.stringify({ p: path, t: tag, e: now + TTL_MS, s: randomHex(4) }));
  const sig = (await hmacHex(env, `pow:${payload}`)).slice(0, 16);
  return `${payload}.${sig}`;
}

export async function verifyPow(
  env: SigningEnv,
  url: URL,
  tag: string,
  now = Date.now(),
): Promise<PowVerdict> {
  const raw = url.searchParams.get(POW_PARAM);
  if (!raw) return { status: "absent" };
  const [challenge, nonceRaw, msRaw] = raw.split("~");
  if (!challenge || !/^\d{1,12}$/.test(nonceRaw ?? "")) return { status: "invalid", reason: "format" };
  const [payload, sig] = challenge.split(".");
  if (!payload || !sig) return { status: "invalid", reason: "format" };
  const expected = (await hmacHex(env, `pow:${payload}`)).slice(0, 16);
  if (!safeEqual(expected, sig)) return { status: "invalid", reason: "signature" };
  let claims: { p?: unknown; t?: unknown; e?: unknown };
  try {
    claims = JSON.parse(base64UrlDecode(payload) ?? "");
  } catch {
    return { status: "invalid", reason: "format" };
  }
  if (typeof claims.e !== "number" || claims.e < now) return { status: "invalid", reason: "expired" };
  if (claims.p !== url.pathname) return { status: "invalid", reason: "path" };
  if (claims.t !== tag) return { status: "invalid", reason: "ip" };
  if (!(await sha256Hex(`${challenge}:${nonceRaw}`)).startsWith(POW_PREFIX)) {
    return { status: "invalid", reason: "work" };
  }
  const ms = Number(msRaw);
  return { status: "ok", nonce: Number(nonceRaw), ms: Number.isFinite(ms) && ms >= 0 ? Math.round(ms) : -1 };
}

export function powLines(verdict: Extract<PowVerdict, { status: "ok" }>): string[] {
  const hashes = verdict.nonce + 1;
  const rate = verdict.ms > 0 ? Math.round((hashes * 1000) / verdict.ms) : null;
  return [
    `난이도 16bit · 시도 ${hashes.toLocaleString("en-US")}회`,
    verdict.ms >= 0 ? `풀이 시간 ${verdict.ms}ms${rate ? ` · 약 ${rate.toLocaleString("en-US")} H/s` : ""}` : "풀이 시간 미보고",
  ];
}

// Passive client telemetry sent back by the solver page (bounded, untrusted).
export function telemetryLines(url: URL): string[] {
  const raw = url.searchParams.get(TELEMETRY_PARAM);
  if (!raw || raw.length > 1024) return [];
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(base64UrlDecode(raw) ?? "");
  } catch {
    return [];
  }
  if (!data || typeof data !== "object") return [];
  const pick = (key: string) => String(data[key] ?? "").slice(0, 60);
  return [
    `webdriver=${pick("wd")} · cores=${pick("hc")}`,
    `lang=${pick("lang")} · tz=${pick("tz")}`,
    `screen=${pick("sw")}x${pick("sh")} · platform=${pick("pl")}`,
  ];
}

export function challengePage(challenge: string): string {
  const ch = JSON.stringify(challenge).replace(/</g, "\\u003c");
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Checking your browser</title>
<style>body{font:15px/1.5 system-ui,sans-serif;color:#333;display:grid;place-items:center;min-height:90vh;margin:0}main{text-align:center}</style>
</head><body><main><h1>Checking your browser…</h1><p>This takes a moment. The page reloads automatically.</p>
<noscript><p>JavaScript is required to continue.</p></noscript></main>
<script>
(async () => {
  const c = ${ch}, enc = new TextEncoder(), t0 = performance.now();
  let n = 0;
  for (;;) {
    const d = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(c + ":" + n)));
    if (d[0] === 0 && d[1] === 0) break;
    n++;
  }
  const ms = Math.round(performance.now() - t0);
  let tz = "";
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
  const tel = { wd: navigator.webdriver === true, hc: navigator.hardwareConcurrency || 0,
    lang: navigator.language || "", tz, sw: screen.width, sh: screen.height, pl: navigator.platform || "" };
  const b = btoa(unescape(encodeURIComponent(JSON.stringify(tel)))).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/, "");
  const u = new URL(location.href);
  u.searchParams.set("${POW_PARAM}", c + "~" + n + "~" + ms);
  u.searchParams.set("${TELEMETRY_PARAM}", b);
  location.replace(u.toString());
})();
</script></body></html>`;
}
