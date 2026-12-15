// Daily #security-alerts digest aggregation and mass-scan surge tracking.
// Stored inside the existing CONTACT_LIMITS Durable Object class under the
// single name "hp:digest" — no new DO class, migration, or KV namespace.

import type { Env } from "../env";
import { buildDailyDigestCard, buildSurgeCard, postCard, type ClientContext } from "./alerts";
import type { HpCategory, LedgerStorage } from "./ledger";
import { surgeConfig, type ImmediateReason } from "./policy";

export const KST_OFFSET_MS = 9 * 3_600_000;
const DAY_MS = 24 * 3_600_000;
const HOUR_MS = 3_600_000;
export const DIGEST_RETENTION_DAYS = 7;
export const CLAIM_LEASE_MS = 60_000;
export const SURGE_RETRY_BACKOFF_MS = 30_000;
export const DAILY_DIGEST_CRON = "0 0 * * *"; // 09:00 KST (UTC+9)
const DIGEST_RETRY_WINDOW_MINUTES = 30; // 09:00–09:30 KST catch-up via */5 cron

const MAX_IP_ENTRIES = 500;
export const MAX_SEEN_TAGS = 2_000;
const MAX_GEO_ENTRIES = 200;
const MAX_PATH_ENTRIES = 200;
const MAX_SURGE_TRACKED = 500;

const DAYS_KEY = "digest:days";
const SURGE_KEY = "digest:surge";

export interface CountEntry {
  key: string;
  count: number;
}

export interface DailyBucket {
  day: string;
  totalEvents: number;
  exemptEvents: number;
  blockedEvents: number;
  immediateAlerts: number;
  immediateByReason: Record<string, number>;
  categories: Record<string, number>;
  ipCounts: Record<string, number>;
  seenTags: string[];
  uniqueIpsCapped?: boolean;
  geoCounts: Record<string, number>;
  pathCounts: Record<string, number>;
  claimingUntil?: number;
  sentAt?: number;
}

export interface SurgeEntry {
  at: number;
  ip: string;
  geo?: string;
}

export interface SurgeState {
  active: boolean;
  startedAt: number;
  peakIps: number;
  alertedAt?: number;
  alertClaimUntil?: number;
  ips: Record<string, SurgeEntry>;
}

export interface DigestEvent {
  ip: string;
  ipTag: string;
  country: string;
  asn: string;
  path: string;
  category: HpCategory;
  blocked: boolean;
  exempt: boolean;
  immediateSent: boolean;
  immediateReason: ImmediateReason | null;
  surgeThreshold: number;
  surgeWindowMs: number;
}

export interface DigestRecordResult {
  day: string;
  surgeStarted: boolean;
  surgeUniqueIps: number;
  surgeWindowMs: number;
  surgeThreshold: number;
  topGeo: CountEntry[];
  sampleIps: string[];
}

export interface DailyDigestSummary {
  day: string;
  totalEvents: number;
  uniqueIps: number;
  uniqueIpsCapped: boolean;
  exemptEvents: number;
  blockedEvents: number;
  immediateAlerts: number;
  immediateByReason: Record<string, number>;
  categories: Record<string, number>;
  topGeo: CountEntry[];
  topIps: CountEntry[];
  topPaths: CountEntry[];
}

export interface DigestClaimResult {
  send: boolean;
  reason: "claimed" | "already_sent" | "in_flight";
  summary: DailyDigestSummary;
}

// ─── KST calendar & geo helpers ──────────────────────────────────────────────

export function kstDay(ms: number): string {
  return new Date(ms + KST_OFFSET_MS).toISOString().slice(0, 10);
}

export function previousKstDay(ms: number): string {
  return kstDay(ms - DAY_MS);
}

export function kstParts(ms: number): { day: string; hour: number; minute: number } {
  const d = new Date(ms + KST_OFFSET_MS);
  return {
    day: d.toISOString().slice(0, 10),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
  };
}

function ipPrefix(ip: string): string {
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.\d{1,3}$/.exec(ip);
  if (v4) return `${v4[1]}.${v4[2]}.${v4[3]}.0/24`;
  if (ip.includes(":")) {
    const parts = ip.split(":").filter(Boolean).slice(0, 3);
    if (parts.length > 0) return `${parts.join(":")}::/48`;
  }
  return "";
}

export function geoKey(country: string, asn: string, ip: string): string {
  const c = country.trim().toUpperCase();
  const a = asn.trim().replace(/^AS/i, "");
  if (c && a) return `${c}/AS${a}`;
  if (c) return c;
  if (a) return `AS${a}`;
  return ipPrefix(ip) || "미확인";
}

