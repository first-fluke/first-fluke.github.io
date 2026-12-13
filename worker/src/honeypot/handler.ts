// Decoy path handler: fake files with canaries, PoW wall on page decoys,
// per-IP score with tarpit and temporary block, and #security-alerts cards.

import type { Env } from "../env";
import { buildSecurityCard, clientContext, sendCard, type AlertEvent } from "./alerts";
import { credentialText, findCanaries, mintCanary } from "./canary";
import { ipTag } from "./crypto";
import { decoyResponse, type Canaries, type DecoyKind, type DecoyRule } from "./decoys";
import { ledgerAllowed, ledgerPeek, ledgerRecord, type HpCategory } from "./ledger";
import { challengePage, mintChallenge, powLines, telemetryLines, verifyPow } from "./pow";
import { isAllowlisted, readBoundedText, sleep, summarizeBody, tarpitMs } from "./shared";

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
  let immediate = false;
  let title = `미끼 적중 ${url.pathname}`;
  let severity: AlertEvent["severity"] = "info";
  let pow: string[] | undefined;
  let telemetry: string[] | undefined;
  let gate: Response | null = null;

  const credentialAttempt = hasBody && body.length > 0 && CREDENTIAL_KINDS.has(rule.kind);
  if (credentialAttempt) {
    category = "credential";
    points += 15;
    immediate = true;
    reasons.push("credential_attempt");
    title = `자격증명 시도 ${url.pathname}`;
    severity = "warn";
  }

  if (rule.pow && (request.method === "GET" || request.method === "HEAD")) {
    const verdict = await verifyPow(env, url, tag, now);
    if (verdict.status === "ok") {
      category = "pow";
      points += 20;
      immediate = true;
      reasons.push("pow_solved");
      title = `PoW 풀고 진입 ${url.pathname}`;
      severity = "warn";
      pow = powLines(verdict);
      telemetry = telemetryLines(url);
    } else {
      if (verdict.status === "invalid") {
        points += 40;
        reasons.push(`pow_${verdict.reason}`);
        severity = "warn";
      }
      gate = new Response(challengePage(await mintChallenge(env, url.pathname, tag, now)), {
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
      });
    }
  }

  let originIp: string | null = null;
  if (presented.length) {
    category = "canary_reuse";
    points = 100;
    immediate = true;
    reasons.push("canary_reuse");
    title = `카나리 재사용 ${url.pathname}`;
    severity = "canary";
    originIp = (await ledgerPeek(env, presented[0].originTag))?.ip ?? null;
  }

  const canaries: Canaries = {
    apiKey: await mintCanary(env, "ffk_live", tag),
    deployKey: await mintCanary(env, "ffk_live", tag),
    dbPassword: await mintCanary(env, "cn", tag),
    jwtSecret: await mintCanary(env, "cn", tag),
  };

  const decision = (await ledgerAllowed(env, tag))
    ? await ledgerRecord(env, tag, {
        ip: client.ip,
        category,
        points,
        path: `${request.method} ${client.path}`,
        ua: client.ua,
        immediate,
        exempt,
      })
    : null;
  if (decision) rememberBlock(tag, decision.blocked ? decision.blockedUntil : null);
  const cachedUntil = blockedCache.get(tag) ?? 0;
  // A request carrying one of our canaries keeps getting fake answers even
  // when blocked: the attacker using a stolen key is the intel we want.
  const blocked = !exempt && presented.length === 0 && (decision ? decision.blocked : cachedUntil > now);

  if (decision?.alert) {
    const servedCanary = !blocked && !gate && CANARY_KINDS.has(rule.kind) ? canaries.apiKey : undefined;
    const event: AlertEvent = {
      title: decision.newlyBlocked ? `차단 시작 · ${title}` : title,
      severity: decision.newlyBlocked ? "block" : severity,
      reasons,
      inputs: hasBody ? summarizeBody(body, request.headers.get("content-type") ?? "") : undefined,
      canary: presented[0]?.token ?? servedCanary,
      originIp,
      powLines: pow,
      telemetry,
      exempt,
      requestId,
    };
    await sendCard(env, ctx, buildSecurityCard(client, event, decision, now), immediate || decision.newlyBlocked);
  }

  console.info("[honeypot] decoy", {
    requestId,
    kind: rule.kind,
    category,
    ipTag: tag,
    score: decision?.score ?? null,
    blocked,
    country: client.country || null,
    asn: client.asn || null,
  });

  const response = blocked
    ? new Response("Forbidden", { status: 403, headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" } })
    : (gate ?? decoyResponse({
        rule,
        url,
        method: request.method,
        canaries,
        credentialAttempt,
        canaryPresented: presented.length > 0,
      }));
  await sleep(tarpitMs(env, blocked ? null : (decision?.score ?? null)));
  return response;
}
