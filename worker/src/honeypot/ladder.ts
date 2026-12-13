// PoW ladder handler for page decoys. Flow per chain (job id):
//   entry            → 200 challenge (step = highest step seen for this IP /
//                       fingerprint / chain, never lower)
//   submit solution  → 202 processing + Retry-After + poll URL
//   poll too early   → 202 again with the remaining Retry-After
//   poll when ready  → 200 next, harder challenge
// Nothing waits on our side: the attacker's CPU and its own sleep do.

import type { Env } from "../env";
import { buildSecurityCard, clientContext, sendCard, type AlertEvent, type ClientContext } from "./alerts";
import { mintCanary } from "./canary";
import { ipTag } from "./crypto";
import type { DecoyRule } from "./decoys";
import type { EffortDelta, EffortResult } from "./effort";
import { headerFingerprint } from "./fingerprint";
import { ledgerAllowed, ledgerEffort, ledgerPeek, ledgerRecord, type HpCategory, type HpDecision } from "./ledger";
import {
  challengeBody, diffFor, duration, effortLine, jobOrigin, jobPath, jsonResponse, ladderPage, mintJob,
  mintToken, parseJobPath, POW_PARAM, powConfig, processingBody, PROGRESS_LEAF, readToken, STATUS_PARAM,
  stepName, telemetryLines, topStep, totalsOf, ttlFor, verifySolve, waitFor, type Claims, type PowConfig,
  type Totals,
} from "./pow";
import { isAllowlisted } from "./shared";

const STATUS_TTL_MS = 24 * 3_600_000;
const KEY_FROM_STEP = 2;

interface Ctx {
  env: Env;
  ctx: ExecutionContext;
  request: Request;
  url: URL;
  rule: DecoyRule;
  cfg: PowConfig;
  top: number;
  now: number;
  requestId: string;
  client: ClientContext;
  exempt: boolean;
  tag: string;
  hfp: string;
  allowed: boolean;
}

interface Accounting {
  decision: HpDecision | null;
  hfp: EffortResult | null;
}

const asTotals = (e: EffortResult | null | undefined): Totals | null =>
  e ? { powMs: e.powMs, waitMs: e.waitMs, reqs: e.reqs } : null;

export async function handleLadder(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  rule: DecoyRule,
  url: URL,
): Promise<Response> {
  // Long signed tokens add nothing to the card's request line.
  const client = {
    ...clientContext(request, url),
    path: `${url.pathname}${url.searchParams.has(POW_PARAM) ? `?${POW_PARAM}=…` : url.searchParams.has(STATUS_PARAM) ? `?${STATUS_PARAM}=…` : ""}`,
  };
  const [tag, hfp] = await Promise.all([ipTag(env, client.ip), headerFingerprint(request)]);
  const cfg = powConfig(env);
  const L: Ctx = {
    env, ctx, request, url, rule, cfg, top: topStep(cfg), now: Date.now(), requestId: crypto.randomUUID(),
    client, exempt: isAllowlisted(env, client.ip), tag, hfp,
    // Burst guard: past 5 requests/min per IP no ledger is touched at all
    // and the client simply gets the top step.
    allowed: await ledgerAllowed(env, tag),
  };

  if (url.searchParams.has(POW_PARAM)) {
    const v = await verifySolve(env, url, tag, L.now);
    if (v.status === "ok") return solved(L, v.claims, v.elapsedMs, v.nonce, v.clientMs);
    // A genuine token that expired or came back from elsewhere keeps its
    // chain and step; anything forged starts over (adaptively).
    return issue(L, { chain: v.claims, floor: v.claims?.k ?? 0, reason: `pow_${v.reason}`, points: v.reason === "expired" ? 0 : 40 });
  }

  const parsed = parseJobPath(rule.prefix, url.pathname);
  if (parsed?.leaf === PROGRESS_LEAF && url.searchParams.has(STATUS_PARAM)) {
    const claims = await readToken(env, url.searchParams.get(STATUS_PARAM) ?? "");
    if (claims && claims.y === "s" && claims.t === tag && claims.p === url.pathname && claims.e > L.now) {
      return (claims.r ?? 0) > L.now ? earlyPoll(L, claims) : nextStep(L, claims);
    }
    return issue(L, { chain: claims, floor: claims?.k ?? 0, reason: "poll_invalid", points: claims ? 0 : 40 });
  }

  // Entry, or an old job URL replayed: a known chain resumes at its high step.
  let floor = 0;
  let job: string | null = null;
  if (parsed) {
    const origin = await jobOrigin(env, parsed.job);
    if (origin) {
      job = parsed.job;
      if (origin !== tag) floor = (await ledgerPeek(env, origin))?.effortMax ?? 0;
    }
  }
  const wantsHtml = (request.headers.get("accept") ?? "").includes("text/html");
  return issue(L, { job, floor, reason: null, points: rule.points, wantsHtml });
}