function emptyBucket(day: string): DailyBucket {
  return {
    day,
    totalEvents: 0,
    exemptEvents: 0,
    blockedEvents: 0,
    immediateAlerts: 0,
    immediateByReason: {},
    categories: {},
    ipCounts: {},
    seenTags: [],
    uniqueIpsCapped: false,
    geoCounts: {},
    pathCounts: {},
  };
}

// Misra-Gries bounded heavy-hitter counter: never inflates one-off entries,
// keeps map size <= cap, and guarantees sustained heavy hitters surface to top.
export function incrementBounded(map: Record<string, number>, key: string, cap: number): void {
  if (!key || cap <= 0) return;
  if (Object.prototype.hasOwnProperty.call(map, key)) {
    map[key] += 1;
    return;
  }
  const keys = Object.keys(map);
  if (keys.length < cap) {
    map[key] = 1;
    return;
  }
  for (const k of keys) {
    if (map[k] <= 1) delete map[k];
    else map[k] -= 1;
  }
}

export function topEntries(map: Record<string, number>, limit: number): CountEntry[] {
  return Object.entries(map)
    .sort((a, b) => (b[1] !== a[1] ? b[1] - a[1] : a[0].localeCompare(b[0])))
    .slice(0, limit)
    .map(([key, count]) => ({ key, count }));
}

export function summarizeBucket(day: string, bucket: DailyBucket | undefined): DailyDigestSummary {
  const b = bucket ?? emptyBucket(day);
  return {
    day,
    totalEvents: b.totalEvents,
    uniqueIps: b.seenTags.length,
    uniqueIpsCapped: Boolean(b.uniqueIpsCapped),
    exemptEvents: b.exemptEvents,
    blockedEvents: b.blockedEvents,
    immediateAlerts: b.immediateAlerts,
    immediateByReason: { ...b.immediateByReason },
    categories: { ...b.categories },
    topGeo: topEntries(b.geoCounts, 3),
    topIps: topEntries(b.ipCounts, 5),
    topPaths: topEntries(b.pathCounts, 5),
  };
}

function pruneOldDays(days: Record<string, DailyBucket>, now: number): Record<string, DailyBucket> {
  const cutoff = kstDay(now - DIGEST_RETENTION_DAYS * DAY_MS);
  const kept: Record<string, DailyBucket> = {};
  for (const [day, bucket] of Object.entries(days)) {
    if (day >= cutoff) kept[day] = bucket;
  }
  return kept;
}

// ─── Durable Object storage operations ───────────────────────────────────────

