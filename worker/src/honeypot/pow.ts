// Proof-of-work ladder for page decoys (/admin, /docs, /backup.zip,
// /phpmyadmin). Each solved step returns "202 processing" with Retry-After
// and a poll URL; once the wait is over the poll hands out the next, harder
// step. Difficulty is sized from the solver's measured hash rate so each step
// takes its target time (1 min, 5 min, 20 min, 1 h, 3 h by default, up to
// 40 bits); without a measurement the 20 → 28 bit ladder is the floor. Past
// the last step the job sits at 99% and asks for one more "integrity
// verification" forever.
//
// Our cost per request stays constant: tokens are stateless HMAC-signed
// claims (one HMAC to check), a solve is checked with one SHA-256, and all
// progress / partial data is seed-derived fake output.

import { base64UrlDecode, base64UrlEncode, hmacHex, randomHex, safeEqual, type SigningEnv } from "./crypto";

export const POW_PARAM = "__ffpow";
export const STATUS_PARAM = "t";
export const TELEMETRY_PARAM = "__fft";
export const PROGRESS_LEAF = "progress";

const DEFAULT_LADDER = [20, 22, 24, 26, 28];
const DEFAULT_WAITS = [5, 15, 30, 60, 120, 180, 300];
const DEFAULT_TARGETS = [60, 300, 1_200, 3_600, 10_800];
const DEFAULT_MAX_BITS = 40;
// Rate measured from the 2026-12-14 attacker's native solver (Python-urllib).
const DEFAULT_NATIVE_HPS = 42_000_000;
const MIN_TTL_MS = 10 * 60_000;
const MAX_TTL_MS = 24 * 3_600_000;
const STEP_NAMES = ["verify", "export", "result", "package", "download"];
const STATUS_TTL_MS = 24 * 3_600_000;
// Rough in-browser SHA-256 rate (await crypto.subtle per hash), for the ETA.
const BROWSER_HASH_RATE = 150_000;

export interface PowConfig {
  ladder: number[];
  waits: number[];
  targets: number[]; // seconds per step
  maxBits: number;
  nativeHps: number; // assumed rate for an unmeasured fast_native client (0: off)
}

function parseList(raw: string | undefined, min: number, max: number, fallback: number[]): number[] {
  const list = (raw ?? "")
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(Number)
    .filter((n) => Number.isInteger(n) && n >= min && n <= max)
    .slice(0, 12);
  return list.length ? list : fallback;
}

export interface PowEnv {
  HONEYPOT_POW_LADDER?: string;
  HONEYPOT_POW_WAITS?: string;
  HONEYPOT_POW_TARGETS?: string;
  HONEYPOT_POW_MAX_BITS?: string;
  HONEYPOT_POW_NATIVE_HPS?: string;
}

function parseNumber(raw: string | undefined, min: number, max: number, fallback: number): number {
  const n = Number(raw);
  return raw !== undefined && raw.trim() !== "" && Number.isFinite(n) && n >= min && n <= max ? n : fallback;
}

// HONEYPOT_POW_LADDER: floor bits per step without a measured rate ("20,22,…").
// HONEYPOT_POW_WAITS: seconds to wait after each solved step ("5,15,30,…").
// HONEYPOT_POW_TARGETS: target solve seconds per step ("60,300,1200,3600,10800").
// HONEYPOT_POW_MAX_BITS: difficulty cap (default 40).
// HONEYPOT_POW_NATIVE_HPS: rate assumed for a fast_native client before it
// has solved anything (default 42000000, 0 turns it off).
export function powConfig(env: PowEnv): PowConfig {
  const maxBits = Math.round(parseNumber(env.HONEYPOT_POW_MAX_BITS, 8, 48, DEFAULT_MAX_BITS));
  return {
    ladder: parseList(env.HONEYPOT_POW_LADDER, 1, 48, DEFAULT_LADDER).map((b) => Math.min(b, maxBits)),
    waits: parseList(env.HONEYPOT_POW_WAITS, 0, 3600, DEFAULT_WAITS),
    targets: parseList(env.HONEYPOT_POW_TARGETS, 1, 86_400, DEFAULT_TARGETS),
    maxBits,
    nativeHps: parseNumber(env.HONEYPOT_POW_NATIVE_HPS, 0, 1e13, DEFAULT_NATIVE_HPS),
  };
}

export const topStep = (cfg: PowConfig) => cfg.ladder.length - 1;
export const diffFor = (cfg: PowConfig, step: number) => cfg.ladder[Math.min(step, topStep(cfg))];
export const waitFor = (cfg: PowConfig, step: number) => cfg.waits[Math.min(step, cfg.waits.length - 1)];

