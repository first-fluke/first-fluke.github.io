// Per-IP honeypot ledger stored in the existing CONTACT_LIMITS Durable Object
// class (one object per keyed IP tag, plus one for flagged payloads), so no
// new class or migration is needed and `wrangler rollback` stays possible.
//
// The record keeps the raw IP because the #security-alerts card needs it for
// canary origin lookups; it is deleted 7 days after the last event.

import {
  claimDailyDigest,
  markDailyDigestSent,
  markSurgeAlertFailed,
  markSurgeAlertSent,
  pruneDigest,
  recordDigestEvent,
  releaseDailyDigest,
  type DigestEvent,
} from "./digest";
import { applyEffort, effortLive, type EffortDelta, type EffortResult, type EffortStats } from "./effort";

const minute = 60_000;
const hour = 60 * minute;

export const BLOCK_SCORE = 100;
export const BLOCK_MS = 2 * hour;
const MAX_BLOCK_MS = 24 * hour;
const DECAY_PER_HOUR = 10;
export const RETENTION_MS = 7 * 24 * hour;
export const COOLDOWN_MS = 5 * minute;
export const IMMEDIATE_COOLDOWN_MS = 15_000;
const MAX_PATHS = 8;
const MAX_UAS = 6;
const MAX_PAYLOADS = 500;

export type HpCategory = "decoy" | "fake_submit" | "credential" | "pow" | "canary_reuse";

export interface HpEvent {
  ip: string;
  category: HpCategory;
  points: number;
  path: string;
  ua: string;
  immediate: boolean;
  exempt: boolean;
  effort?: EffortDelta;
}

export interface HpDecision {
  firstSeen: boolean;
  score: number;
  hits: number;
  blocked: boolean;
  blockedUntil: number;
  newlyBlocked: boolean;
  alert: boolean;
  suppressed: number;
  recentPaths: string[];
  uaCount: number;
  fakeSubmits: number;
  effort: EffortResult | null;
}

export interface HpPeek {
  exists: boolean;
  ip: string | null;
  blocked: boolean;
  blockedUntil: number;
  score: number;
  fakeSubmits: number;
  effortMax: number;
}

interface HpRecord {
  ip: string;
  firstAt: number;
  lastAt: number;
  score: number;
  scoreAt: number;
  hits: number;
  fakeSubmits: number;
  blockedUntil: number;
  blockCount: number;
  paths: string[];
  uas: string[];
  alerts: Record<string, number>;
  suppressed: Record<string, number>;
  effort?: EffortStats;
}

interface Txn {
  get<T>(key: string): Promise<T | undefined>;
  put(key: string, value: unknown): Promise<void>;
  delete(key: string): Promise<boolean>;
  setAlarm(at: number): Promise<void>;
}

export interface LedgerStorage {
  transaction<T>(fn: (txn: Txn) => Promise<T>): Promise<T>;
}

function decayed(rec: HpRecord, now: number): number {
  const hours = Math.max(0, now - rec.scoreAt) / hour;
  return Math.max(0, rec.score - Math.floor(hours * DECAY_PER_HOUR));
}

function live(rec: HpRecord | undefined, now: number): rec is HpRecord {
  return Boolean(rec) && (rec as HpRecord).lastAt + RETENTION_MS > now;
}