export async function recordDigestEvent(
  storage: LedgerStorage,
  ev: DigestEvent,
  now = Date.now(),
): Promise<DigestRecordResult> {
  return storage.transaction(async (txn) => {
    const days = pruneOldDays((await txn.get<Record<string, DailyBucket>>(DAYS_KEY)) ?? {}, now);
    const day = kstDay(now);
    const bucket = days[day] ?? emptyBucket(day);

    bucket.totalEvents += 1;
    if (ev.exempt) bucket.exemptEvents += 1;
    if (ev.blocked) bucket.blockedEvents += 1;
    bucket.categories[ev.category] = (bucket.categories[ev.category] ?? 0) + 1;

    const shortTag = ev.ipTag.slice(0, 8);
    if (shortTag && !bucket.seenTags.includes(shortTag)) {
      if (bucket.seenTags.length < MAX_SEEN_TAGS) bucket.seenTags.push(shortTag);
      else bucket.uniqueIpsCapped = true;
    }

    const geo = geoKey(ev.country, ev.asn, ev.ip);
    incrementBounded(bucket.ipCounts, ev.ip.slice(0, 64), MAX_IP_ENTRIES);
    incrementBounded(bucket.geoCounts, geo, MAX_GEO_ENTRIES);
    incrementBounded(bucket.pathCounts, ev.path.slice(0, 120), MAX_PATH_ENTRIES);

    if (ev.immediateSent) {
      bucket.immediateAlerts += 1;
      if (ev.immediateReason) {
        bucket.immediateByReason[ev.immediateReason] =
          (bucket.immediateByReason[ev.immediateReason] ?? 0) + 1;
      }
    }

    const surge: SurgeState = (await txn.get<SurgeState>(SURGE_KEY)) ?? {
      active: false,
      startedAt: 0,
      peakIps: 0,
      ips: {},
    };
    let surgeStarted = false;
    let surgeUniqueIps = 0;
    let sampleIps: string[] = [];
    let surgeTopGeo: CountEntry[] = [];

    if (ev.surgeThreshold > 0 && ev.surgeWindowMs > 0 && !ev.exempt) {
      const cutoff = now - ev.surgeWindowMs;
      for (const [tag, entry] of Object.entries(surge.ips)) {
        const seenAt = typeof entry === "number" ? entry : entry.at;
        if (seenAt <= cutoff) delete surge.ips[tag];
      }
      // Hysteresis: clear active state only after the wave genuinely subsides
      // so traffic hovering around the threshold does not flap alerts.
      const endThreshold = Math.floor(ev.surgeThreshold / 2);
      if (surge.active && Object.keys(surge.ips).length <= endThreshold) {
        surge.active = false;
        surge.startedAt = 0;
        surge.peakIps = 0;
        delete surge.alertedAt;
        delete surge.alertClaimUntil;
      }

      const cap = Math.max(MAX_SURGE_TRACKED, ev.surgeThreshold * 2);
      if (!Object.prototype.hasOwnProperty.call(surge.ips, ev.ipTag)) {
        const entries = Object.entries(surge.ips);
        if (entries.length >= cap) {
          let oldestTag = entries[0][0];
          let oldestAt = typeof entries[0][1] === "number" ? entries[0][1] : entries[0][1].at;
          for (const [t, entry] of entries) {
            const at = typeof entry === "number" ? entry : entry.at;
            if (at < oldestAt) {
              oldestAt = at;
              oldestTag = t;
            }
          }
          delete surge.ips[oldestTag];
        }
      }
      surge.ips[ev.ipTag] = { at: now, ip: ev.ip.slice(0, 64), geo };
      surgeUniqueIps = Object.keys(surge.ips).length;

      if (surgeUniqueIps > ev.surgeThreshold) {
        if (!surge.active) {
          surge.active = true;
          surge.startedAt = now;
          surge.peakIps = surgeUniqueIps;
          delete surge.alertedAt;
          delete surge.alertClaimUntil;
        } else {
          surge.peakIps = Math.max(surge.peakIps, surgeUniqueIps);
        }

        // Separate wave activation from alert delivery: claim delivery with a
        // lease so concurrent requests do not double-send, while a failed
        // webhook delivery can retry after SURGE_RETRY_BACKOFF_MS.
        if (!surge.alertedAt && !(surge.alertClaimUntil && surge.alertClaimUntil > now)) {
          surge.alertClaimUntil = now + CLAIM_LEASE_MS;
          surgeStarted = true;
          const activeEntries = Object.values(surge.ips).filter(
            (e): e is SurgeEntry => typeof e === "object" && Boolean(e.ip),
          );
          sampleIps = activeEntries
            .sort((a, b) => b.at - a.at)
            .slice(0, 5)
            .map((e) => e.ip);
          const windowGeo: Record<string, number> = {};
          for (const entry of activeEntries) {
            if (entry.geo) windowGeo[entry.geo] = (windowGeo[entry.geo] ?? 0) + 1;
          }
          surgeTopGeo = topEntries(windowGeo, 3);
        }
      } else if (surge.active) {
        surge.peakIps = Math.max(surge.peakIps, surgeUniqueIps);
      }
    }

    days[day] = bucket;
    await txn.put(DAYS_KEY, days);
    await txn.put(SURGE_KEY, surge);
    await txn.setAlarm(now + DIGEST_RETENTION_DAYS * DAY_MS);

    return {
      day,
      surgeStarted,
      surgeUniqueIps,
      surgeWindowMs: ev.surgeWindowMs,
      surgeThreshold: ev.surgeThreshold,
      topGeo: surgeTopGeo,
      sampleIps,
    };
  });
}

export async function claimDailyDigest(
  storage: LedgerStorage,
  day: string,
  now = Date.now(),
): Promise<DigestClaimResult> {
  return storage.transaction(async (txn) => {
    const days = pruneOldDays((await txn.get<Record<string, DailyBucket>>(DAYS_KEY)) ?? {}, now);
    const bucket = days[day] ?? emptyBucket(day);
    const summary = summarizeBucket(day, bucket);

    if (bucket.sentAt) {
      return { send: false, reason: "already_sent", summary };
    }
    if (bucket.claimingUntil && bucket.claimingUntil > now) {
      return { send: false, reason: "in_flight", summary };
    }

    bucket.claimingUntil = now + CLAIM_LEASE_MS;
    days[day] = bucket;
    await txn.put(DAYS_KEY, days);
    await txn.setAlarm(now + DIGEST_RETENTION_DAYS * DAY_MS);
    return { send: true, reason: "claimed", summary };
  });
}