function event(L: Ctx, category: HpCategory, points: number, effort: EffortDelta, immediate = false) {
  return {
    ip: L.client.ip, category, points, path: `${L.request.method} ${L.url.pathname}`, ua: L.client.ua,
    immediate, exempt: L.exempt, effort,
  };
}

async function account(L: Ctx, category: HpCategory, points: number, delta: EffortDelta, immediate = false): Promise<Accounting> {
  if (!L.allowed) return { decision: null, hfp: null };
  const [hfp, decision] = await Promise.all([
    ledgerEffort(L.env, L.hfp, delta),
    ledgerRecord(L.env, L.tag, event(L, category, points, delta, immediate)),
  ]);
  return { decision, hfp };
}

async function issue(
  L: Ctx,
  o: { chain?: Claims | null; job?: string | null; floor: number; reason: string | null; points: number; wantsHtml?: boolean },
): Promise<Response> {
  const chain = o.chain ?? null;
  const totals = chain ? totalsOf(chain) : { powMs: 0, waitMs: 0, reqs: 0 };
  totals.reqs += 1;
  let acc: Accounting = { decision: null, hfp: null };
  let start = L.top;
  if (L.allowed) {
    // The fingerprint's highest step becomes the IP's floor (sequential on purpose).
    const hfp = await ledgerEffort(L.env, L.hfp, { phase: "issue", floor: o.floor, top: L.top });
    const decision = await ledgerRecord(L.env, L.tag,
      event(L, "decoy", o.points, { phase: "issue", floor: hfp?.start ?? o.floor, top: L.top }));
    acc = { decision, hfp };
    start = decision?.effort?.start ?? hfp?.start ?? o.floor;
  }
  const job = chain?.j ?? o.job ?? (await mintJob(L.env, L.tag));
  return challenge(L, job, start, totals, acc, {
    event: "issue",
    reasons: [`decoy:${L.rule.kind}`, ...(o.reason ? [o.reason] : []), ...(L.allowed ? [] : ["burst_top_step"])],
    title: `PoW 사다리 진입 ${L.url.pathname}`,
    wantsHtml: o.wantsHtml ?? false,
  });
}

async function nextStep(L: Ctx, claims: Claims): Promise<Response> {
  const waited = Math.max(0, L.now - claims.i);
  const totals = totalsOf(claims);
  totals.waitMs += waited;
  totals.reqs += 1;
  const acc = await account(L, "decoy", 0, { phase: "next", step: claims.k, ms: waited, top: L.top });
  const start = acc.decision?.effort?.start ?? claims.k;
  return challenge(L, claims.j, start, totals, acc, {
    event: "next", reasons: ["pow_poll_ready"], title: `PoW ${start + 1}단계 대기 후 재요청`, waitMs: waited,
  });
}

