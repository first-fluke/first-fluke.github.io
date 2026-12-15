// Contact-form bot screen. A flagged submission gets the exact success
// response a real one gets, is never forwarded to dahaejo, and produces a
// #security-alerts card. Real visitors (Turnstile passed, human speed, none
// of the fingerprints below) go through the unchanged pipeline.

import type { Env } from "../env";
import { allowedContactEmail } from "../../../lib/contact/policy";
import { verifyTurnstile, type TurnstileResult } from "../turnstile";
import { buildSecurityCard, clientContext, sendCard } from "./alerts";
import { credentialText, findCanaries, type FoundCanary } from "./canary";
import { ipTag, sha256Hex } from "./crypto";
import { scheduleDigestRecord } from "./digest";
import { ledgerAllowed, ledgerPeek, ledgerRecord, payloadSeen } from "./ledger";
import { classifyAlert, shouldSendImmediateAlert } from "./policy";
import { hold, isAllowlisted, maskValue, tarpitMax } from "./shared";

// Scanner markers seen against dahaejo on 2026-12-13 (qa-probe-*, qm90210 …).
const MARKER_RE = /(?:^|[._\-\s/])(?:qa[-_](?:probe|test|scan)|qm\d{4,}|qz\d{4,})/i;
const TRAILING_TS_RE = /(?<!\d)(\d{10}|\d{13})$/;
// The real form needs an email, a message, a checkbox and a Turnstile token.
export const FAST_SUBMIT_MS = 2500;
const MIN_PAYLOAD_LENGTH = 30;

const POINTS: Record<string, number> = {
  honeypot_field: 40,
  too_fast: 30,
  probe_email: 40,
  attacker_marker: 40,
  turnstile_failed: 30,
  repeat_offender: 20,
  repeat_payload: 30,
  blocked_ip: 0,
  canary_reuse: 100,
};

// Signals strong enough to flag the message text for every other IP.
const STRONG = new Set(["honeypot_field", "too_fast", "probe_email", "attacker_marker", "canary_reuse"]);

export interface ContactScreen {
  bot: boolean;
  reasons: string[];
  turnstile: TurnstileResult;
  canaries: FoundCanary[];
  tag: string;
  exempt: boolean;
  payloadHash: string | null;
}

type Raw = Record<string, unknown>;

function asRecord(raw: unknown): Raw {
  return raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Raw) : {};
}

function freshUnixTs(local: string, now: number): boolean {
  const m = TRAILING_TS_RE.exec(local);
  if (!m) return false;
  const seconds = m[1].length === 13 ? Number(m[1]) / 1000 : Number(m[1]);
  return Math.abs(now / 1000 - seconds) <= 48 * 3600;
}

export function cheapSignals(raw: unknown, now = Date.now()): string[] {
  const r = asRecord(raw);
  const reasons: string[] = [];
  if (r._hp !== undefined && r._hp !== null && r._hp !== "") reasons.push("honeypot_field");
  if (typeof r._t === "number" && r._t >= 0 && r._t < FAST_SUBMIT_MS) reasons.push("too_fast");
  const email = typeof r.email === "string" ? r.email.trim() : "";
  const message = typeof r.message === "string" ? r.message : "";
  // The site form refuses these domains client-side, so only direct posts send them.
  if (email.includes("@") && !allowedContactEmail(email)) reasons.push("probe_email");
  const local = email.includes("@") ? email.slice(0, email.lastIndexOf("@")) : email;
  if (MARKER_RE.test(email) || MARKER_RE.test(message) || freshUnixTs(local, now)) {
    reasons.push("attacker_marker");
  }
  return reasons;
}

export async function payloadKey(raw: unknown): Promise<string | null> {
  const message = asRecord(raw).message;
  if (typeof message !== "string") return null;
  const norm = message.toLowerCase().replace(/\d+/g, "#").replace(/\s+/g, " ").trim();
  if (norm.length < MIN_PAYLOAD_LENGTH) return null;
  return (await sha256Hex(`msg:${norm}`)).slice(0, 24);
}