export async function markDailyDigestSent(
  storage: LedgerStorage,
  day: string,
  now = Date.now(),
): Promise<void> {
  await storage.transaction(async (txn) => {
    const days = pruneOldDays((await txn.get<Record<string, DailyBucket>>(DAYS_KEY)) ?? {}, now);
    const bucket = days[day] ?? emptyBucket(day);
    bucket.sentAt = now;
    delete bucket.claimingUntil;
    days[day] = bucket;
    await txn.put(DAYS_KEY, days);
    await txn.setAlarm(now + DIGEST_RETENTION_DAYS * DAY_MS);
  });
}

export async function releaseDailyDigest(
  storage: LedgerStorage,
  day: string,
  now = Date.now(),
): Promise<void> {
  await storage.transaction(async (txn) => {
    const days = pruneOldDays((await txn.get<Record<string, DailyBucket>>(DAYS_KEY)) ?? {}, now);
    const bucket = days[day];
    if (!bucket) return;
    delete bucket.claimingUntil;
    days[day] = bucket;
    await txn.put(DAYS_KEY, days);
  });
}

export async function markSurgeAlertSent(
  storage: LedgerStorage,
  day: string,
  now = Date.now(),
): Promise<void> {
  await storage.transaction(async (txn) => {
    const surge = await txn.get<SurgeState>(SURGE_KEY);
    if (surge) {
      surge.alertedAt = now;
      delete surge.alertClaimUntil;
      await txn.put(SURGE_KEY, surge);
    }
    const days = pruneOldDays((await txn.get<Record<string, DailyBucket>>(DAYS_KEY)) ?? {}, now);
    const bucket = days[day] ?? emptyBucket(day);
    bucket.immediateAlerts += 1;
    bucket.immediateByReason.mass_scan_surge =
      (bucket.immediateByReason.mass_scan_surge ?? 0) + 1;
    days[day] = bucket;
    await txn.put(DAYS_KEY, days);
    await txn.setAlarm(now + DIGEST_RETENTION_DAYS * DAY_MS);
  });
}

export async function markSurgeAlertFailed(
  storage: LedgerStorage,
  now = Date.now(),
): Promise<void> {
  await storage.transaction(async (txn) => {
    const surge = await txn.get<SurgeState>(SURGE_KEY);
    if (!surge || surge.alertedAt) return;
    surge.alertClaimUntil = now + SURGE_RETRY_BACKOFF_MS;
    await txn.put(SURGE_KEY, surge);
  });
}

export async function pruneDigest(storage: LedgerStorage, now = Date.now()): Promise<void> {
  await storage.transaction(async (txn) => {
    const days = await txn.get<Record<string, DailyBucket>>(DAYS_KEY);
    if (days) {
      const kept = pruneOldDays(days, now);
      if (Object.keys(kept).length === 0) await txn.delete(DAYS_KEY);
      else await txn.put(DAYS_KEY, kept);
    }
    const surge = await txn.get<SurgeState>(SURGE_KEY);
    if (surge) {
      // Max configurable surge window is 1 hour (3600s).
      const cutoff = now - HOUR_MS;
      for (const [tag, entry] of Object.entries(surge.ips)) {
        const seenAt = typeof entry === "number" ? entry : entry.at;
        if (seenAt <= cutoff) delete surge.ips[tag];
      }
      if (Object.keys(surge.ips).length === 0) {
        await txn.delete(SURGE_KEY);
      } else {
        await txn.put(SURGE_KEY, surge);
      }
    }
  });
}

// ─── Worker-side RPC helpers (fail-open) ─────────────────────────────────────

interface DigestRpcEnv {
  CONTACT_LIMITS: DurableObjectNamespace;
}