async function challenge(
  L: Ctx,
  job: string,
  step: number,
  totals: Totals,
  acc: Accounting,
  o: { event: string; reasons: string[]; title: string; wantsHtml?: boolean; waitMs?: number },
): Promise<Response> {
  const diff = diffFor(L.cfg, step);
  const submitPath = jobPath(L.rule.prefix, job, stepName(L.cfg, step));
  const expiresAt = L.now + ttlFor(diff);
  const token = await mintToken(L.env, {
    y: "c", p: submitPath, t: L.tag, j: job, k: step, d: diff, i: L.now, e: expiresAt,
    o: [totals.powMs, totals.waitMs, totals.reqs],
  });
  const body = challengeBody(L.cfg, { job, step, diff, token, submitPath, expiresAt });
  const lines = [
    `다음 단계 ${step + 1} · 난이도 ${diff}bit${acc.decision?.effort?.capped ? " (동시 진행 상한 → 최고 단계)" : ""}`,
    ...(o.waitMs !== undefined ? [`폴링 대기 wait_ms=${o.waitMs}(${duration(o.waitMs)})`] : []),
  ];
  await report(L, o.event, { job, step, diff, totals, acc, waitMs: o.waitMs, reasons: o.reasons, title: o.title, lines });
  if (o.wantsHtml) {
    return new Response(ladderPage(body), {
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
  return jsonResponse(body, 200);
}

async function solved(L: Ctx, claims: Claims, elapsedMs: number, nonce: number, clientMs: number): Promise<Response> {
  const totals = totalsOf(claims);
  totals.powMs += elapsedMs;
  totals.reqs += 1;
  const next = claims.k + 1;
  const wait = waitFor(L.cfg, claims.k);
  const pollPath = jobPath(L.rule.prefix, claims.j, PROGRESS_LEAF);
  const readyAt = L.now + wait * 1000;
  const status = await mintToken(L.env, {
    y: "s", p: pollPath, t: L.tag, j: claims.j, k: next, i: L.now, r: readyAt, e: readyAt + STATUS_TTL_MS,
    o: [totals.powMs, totals.waitMs, totals.reqs],
  });
  const pollUrl = `${pollPath}?${STATUS_PARAM}=${status}`;
  const acc = await account(L, "pow", 20, { phase: "solve", step: claims.k, ms: elapsedMs, top: L.top }, true);

  // A "temporary key" from step 3 on: a canary that names this IP if used.
  const extra = next >= KEY_FROM_STEP
    ? { temporary_access_key: await mintCanary(L.env, "ffk_live", L.tag), key_usage: "X-API-Key for /api/v1/exports/{job}" }
    : {};
  const body = processingBody(L.cfg, claims.j, next, wait, pollUrl, extra);
  const hashes = nonce + 1;
  const rate = elapsedMs > 0 ? Math.round((hashes * 1000) / elapsedMs) : 0;
  await report(L, "solve", {
    job: claims.j, step: claims.k, diff: claims.d ?? 0, totals, acc, elapsedMs,
    reasons: ["pow_solved"],
    title: `PoW ${claims.k + 1}단계 풀이 · ${claims.d}bit`,
    lines: [
      `단계 ${claims.k + 1} · 난이도 ${claims.d}bit · elapsed_ms=${elapsedMs}(${duration(elapsedMs)})`,
      `시도 ${hashes.toLocaleString("en-US")}회 · 약 ${rate.toLocaleString("en-US")} H/s · 클라이언트 보고 ${clientMs}ms`,
      `다음: ${wait}초 뒤 폴링 → ${next + 1}단계 ${diffFor(L.cfg, next)}bit`,
    ],
    telemetry: telemetryLines(L.url),
    critical: true,
  });
  return jsonResponse(body, 202, { "Retry-After": String(wait), Location: pollUrl });
}

async function earlyPoll(L: Ctx, claims: Claims): Promise<Response> {
  const remaining = Math.max(1, Math.ceil(((claims.r ?? L.now) - L.now) / 1000));
  // IP only (no fingerprint write): an impatient poller costs one ledger
  // call at most, and the burst guard stops even that.
  const decision = L.allowed
    ? await ledgerRecord(L.env, L.tag, event(L, "decoy", 0, { phase: "poll", top: L.top }))
    : null;
  const pollUrl = `${L.url.pathname}${L.url.search}`;
  console.info("security.honeypot.pow", {
    event: "poll_early", requestId: L.requestId, kind: L.rule.kind, ipTag: L.tag, hfp: L.hfp, chain: claims.j,
    step: claims.k + 1, retry_after_s: remaining, ip_requests: decision?.effort?.reqs ?? null,
  });
  return jsonResponse(processingBody(L.cfg, claims.j, claims.k, remaining, pollUrl), 202, {
    "Retry-After": String(remaining),
    Location: pollUrl,
  });
}

async function report(
  L: Ctx,
  name: string,
  f: {
    job: string; step: number; diff: number; totals: Totals; acc: Accounting; reasons: string[]; title: string;
    lines: string[]; elapsedMs?: number; waitMs?: number; telemetry?: string[]; critical?: boolean;
  },
): Promise<void> {
  const ip = asTotals(f.acc.decision?.effort);
  const hfp = asTotals(f.acc.hfp);
  console.info("security.honeypot.pow", {
    event: name,
    requestId: L.requestId,
    kind: L.rule.kind,
    ipTag: L.tag,
    hfp: L.hfp,
    chain: f.job,
    step: f.step + 1,
    diff: f.diff,
    elapsed_ms: f.elapsedMs ?? null,
    wait_ms: f.waitMs ?? null,
    ip_pow_ms: ip?.powMs ?? null,
    ip_wait_ms: ip?.waitMs ?? null,
    ip_requests: ip?.reqs ?? null,
    hfp_pow_ms: hfp?.powMs ?? null,
    hfp_wait_ms: hfp?.waitMs ?? null,
    hfp_requests: hfp?.reqs ?? null,
    chain_pow_ms: f.totals.powMs,
    chain_wait_ms: f.totals.waitMs,
    chain_requests: f.totals.reqs,
    reasons: f.reasons,
    country: L.client.country || null,
    asn: L.client.asn || null,
  });

  const d = f.acc.decision;
  if (!d?.alert) return;
  const lines = [
    ...f.lines,
    ...(ip ? [effortLine("IP 누적", ip)] : []),
    ...(hfp ? [effortLine(`HFP ${L.hfp} 누적`, hfp)] : []),
    effortLine(`체인 ${f.job.slice(0, 16)}… 누적`, f.totals),
  ];
  const ev: AlertEvent = {
    title: d.newlyBlocked ? `차단 시작 · ${f.title}` : f.title,
    severity: d.newlyBlocked ? "block" : f.critical ? "warn" : "info",
    reasons: f.reasons,
    powLines: lines,
    telemetry: f.telemetry,
    exempt: L.exempt,
    requestId: L.requestId,
  };
  await sendCard(L.env, L.ctx, buildSecurityCard(L.client, ev, d, L.now), Boolean(f.critical) || d.newlyBlocked);
}