export async function screenContact(
  env: Env,
  request: Request,
  raw: unknown,
  bodyText: string,
  ip: string,
  now = Date.now(),
): Promise<ContactScreen> {
  // Cheapest checks first; each later stage runs only while the request
  // still looks clean, so obvious bots cost no Turnstile or ledger lookups.
  const reasons = cheapSignals(raw, now);
  const canaries = await findCanaries(env, `${bodyText}\n${credentialText(request.headers)}`);
  if (canaries.length) reasons.push("canary_reuse");
  const exempt = isAllowlisted(env, ip);
  const tag = await ipTag(env, ip);
  const payloadHash = await payloadKey(raw);

  let turnstile: TurnstileResult = { ok: true, skipped: true };
  if (reasons.length === 0) {
    const token = asRecord(raw).turnstileToken;
    turnstile =
      token !== undefined && (typeof token !== "string" || token.length > 2048)
        ? { ok: false, codes: ["invalid-input-response"] }
        : await verifyTurnstile(env, token as string | undefined, ip);
    // siteverify being unreachable is our problem, not a bot signal.
    if (!turnstile.ok && !turnstile.codes?.includes("internal-error")) reasons.push("turnstile_failed");
  }

  // A solved challenge from a blocked or repeat IP, or with text another IP
  // was already caught sending, is still a bot (e.g. a solver farm).
  if (reasons.length === 0) {
    const [peek, seen] = await Promise.all([
      exempt ? Promise.resolve(null) : ledgerPeek(env, tag),
      payloadHash ? payloadSeen(env, payloadHash, false) : Promise.resolve(false),
    ]);
    if (peek?.blocked) reasons.push("blocked_ip");
    else if ((peek?.fakeSubmits ?? 0) >= 2) reasons.push("repeat_offender");
    if (seen) reasons.push("repeat_payload");
  }
  return { bot: reasons.length > 0, reasons, turnstile, canaries, tag, exempt, payloadHash };
}

function contactInputs(raw: unknown, screen: ContactScreen): string[] {
  const r = asRecord(raw);
  const lines: string[] = [];
  const email = typeof r.email === "string" ? r.email.trim() : "";
  if (email) {
    const at = email.lastIndexOf("@");
    const local = at > 0 ? email.slice(0, at) : email;
    const domain = at > 0 ? email.slice(at) : "";
    lines.push(`email: ${local.length > 24 ? `${local.slice(0, 24)}…` : local}${domain} (${email.length}자)`);
  }
  if (typeof r.product === "string") lines.push(`product: ${r.product.slice(0, 40)}`);
  if (typeof r.message === "string") lines.push(`message: ${maskValue("message", r.message)}`);
  if (r._hp !== undefined && r._hp !== "") lines.push(`_hp: ${String(r._hp).slice(0, 40)}`);
  if (typeof r._t === "number") lines.push(`_t: ${Math.round(r._t)}ms`);
  if (screen.turnstile.codes?.length) lines.push(`turnstile: ${screen.turnstile.codes.join(",")}`);
  else if (!("turnstileToken" in r)) lines.push("turnstile: 토큰 없음");
  return lines;
}

export async function fakeAccept(
  env: Env,
  ctx: ExecutionContext,
  request: Request,
  url: URL,
  raw: unknown,
  screen: ContactScreen,
  requestId: string,
  respond: () => Response,
): Promise<Response> {
  const now = Date.now();
  const client = clientContext(request, url);
  const canary = screen.canaries[0];
  const category = canary ? "canary_reuse" : "fake_submit";
  const route = classifyAlert({
    category,
    canaries: screen.canaries,
    currentIpTag: screen.tag,
  });
  const points = screen.reasons.reduce((n, r) => n + (POINTS[r] ?? 20), 0);
  const allowed = await ledgerAllowed(env, screen.tag);
  const decision = allowed
    ? await ledgerRecord(env, screen.tag, {
        ip: client.ip,
        category,
        points,
        path: `${request.method} ${client.path}`,
        ua: client.ua,
        immediate: route.immediate,
        exempt: screen.exempt,
      })
    : null;
  const strong = screen.reasons.some((r) => STRONG.has(r));
  if (screen.payloadHash && strong && !screen.reasons.includes("repeat_payload")) {
    ctx.waitUntil(payloadSeen(env, screen.payloadHash, true));
  }

  let immediateSent = false;
  if (shouldSendImmediateAlert(route, decision, screen.tag, category, now)) {
    const originIp = canary ? ((await ledgerPeek(env, canary.originTag))?.ip ?? null) : null;
    const title = canary ? "카나리 재사용 (문의 폼)" : "가짜 접수 · dahaejo 미전달";
    const card = buildSecurityCard(client, {
      title: decision?.newlyBlocked ? `차단 시작 · ${title}` : title,
      severity: decision?.newlyBlocked ? "block" : canary ? "canary" : "warn",
      reasons: screen.reasons,
      inputs: contactInputs(raw, screen),
      canary: canary?.token,
      originIp,
      exempt: screen.exempt,
      requestId,
    }, decision, now);
    immediateSent = await sendCard(env, ctx, card, true);
  }

  if (allowed || immediateSent) {
    scheduleDigestRecord(env, ctx, client, {
      ipTag: screen.tag,
      path: "POST / (문의 폼)",
      category,
      blocked: !screen.exempt,
      exempt: screen.exempt,
      immediateSent,
      immediateReason: immediateSent ? route.reason : null,
      requestId,
      now,
    });
  }

  console.info("[honeypot] fake accept", {
    requestId,
    reasons: screen.reasons,
    ipTag: screen.tag,
    score: decision?.score ?? null,
    alertRoute: route.immediate ? route.reason : "digest",
    country: client.country || null,
    asn: client.asn || null,
  });

  // Roughly the latency of a real ingest round trip.
  await hold(Math.min(tarpitMax(env), 300 + Math.floor(Math.random() * 600)));
  return respond();
}