export const targetFor = (cfg: PowConfig, step: number) => cfg.targets[Math.min(step, cfg.targets.length - 1)];

export interface Difficulty {
  diff: number;
  targetS: number;
  basis: "measured" | "ladder";
}

// Bits so that 2^bits hashes take the step's target time at `hps`, never
// below the ladder floor or the chain's previous step, never above maxBits.
// 42 MH/s → 1 min ≈ 31 bits, 1 h ≈ 37 bits, 3 h ≈ 39 bits.
export function pickDifficulty(cfg: PowConfig, step: number, hps: number, prevDiff = 0): Difficulty {
  const targetS = targetFor(cfg, step);
  const floor = Math.max(diffFor(cfg, step), prevDiff);
  const measured = hps > 0 ? Math.round(Math.log2(hps * targetS)) : 0;
  return {
    diff: Math.max(1, Math.min(cfg.maxBits, Math.max(floor, measured))),
    targetS,
    basis: measured > floor ? "measured" : "ladder",
  };
}

// A challenge stays valid for twice its target time (10 min to 24 h).
export function ttlFor(targetS: number): number {
  return Math.min(MAX_TTL_MS, Math.max(MIN_TTL_MS, 2 * targetS * 1000));
}

// Hash rate implied by one solve: the expected work for `diff` over the time.
export function observedRate(diff: number, elapsedMs: number): number {
  return Math.round(2 ** diff / (Math.max(elapsedMs, 1) / 1000));
}

export function estimateSeconds(diff: number, hps = 0): number {
  return Math.round(2 ** diff / (hps > 0 ? hps : BROWSER_HASH_RATE));
}

export function formatRate(hps: number): string {
  if (!(hps > 0)) return "미측정";
  const units = [["GH/s", 1e9], ["MH/s", 1e6], ["kH/s", 1e3]] as const;
  for (const [unit, size] of units) if (hps >= size) return `${(hps / size).toFixed(1)} ${unit}`;
  return `${Math.round(hps)} H/s`;
}

// Shown progress: climbs through the configured steps, then parks at 99%.
export function progressFor(cfg: PowConfig, step: number): number {
  if (step >= cfg.ladder.length) return 99;
  return Math.min(97, 4 + Math.round((step / cfg.ladder.length) * 92));
}

// Always at least one more step to go.
export const displaySteps = (cfg: PowConfig, step: number) => Math.max(cfg.ladder.length, step + 2);

export function stepName(cfg: PowConfig, step: number): string {
  if (step < STEP_NAMES.length) return STEP_NAMES[step];
  return `integrity-check-${step - STEP_NAMES.length + 1}`;
}

export function jobPath(base: string, job: string, leaf: string): string {
  return `${base}/_job/${job}/${leaf}`;
}

export function parseJobPath(base: string, pathname: string): { job: string; leaf: string } | null {
  const m = new RegExp(`^${base.replace(/\./g, "\\.")}/_job/(job_[0-9a-f]{24}_[0-9a-f]{12})/([a-z0-9-]{1,40})$`, "i")
    .exec(pathname);
  return m ? { job: m[1], leaf: m[2].toLowerCase() } : null;
}

// ─── Job ids (chain) ──────────────────────────────────────────────────────────

export async function mintJob(env: SigningEnv, tag: string): Promise<string> {
  const body = `${tag}${randomHex(4)}`;
  return `job_${body}_${(await hmacHex(env, `job:${body}`)).slice(0, 12)}`;
}

// Origin IP tag of a genuine job id, or null.
export async function jobOrigin(env: SigningEnv, job: string): Promise<string | null> {
  const m = /^job_([0-9a-f]{24})_([0-9a-f]{12})$/.exec(job);
  if (!m) return null;
  const expected = (await hmacHex(env, `job:${m[1]}`)).slice(0, 12);
  return safeEqual(expected, m[2]) ? m[1].slice(0, 16) : null;
}

// ─── Signed tokens ────────────────────────────────────────────────────────────

export interface Totals {
  powMs: number;
  waitMs: number;
  reqs: number;
}

export interface Claims {
  y: "c" | "s"; // challenge | status
  p: string; // path the token must come back to
  t: string; // IP tag
  j: string; // job id (chain)
  k: number; // step index
  d?: number; // difficulty bits (challenge)
  i: number; // issued at
  e: number; // expires at
  r?: number; // ready at (status)
  o: [number, number, number]; // chain totals: pow ms, wait ms, requests
  h?: number; // chain's measured hash rate
  g?: number; // target solve seconds (challenge)
}