export async function recordEvent(
  storage: LedgerStorage,
  ev: HpEvent,
  now = Date.now(),
): Promise<HpDecision> {
  return storage.transaction(async (txn) => {
    const prior = await txn.get<HpRecord>("hp");
    const firstSeen = !live(prior, now);
    const rec: HpRecord = firstSeen
      ? {
          ip: ev.ip, firstAt: now, lastAt: now, score: 0, scoreAt: now, hits: 0,
          fakeSubmits: 0, blockedUntil: 0, blockCount: 0, paths: [], uas: [],
          alerts: {}, suppressed: {},
        }
      : (prior as HpRecord);

    rec.score = decayed(rec, now) + (ev.exempt ? 0 : Math.max(0, ev.points));
    rec.scoreAt = now;
    rec.ip = ev.ip;
    rec.lastAt = now;
    rec.hits += 1;
    if (ev.category === "fake_submit") rec.fakeSubmits += 1;
    rec.paths = [...rec.paths, ev.path.slice(0, 120)].slice(-MAX_PATHS);
    const ua = ev.ua.slice(0, 200);
    if (ua && !rec.uas.includes(ua)) rec.uas = [...rec.uas, ua].slice(-MAX_UAS);

    const wasBlocked = rec.blockedUntil > now;
    let newlyBlocked = false;
    if (!ev.exempt && !wasBlocked && rec.score >= BLOCK_SCORE) {
      rec.blockCount += 1;
      rec.blockedUntil = now + Math.min(BLOCK_MS * 2 ** (rec.blockCount - 1), MAX_BLOCK_MS);
      newlyBlocked = true;
    }
    if (ev.exempt) rec.blockedUntil = 0;

    let effort: EffortResult | null = null;
    if (ev.effort) {
      // A blocked IP still gets puzzles on PoW decoys, at the top step.
      const delta = { ...ev.effort, forceTop: ev.effort.forceTop || rec.blockedUntil > now };
      const applied = applyEffort(rec.effort, delta, now);
      rec.effort = applied.stats;
      effort = applied.result;
    }

    // Only immediate-tier events (fake key reuse, cross-IP canary, PoW solve,
    // blocked sensitive action) fire real-time cards, with a short per-category
    // cooldown to prevent webhook floods. Routine decoy hits, auto-blocks, and
    // repeat hits from blocked IPs roll up into the daily digest without
    // emitting individual or "직전 N건 생략" cards.
    let alert = false;
    let suppressed = 0;
    if (ev.immediate) {
      const slot = ev.category;
      const last = rec.alerts[slot] ?? 0;
      if (now - last >= IMMEDIATE_COOLDOWN_MS) {
        suppressed = rec.suppressed[slot] ?? 0;
        rec.suppressed[slot] = 0;
        rec.alerts[slot] = now;
        alert = true;
      } else {
        rec.suppressed[slot] = (rec.suppressed[slot] ?? 0) + 1;
      }
    }

    await txn.put("hp", rec);
    await txn.setAlarm(now + RETENTION_MS);
    return {
      firstSeen,
      score: rec.score,
      hits: rec.hits,
      blocked: rec.blockedUntil > now,
      blockedUntil: rec.blockedUntil,
      newlyBlocked,
      alert,
      suppressed,
      recentPaths: rec.paths.slice(-5),
      uaCount: rec.uas.length,
      fakeSubmits: rec.fakeSubmits,
      effort,
    };
  });
}

export async function peekRecord(storage: LedgerStorage, now = Date.now()): Promise<HpPeek> {
  return storage.transaction(async (txn) => {
    const rec = await txn.get<HpRecord>("hp");
    if (!live(rec, now)) {
      return { exists: false, ip: null, blocked: false, blockedUntil: 0, score: 0, fakeSubmits: 0, effortMax: 0 };
    }
    return {
      exists: true,
      ip: rec.ip,
      blocked: rec.blockedUntil > now,
      blockedUntil: rec.blockedUntil,
      score: decayed(rec, now),
      fakeSubmits: rec.fakeSubmits,
      effortMax: effortLive(rec.effort, now) ? (rec.effort as EffortStats).max : 0,
    };
  });
}

// Flagged contact payloads (normalised message hashes) shared across IPs so a
// bot that rotates addresses but replays the same text is still caught.
export async function checkPayload(
  storage: LedgerStorage,
  hash: string,
  flag: boolean,
  now = Date.now(),
): Promise<boolean> {
  return storage.transaction(async (txn) => {
    const all = (await txn.get<Record<string, number>>("payloads")) ?? {};
    const seen = (all[hash] ?? 0) + RETENTION_MS > now;
    if (flag) {
      all[hash] = now;
      const fresh = Object.entries(all)
        .filter(([, at]) => at + RETENTION_MS > now)
        .sort((a, b) => a[1] - b[1])
        .slice(-MAX_PAYLOADS);
      await txn.put("payloads", Object.fromEntries(fresh));
      await txn.setAlarm(now + RETENTION_MS);
    }
    return seen;
  });
}

// Effort for one header fingerprint (object "hp:f:<hfp>"), shared by every IP
// the same tool rotates through.
export async function recordEffort(
  storage: LedgerStorage,
  delta: EffortDelta,
  now = Date.now(),
): Promise<EffortResult> {
  return storage.transaction(async (txn) => {
    const applied = applyEffort(await txn.get<EffortStats>("effort"), delta, now);
    await txn.put("effort", applied.stats);
    await txn.setAlarm(now + RETENTION_MS);
    return applied.result;
  });
}