async function digestCall<T>(env: DigestRpcEnv, path: string, body: unknown): Promise<T | null> {
  try {
    const stub = env.CONTACT_LIMITS.getByName("hp:digest");
    const res = await stub.fetch(`https://limits.internal${path}`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch (err) {
    console.error("[honeypot] digest call failed", {
      path,
      error: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

export function digestRecord(env: DigestRpcEnv, ev: DigestEvent): Promise<DigestRecordResult | null> {
  return digestCall<DigestRecordResult>(env, "/hp/digest/record", ev);
}

export function digestClaim(
  env: DigestRpcEnv,
  day: string,
  now = Date.now(),
): Promise<DigestClaimResult | null> {
  return digestCall<DigestClaimResult>(env, "/hp/digest/claim", { day, now });
}

export async function digestMarkSent(
  env: DigestRpcEnv,
  day: string,
  now = Date.now(),
): Promise<void> {
  await digestCall(env, "/hp/digest/mark-sent", { day, now });
}

export async function digestRelease(
  env: DigestRpcEnv,
  day: string,
  now = Date.now(),
): Promise<void> {
  await digestCall(env, "/hp/digest/release", { day, now });
}

export async function digestMarkSurgeSent(
  env: DigestRpcEnv,
  day: string,
  now = Date.now(),
): Promise<void> {
  await digestCall(env, "/hp/digest/surge-sent", { day, now });
}

export async function digestMarkSurgeFailed(
  env: DigestRpcEnv,
  now = Date.now(),
): Promise<void> {
  await digestCall(env, "/hp/digest/surge-failed", { now });
}

export async function sendDailyDigest(
  env: Env,
  now = Date.now(),
  opts?: { cron?: string },
): Promise<{ sent: boolean; day: string; reason: string }> {
  const day = previousKstDay(now);
  const webhook = env.SECURITY_ALERTS_DISCORD_WEBHOOK_URL?.trim() ?? "";
  if (!webhook.startsWith("https://")) {
    return { sent: false, day, reason: "no_webhook" };
  }

  const explicit = opts?.cron === DAILY_DIGEST_CRON;
  if (!explicit) {
    const { hour, minute } = kstParts(now);
    if (hour !== 9 || minute >= DIGEST_RETRY_WINDOW_MINUTES) {
      return { sent: false, day, reason: "outside_window" };
    }
  }

  const claim = await digestClaim(env, day, now);
  if (!claim) {
    return { sent: false, day, reason: "ledger_unavailable" };
  }
  if (!claim.send) {
    return { sent: false, day, reason: claim.reason };
  }

  const card = buildDailyDigestCard(claim.summary, now);
  const ok = await postCard(env, card);
  if (!ok) {
    await digestRelease(env, day, now);
    console.warn("[cron] security daily digest delivery failed; lease released", { day });
    return { sent: false, day, reason: "webhook_failed" };
  }

  await digestMarkSent(env, day, now);
  console.info("[cron] security daily digest sent", {
    day,
    totalEvents: claim.summary.totalEvents,
    uniqueIps: claim.summary.uniqueIps,
    immediateAlerts: claim.summary.immediateAlerts,
  });
  return { sent: true, day, reason: "sent" };
}

export function scheduleDigestRecord(
  env: Env,
  ctx: ExecutionContext,
  client: ClientContext,
  opts: {
    ipTag: string;
    path: string;
    category: HpCategory;
    blocked: boolean;
    exempt: boolean;
    recordDigest: boolean;
    immediateCard?: Record<string, unknown>;
    immediateReason: ImmediateReason | null;
    requestId: string;
    now: number;
  },
): void {
  if (!opts.recordDigest && !opts.immediateCard) return;
  const surge = surgeConfig(env);
  ctx.waitUntil(
    (async () => {
      const immediateSent = opts.immediateCard
        ? await postCard(env, opts.immediateCard)
        : false;
      if (!opts.recordDigest && !immediateSent) return;
      const res = await digestRecord(env, {
        ip: client.ip,
        ipTag: opts.ipTag,
        country: client.country,
        asn: client.asn,
        path: opts.path,
        category: opts.category,
        blocked: opts.blocked,
        exempt: opts.exempt,
        immediateSent,
        immediateReason: immediateSent ? opts.immediateReason : null,
        surgeThreshold: surge.uniqueIps,
        surgeWindowMs: surge.windowMs,
      });
      if (!res?.surgeStarted) return;
      console.warn("[honeypot] mass scan surge started", {
        requestId: opts.requestId,
        uniqueIps: res.surgeUniqueIps,
        threshold: res.surgeThreshold,
        windowMs: res.surgeWindowMs,
      });
      const ok = await postCard(env, buildSurgeCard(client, res, opts.requestId, opts.now));
      if (ok) {
        await digestMarkSurgeSent(env, res.day, opts.now);
      } else {
        await digestMarkSurgeFailed(env, opts.now);
      }
    })(),
  );
}