export async function mintToken(env: SigningEnv, claims: Claims): Promise<string> {
  const payload = base64UrlEncode(JSON.stringify(claims));
  return `${payload}.${(await hmacHex(env, `pow:${payload}`)).slice(0, 16)}`;
}

export async function readToken(env: SigningEnv, token: string): Promise<Claims | null> {
  const [payload, sig] = token.split(".");
  if (!payload || !sig || payload.length > 1024) return null;
  const expected = (await hmacHex(env, `pow:${payload}`)).slice(0, 16);
  if (!safeEqual(expected, sig)) return null;
  try {
    const claims = JSON.parse(base64UrlDecode(payload) ?? "") as Claims;
    return claims && (claims.y === "c" || claims.y === "s") && Array.isArray(claims.o) ? claims : null;
  } catch {
    return null;
  }
}

export const totalsOf = (c: Claims): Totals => ({ powMs: c.o[0], waitMs: c.o[1], reqs: c.o[2] });

// ─── Solve check: one SHA-256 ─────────────────────────────────────────────────

export function meetsDifficulty(digest: Uint8Array, bits: number): boolean {
  let i = 0;
  let left = bits;
  while (left >= 8) {
    if (digest[i++] !== 0) return false;
    left -= 8;
  }
  return left === 0 || digest[i] >> (8 - left) === 0;
}

export type SolveVerdict =
  | { status: "ok"; claims: Claims; nonce: number; clientMs: number; elapsedMs: number }
  | { status: "invalid"; reason: "format" | "signature" | "path" | "ip" | "work" | "expired"; claims: Claims | null };

export async function verifySolve(env: SigningEnv, url: URL, tag: string, now = Date.now()): Promise<SolveVerdict> {
  const raw = url.searchParams.get(POW_PARAM) ?? "";
  const [token, nonceRaw, msRaw] = raw.split("~");
  if (!token || !/^\d{1,15}$/.test(nonceRaw ?? "")) return { status: "invalid", reason: "format", claims: null };
  const claims = await readToken(env, token);
  if (!claims || claims.y !== "c" || typeof claims.d !== "number") {
    return { status: "invalid", reason: "signature", claims: null };
  }
  if (claims.p !== url.pathname) return { status: "invalid", reason: "path", claims };
  if (claims.t !== tag) return { status: "invalid", reason: "ip", claims };
  if (claims.e < now) return { status: "invalid", reason: "expired", claims };
  const digest = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${token}:${nonceRaw}`)),
  );
  if (!meetsDifficulty(digest, claims.d)) return { status: "invalid", reason: "work", claims };
  const clientMs = Number(msRaw);
  return {
    status: "ok",
    claims,
    nonce: Number(nonceRaw),
    clientMs: Number.isFinite(clientMs) && clientMs >= 0 ? Math.round(clientMs) : -1,
    elapsedMs: Math.max(0, now - claims.i),
  };
}

// ─── Seeded fake partial output (no real data, no real work) ─────────────────

function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function partialResult(job: string, step: number, progress: number): Record<string, unknown> {
  const jobSeed = parseInt(job.slice(4, 12), 16) || 1;
  const total = 4_000 + Math.floor(seeded(jobSeed)() * 6_000);
  const rnd = seeded(jobSeed ^ Math.imul(step + 1, 0x9e3779b9));
  const preview = Array.from({ length: 3 }, () => {
    const day = 1 + Math.floor(rnd() * 28);
    return {
      id: 100_000 + Math.floor(rnd() * 899_999),
      ref: `INQ-${Math.floor(rnd() * 0xffffff).toString(16).padStart(6, "0").toUpperCase()}`,
      created_at: `2026-${String(1 + Math.floor(rnd() * 11)).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      status: rnd() > 0.3 ? "resolved" : "open",
    };
  });
  return { records_ready: Math.floor((total * progress) / 100), records_total: total, preview };
}

// ─── Telemetry and card lines ─────────────────────────────────────────────────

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

export function duration(ms: number): string {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}초`;
  const m = Math.floor(s / 60);
  if (m < 60) return s % 60 ? `${m}분 ${s % 60}초` : `${m}분`;
  return m % 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${Math.floor(m / 60)}시간`;
}

export function effortLine(label: string, t: Totals): string {
  return `${label}: 계산 ${t.powMs}ms(${duration(t.powMs)}) · 대기 ${t.waitMs}ms(${duration(t.waitMs)}) · 요청 ${t.reqs}회`;
}

