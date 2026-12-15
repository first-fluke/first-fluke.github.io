// Decoy path handler: fake files with canaries, PoW wall on page decoys,
// per-IP score with tarpit and temporary block, and #security-alerts cards.

import type { Env } from "../env";
import { buildSecurityCard, clientContext, sendCard, type AlertEvent } from "./alerts";
import { credentialText, findCanaries, mintCanary } from "./canary";
import { ipTag } from "./crypto";
import { decoyResponse, type Canaries, type DecoyKind, type DecoyRule } from "./decoys";
import { scheduleDigestRecord } from "./digest";
import { ledgerAllowed, ledgerPeek, ledgerRecord, type HpCategory } from "./ledger";
import { handleLadder } from "./ladder";
import { classifyAlert, shouldSendImmediateAlert } from "./policy";
import { hold, isAllowlisted, readBoundedText, summarizeBody, tarpitMs } from "./shared";

const MAX_BODY = 16_384;
const CREDENTIAL_KINDS = new Set<DecoyKind>(["wp_login", "admin", "phpmyadmin", "xmlrpc"]);
const CANARY_KINDS = new Set<DecoyKind>(["env", "git", "backup", "sql", "config", "docs"]);

// Per-isolate memory of blocked tags so requests past the ledger write cap
// still get the 403 instead of fresh decoys.
const blockedCache = new Map<string, number>();

function rememberBlock(tag: string, until: number | null): void {
  if (until === null) {
    blockedCache.delete(tag);
    return;
  }
  if (blockedCache.size >= 1000) blockedCache.clear();
  blockedCache.set(tag, until);
}

export async function handleDecoy(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  rule: DecoyRule,
  url: URL,
): Promise<Response> {
  if (request.method === "OPTIONS") return new Response(null, { status: 204 });
  // Page decoys (/admin, /docs, /backup.zip, /phpmyadmin) run the PoW ladder.
  if (rule.pow && (request.method === "GET" || request.method === "HEAD")) {
    return handleLadder(request, env, ctx, rule, url);
  }
  const now = Date.now();
  const requestId = crypto.randomUUID();
  const client = clientContext(request, url);
  const exempt = isAllowlisted(env, client.ip);
  const tag = await ipTag(env, client.ip);
  const hasBody = ["POST", "PUT", "PATCH"].includes(request.method);
  const body = hasBody ? await readBoundedText(request, MAX_BODY) : "";
  const presented = await findCanaries(
    env,
    [`${url.pathname}${url.search}`, credentialText(request.headers), body].join("\n"),
  );

  const reasons = [`decoy:${rule.kind}`];
  let category: HpCategory = "decoy";
  let points = rule.points;
  let title = `미끼 적중 ${url.pathname}`;
  let severity: AlertEvent["severity"] = "info";

  const credentialAttempt = hasBody && body.length > 0 && CREDENTIAL_KINDS.has(rule.kind);
  if (credentialAttempt) {
    category = "credential";
    points += 15;
    reasons.push("credential_attempt");
    title = `자격증명 시도 ${url.pathname}`;
    severity = "warn";
  }

  let originIp: string | null = null;
  if (presented.length) {
    category = "canary_reuse";
    points = 100;
    reasons.push("canary_reuse");
    title = `카나리 재사용 ${url.pathname}`;
    severity = "canary";
    originIp = (await ledgerPeek(env, presented[0].originTag))?.ip ?? null;
  }

  const route = classifyAlert({
    category,
    canaries: presented,
    currentIpTag: tag,
  });

  const canaries: Canaries = {
    apiKey: await mintCanary(env, "ffk_live", tag),
    deployKey: await mintCanary(env, "ffk_live", tag),
    dbPassword: await mintCanary(env, "cn", tag),
    jwtSecret: await mintCanary(env, "cn", tag),
  };

  const allowed = await ledgerAllowed(env, tag);
  const decision = allowed
    ? await ledgerRecord(env, tag, {
        ip: client.ip,
        category,
        points,
        path: `${request.method} ${client.path}`,
        ua: client.ua,
        immediate: route.immediate,
        exempt,
      })
    : null;
  if (decision) rememberBlock(tag, decision.blocked ? decision.blockedUntil : null);
  const cachedUntil = blockedCache.get(tag) ?? 0;
  // A request carrying one of our canaries keeps getting fake answers even
  // when blocked: the attacker using a stolen key is the intel we want.
  const blocked = !exempt && presented.length === 0 && (decision ? decision.blocked : cachedUntil > now);

  let immediateSent = false;
  if (shouldSendImmediateAlert(route, decision, tag, category, now)) {
    const servedCanary = !blocked && CANARY_KINDS.has(rule.kind) ? canaries.apiKey : undefined;
    const event: AlertEvent = {
      title: decision?.newlyBlocked ? `차단 시작 · ${title}` : title,
      severity: decision?.newlyBlocked ? "block" : severity,
      reasons,
      inputs: hasBody ? summarizeBody(body, request.headers.get("content-type") ?? "") : undefined,
      canary: presented[0]?.token ?? servedCanary,
      originIp,
      exempt,
      requestId,
    };
    immediateSent = await sendCard(env, ctx, buildSecurityCard(client, event, decision, now), true);
  }

  if (allowed || immediateSent) {
    scheduleDigestRecord(env, ctx, client, {
      ipTag: tag,
      path: url.pathname,
      category,
      blocked,
      exempt,
      immediateSent,
      immediateReason: immediateSent ? route.reason : null,
      requestId,
      now,
    });
  }

  console.info("[honeypot] decoy", {
    requestId,
    kind: rule.kind,
    category,
    ipTag: tag,
    score: decision?.score ?? null,
    blocked,
    alertRoute: route.immediate ? route.reason : "digest",
    country: client.country || null,
    asn: client.asn || null,
  });

  const response = blocked
    ? new Response("Forbidden", { status: 403, headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" } })
    : decoyResponse({
        rule,
        url,
        method: request.method,
        canaries,
        credentialAttempt,
        canaryPresented: presented.length > 0,
      });
  await hold(tarpitMs(env, blocked ? null : (decision?.score ?? null)));
  return response;
}