export async function pruneLedger(storage: LedgerStorage, now = Date.now()): Promise<void> {
  await storage.transaction(async (txn) => {
    const effort = await txn.get<EffortStats>("effort");
    if (effort && !effortLive(effort, now)) await txn.delete("effort");
    const rec = await txn.get<HpRecord>("hp");
    if (rec && !live(rec, now)) await txn.delete("hp");
    const all = await txn.get<Record<string, number>>("payloads");
    if (all) {
      const fresh = Object.entries(all).filter(([, at]) => at + RETENTION_MS > now);
      if (fresh.length === 0) await txn.delete("payloads");
      else await txn.put("payloads", Object.fromEntries(fresh));
    }
  });
  await pruneDigest(storage, now);
}

// ─── Durable Object side: request router ──────────────────────────────────────

export async function handleLedgerRequest(
  storage: LedgerStorage,
  pathname: string,
  request: Request,
): Promise<Response> {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (pathname === "/hp/record") {
    return Response.json(await recordEvent(storage, body as unknown as HpEvent));
  }
  if (pathname === "/hp/peek") {
    return Response.json(await peekRecord(storage));
  }
  if (pathname === "/hp/effort") {
    return Response.json(await recordEffort(storage, body as unknown as EffortDelta));
  }
  if (pathname === "/hp/payload" && typeof body.hash === "string") {
    return Response.json({ seen: await checkPayload(storage, body.hash, body.flag === true) });
  }
  if (pathname === "/hp/digest/record") {
    return Response.json(await recordDigestEvent(storage, body as unknown as DigestEvent));
  }
  if (pathname === "/hp/digest/claim" && typeof body.day === "string") {
    const now = typeof body.now === "number" ? body.now : Date.now();
    return Response.json(await claimDailyDigest(storage, body.day, now));
  }
  if (pathname === "/hp/digest/mark-sent" && typeof body.day === "string") {
    const now = typeof body.now === "number" ? body.now : Date.now();
    await markDailyDigestSent(storage, body.day, now);
    return Response.json({ ok: true });
  }
  if (pathname === "/hp/digest/release" && typeof body.day === "string") {
    const now = typeof body.now === "number" ? body.now : Date.now();
    await releaseDailyDigest(storage, body.day, now);
    return Response.json({ ok: true });
  }
  if (pathname === "/hp/digest/surge-sent" && typeof body.day === "string") {
    const now = typeof body.now === "number" ? body.now : Date.now();
    await markSurgeAlertSent(storage, body.day, now);
    return Response.json({ ok: true });
  }
  if (pathname === "/hp/digest/surge-failed") {
    const now = typeof body.now === "number" ? body.now : Date.now();
    await markSurgeAlertFailed(storage, now);
    return Response.json({ ok: true });
  }
  return new Response(null, { status: 404 });
}

// ─── Worker side: client helpers (fail open) ─────────────────────────────────

interface LedgerEnv {
  CONTACT_LIMITS: DurableObjectNamespace;
  RATE_LIMIT_BURST: RateLimit;
}

// Caps ledger writes at 5/min per IP per edge (reusing the burst limiter under
// an "hp:" key) so a fast scanner cannot burn the Durable Object quota.
export async function ledgerAllowed(env: LedgerEnv, tag: string): Promise<boolean> {
  try {
    return (await env.RATE_LIMIT_BURST.limit({ key: `hp:ip:${tag}` })).success;
  } catch {
    return true;
  }
}

async function call<T>(env: LedgerEnv, name: string, path: string, body: unknown): Promise<T | null> {
  try {
    const stub = env.CONTACT_LIMITS.getByName(name);
    const res = await stub.fetch(`https://limits.internal${path}`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch (err) {
    console.error("[honeypot] ledger call failed", {
      path,
      error: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

export function ledgerRecord(env: LedgerEnv, tag: string, ev: HpEvent): Promise<HpDecision | null> {
  return call<HpDecision>(env, `hp:${tag}`, "/hp/record", ev);
}

export function ledgerPeek(env: LedgerEnv, tag: string): Promise<HpPeek | null> {
  return call<HpPeek>(env, `hp:${tag}`, "/hp/peek", {});
}

export function ledgerEffort(env: LedgerEnv, hfp: string, delta: EffortDelta): Promise<EffortResult | null> {
  return call<EffortResult>(env, `hp:f:${hfp}`, "/hp/effort", delta);
}

export async function payloadSeen(env: LedgerEnv, hash: string, flag: boolean): Promise<boolean> {
  const res = await call<{ seen: boolean }>(env, "hp:payloads", "/hp/payload", { hash, flag });
  return res?.seen === true;
}