// ─── Responses ────────────────────────────────────────────────────────────────

export interface ChallengeView {
  job: string;
  step: number;
  diff: number;
  token: string;
  submitPath: string;
  expiresAt: number;
  hps?: number;
}

export function challengeBody(cfg: PowConfig, v: ChallengeView): Record<string, unknown> {
  const beyond = v.step >= cfg.ladder.length;
  const steps = displaySteps(cfg, v.step);
  return {
    status: "verification_required",
    job: v.job,
    step: v.step + 1,
    steps,
    remaining_steps: steps - v.step,
    progress: progressFor(cfg, v.step),
    message: beyond
      ? "Final integrity verification required before the export can be released."
      : `Verification required to continue the export (step ${v.step + 1} of ${steps}).`,
    algorithm: "sha256",
    difficulty_bits: v.diff,
    rule: "sha256(challenge + ':' + nonce) must start with difficulty_bits zero bits",
    challenge: v.token,
    submit: `${v.submitPath}?${POW_PARAM}=${v.token}~{nonce}~{elapsed_ms}`,
    expires_at: new Date(v.expiresAt).toISOString(),
    eta_seconds: estimateSeconds(v.diff, v.hps),
  };
}

export function processingBody(
  cfg: PowConfig,
  job: string,
  nextStep: number,
  waitSeconds: number,
  pollUrl: string,
  extra: Record<string, unknown> = {},
  solveEtaSeconds = estimateSeconds(diffFor(cfg, nextStep)),
): Record<string, unknown> {
  const progress = progressFor(cfg, nextStep);
  const steps = displaySteps(cfg, nextStep);
  return {
    status: "processing",
    job,
    step: nextStep + 1,
    steps,
    remaining_steps: steps - nextStep,
    progress,
    message: `Export job is processing. Poll again in ${waitSeconds}s.`,
    poll: pollUrl,
    poll_after: waitSeconds,
    eta_seconds: waitSeconds + solveEtaSeconds,
    partial: partialResult(job, nextStep, progress),
    ...extra,
  };
}

export function jsonResponse(body: Record<string, unknown>, status: number, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
}

// Browser shell: runs the whole ladder (solve → submit → poll → next) in the
// visitor's own tab, so a headless bot keeps burning its CPU.
export function ladderPage(initial: Record<string, unknown>): string {
  const data = JSON.stringify(initial).replace(/</g, "\\u003c");
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Preparing export</title>
<style>body{font:15px/1.5 system-ui,sans-serif;color:#333;display:grid;place-items:center;min-height:90vh;margin:0}main{width:min(420px,90vw)}#bar{height:6px;background:#3b82f6;width:0;transition:width .4s}.track{background:#e5e7eb;margin:12px 0}</style>
</head><body><main><h1>Preparing export…</h1><div class="track"><div id="bar"></div></div><p id="msg">Verifying your browser.</p>
<noscript><p>JavaScript is required to continue.</p></noscript></main>
<script>
(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const enc = new TextEncoder();
  const ok = (d, bits) => { let i = 0; while (bits >= 8) { if (d[i++] !== 0) return false; bits -= 8; } return bits === 0 || (d[i] >> (8 - bits)) === 0; };
  let tel = "";
  try {
    let tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    tel = btoa(unescape(encodeURIComponent(JSON.stringify({ wd: navigator.webdriver === true, hc: navigator.hardwareConcurrency || 0,
      lang: navigator.language || "", tz, sw: screen.width, sh: screen.height, pl: navigator.platform || "" }))))
      .replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/, "");
  } catch (e) {}
  const get = async (u) => (await fetch(u, { headers: { Accept: "application/json" } })).json();
  let job = ${data};
  for (;;) {
    document.getElementById("bar").style.width = (job.progress || 0) + "%";
    document.getElementById("msg").textContent = job.message || "";
    if (job.status === "processing") { await sleep((job.poll_after || 5) * 1000); job = await get(job.poll); continue; }
    if (job.status !== "verification_required") break;
    const t0 = performance.now();
    let n = 0;
    for (;;) {
      const d = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(job.challenge + ":" + n)));
      if (ok(d, job.difficulty_bits)) break;
      n++;
    }
    const ms = Math.round(performance.now() - t0);
    job = await get(job.submit.replace("{nonce}", n).replace("{elapsed_ms}", ms) + (tel ? "&${TELEMETRY_PARAM}=" + tel : ""));
  }
})();
</script></body></html>`;
}
