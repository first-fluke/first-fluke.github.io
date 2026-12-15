// Discord #security-alerts cards (same channel and layout as dahaejo-api).
// Fail-open: no webhook, a non-2xx or a timeout never affects the response.

import type { CountEntry, DailyDigestSummary, DigestRecordResult } from "./digest";
import type { HpDecision } from "./ledger";

const MAX_CONTENT = 1900;
const MAX_FIELD = 1024;
const MAX_EMBED_TOTAL = 5500;
const KST_OFFSET_MS = 9 * 3_600_000;

export interface ClientContext {
  ip: string;
  method: string;
  path: string;
  ua: string;
  hints: string[];
  claimedForward: string | null;
  country: string;
  city: string;
  asn: string;
  asOrg: string;
  colo: string;
  protocol: string;
}

export interface AlertEvent {
  title: string;
  severity: "info" | "warn" | "block" | "canary";
  reasons: string[];
  inputs?: string[];
  canary?: string;
  originIp?: string | null;
  powLines?: string[];
  telemetry?: string[];
  exempt?: boolean;
  requestId: string;
}

const TONES: Record<AlertEvent["severity"], number> = {
  info: 0x3b82f6,
  warn: 0xf59e0b,
  block: 0xef4444,
  canary: 0x8b5cf6,
};

const QUIET_TONE = 0x10b981;

const REASON_LABELS: Record<string, string> = {
  fake_key_reuse: "가짜 키 재사용",
  canary_cross_ip: "카나리 교차 IP",
  pow_solved: "PoW 풀이",
  blocked_sensitive_action: "차단 IP 민감 시도",
  mass_scan_surge: "대량 탐색 시작",
};

const CATEGORY_LABELS: Record<string, string> = {
  decoy: "미끼",
  credential: "자격증명",
  fake_submit: "문의 가짜접수",
  pow: "PoW 풀이",
  canary_reuse: "카나리",
};

export function clientContext(request: Request, url: URL): ClientContext {
  const h = request.headers;
  const cf = (request.cf ?? {}) as Record<string, unknown>;
  const str = (v: unknown) => (v === undefined || v === null ? "" : String(v));
  const hints = [
    ["sec-ch-ua", h.get("sec-ch-ua")],
    ["platform", h.get("sec-ch-ua-platform")],
    ["mobile", h.get("sec-ch-ua-mobile")],
    ["lang", h.get("accept-language")],
    ["accept", h.get("accept")],
  ]
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}: ${String(v).slice(0, 120)}`);
  const ip = h.get("CF-Connecting-IP") ?? "unknown";
  // Cloudflare itself appends the client IP to X-Forwarded-For on zone
  // routes; only addresses other than that one were claimed by the client.
  const forwarded = [h.get("x-forwarded-for"), h.get("x-real-ip")]
    .flatMap((v) => (v ?? "").split(","))
    .map((v) => v.trim())
    .filter((v) => v && v !== ip)
    .join(", ");
  return {
    ip,
    method: request.method,
    path: `${url.pathname}${url.search}`.slice(0, 200),
    ua: (h.get("user-agent") ?? "").slice(0, 200),
    hints,
    claimedForward: forwarded ? forwarded.slice(0, 96) : null,
    country: str(cf.country),
    city: str(cf.city),
    asn: str(cf.asn),
    asOrg: str(cf.asOrganization),
    colo: str(cf.colo),
    protocol: [str(cf.httpProtocol), str(cf.tlsVersion)].filter(Boolean).join(" · "),
  };
}

// Discord markdown is neutralised; inline code cannot hold a backtick.
export function escapeMd(value: string): string {
  return value.replace(/\s+/g, " ").trim().replace(/([\\*_~|`>[\]()])/g, "\\$1");
}

function code(value: string): string {
  return `\`${value.replace(/\s+/g, " ").replace(/`/g, "ˋ").slice(0, 200) || " "}\``;
}

export function kst(ms: number): string {
  return `${new Date(ms + KST_OFFSET_MS).toISOString().replace("T", " ").slice(0, 19)} KST`;
}

function stage(d: HpDecision | null): string {
  if (!d) return "관찰";
  if (d.blocked) return "차단";
  return d.score >= 50 ? "경계" : "관찰";
}

export function buildSecurityCard(
  ctx: ClientContext,
  ev: AlertEvent,
  d: HpDecision | null,
  now = Date.now(),
): Record<string, unknown> {
  const prefix = ev.exempt ? "[허용 IP]" : `[${stage(d)}]`;
  let summary = `**보안 함정 ${prefix}** ${code(ctx.ip)} · ${escapeMd(ev.title)} (점수 ${d?.score ?? "?"})`;
  if (d && d.suppressed > 0) summary += ` · 직전 ${d.suppressed}건 생략`;

  const network = [`신뢰 IP: ${code(ctx.ip)}`];
  if (d?.firstSeen) network.push("처음 보는 IP");
  const place = [ctx.country, ctx.city].filter(Boolean).join(" ");
  if (place) network.push(`위치: ${escapeMd(place)}${ctx.colo ? ` (CF ${escapeMd(ctx.colo)})` : ""}`);
  if (ctx.asn) network.push(`ASN: ${code(`AS${ctx.asn}`)} ${escapeMd(ctx.asOrg)}`);
  if (ctx.claimedForward) network.push(`위조 헤더: ${code(ctx.claimedForward)}`);
  if (ev.originIp && ev.originIp !== ctx.ip) network.push(`최초 발급 IP: ${code(ev.originIp)} (교차 포획)`);
  if (ev.canary) network.push(`카나리: ${code(ev.canary)}`);

  const fingerprint = [
    `UA: ${code(ctx.ua || "(없음)")}`,
    ...ctx.hints.map((line) => `• ${escapeMd(line)}`),
  ];
  if (ctx.protocol) fingerprint.push(`프로토콜: ${escapeMd(ctx.protocol)}`);
  if (d) fingerprint.push(`관측 UA 수: ${code(String(d.uaCount))} · 누적 ${d.hits}회`);
  fingerprint.push(`요청: ${code(`${ctx.method} ${ctx.path}`)}`);

  const fields: { name: string; value: string; inline: boolean }[] = [
    { name: "신원 · 네트워크", value: network.join("\n"), inline: true },
    { name: "지문 · 요청", value: fingerprint.join("\n"), inline: true },
  ];
  if (ev.reasons.length) {
    fields.push({ name: "판정 사유", value: ev.reasons.slice(0, 10).map(code).join(", "), inline: false });
  }
  if (d && d.recentPaths.length) {
    fields.push({ name: "최근 경로", value: d.recentPaths.map(code).join(" → "), inline: false });
  }
  if (ev.inputs?.length) {
    fields.push({
      name: "입력 요약 (비밀값 마스킹)",
      value: ev.inputs.slice(0, 12).map((line) => `• ${code(line.slice(0, 160))}`).join("\n"),
      inline: false,
    });
  }
  if (ev.powLines?.length) {
    fields.push({ name: "PoW 텔레메트리", value: ev.powLines.map((l) => `• ${code(l)}`).join("\n"), inline: false });
  }
  if (ev.telemetry?.length) {
    fields.push({ name: "클라이언트 텔레메트리", value: ev.telemetry.map((l) => `• ${escapeMd(l)}`).join("\n"), inline: false });
  }
  if (d?.blocked) {
    fields.push({
      name: "차단 · 해제",
      value: [
        `• ${kst(d.blockedUntil)} 자동 해제 (미끼 403, 문의는 가짜 접수)`,
        "• 즉시 해제: Worker 시크릿 `HONEYPOT_ALLOW_IPS`에 IP 추가 (`wrangler secret put`)",
        `• CF 차단 식: ${code(`(ip.src in {${ctx.ip}})`)}`,
      ].join("\n"),
      inline: false,
    });
  }

  const title = ev.title.slice(0, 256);
  const footer = `firstfluke-contact · request_id=${ev.requestId} · ${kst(now)}`;
  const capped = capFields(title, footer, fields);

  return {
    content: summary.slice(0, MAX_CONTENT),
    embeds: [{ title, color: TONES[ev.severity], fields: capped, footer: { text: footer } }],
    allowed_mentions: { parse: [] },
  };
}

function capFields(
  title: string,
  footer: string,
  fields: { name: string; value: string; inline: boolean }[],
): { name: string; value: string; inline: boolean }[] {
  let budget = MAX_EMBED_TOTAL - title.length - footer.length;
  const capped = [];
  for (const f of fields) {
    const avail = Math.min(MAX_FIELD, budget - f.name.length);
    if (avail <= 24) break;
    const value = f.value.length > avail ? `${f.value.slice(0, avail - 1)}…` : f.value;
    capped.push({ ...f, value });
    budget -= f.name.length + value.length;
  }
  return capped;
}

function rankedLines(entries: CountEntry[], limit: number): string {
  const sliced = entries.slice(0, limit);
  if (sliced.length === 0) return "없음";
  return sliced.map((e, i) => `${i + 1}. ${code(e.key)} (${e.count}건)`).join("\n");
}

export function buildDailyDigestCard(
  summary: DailyDigestSummary,
  now = Date.now(),
): Record<string, unknown> {
  const topGeoInline =
    summary.topGeo.length > 0
      ? summary.topGeo
          .slice(0, 3)
          .map((g) => `${escapeMd(g.key)}(${g.count})`)
          .join(", ")
      : "없음";
  const mitigation =
    summary.exemptEvents > 0
      ? `자동 차단 ${Math.max(0, summary.totalEvents - summary.exemptEvents)}건 (허용 IP ${summary.exemptEvents}건 제외)`
      : "모두 자동 차단";
  const oneLine =
    `어제 스캐너 ${summary.totalEvents}건 · IP ${summary.uniqueIps}개` +
    ` · 국가/대역 상위 3: ${topGeoInline} · ${mitigation} · 바로 알림 ${summary.immediateAlerts}건`;
  const content = `**보안 일일 요약 [firstfluke 문의 폼]** (${summary.day}) ${oneLine}`;

  const categoryBreakdown = Object.entries(summary.categories)
    .filter(([, count]) => count > 0)
    .map(([k, count]) => `${CATEGORY_LABELS[k] ?? k} ${count}건`)
    .join(" · ");
  const immediateBreakdown = Object.entries(summary.immediateByReason)
    .filter(([, count]) => count > 0)
    .map(([k, count]) => `${REASON_LABELS[k] ?? k} ${count}건`)
    .join(" · ");

  const fields: { name: string; value: string; inline: boolean }[] = [
    {
      name: "firstfluke 문의 폼 요약",
      value: categoryBreakdown ? `${oneLine}\n유형: ${categoryBreakdown}` : oneLine,
      inline: false,
    },
    { name: "국가/대역 상위 3", value: rankedLines(summary.topGeo, 3), inline: true },
    { name: "상위 IP", value: rankedLines(summary.topIps, 5), inline: true },
    { name: "상위 경로", value: rankedLines(summary.topPaths, 5), inline: false },
  ];
  if (immediateBreakdown) {
    fields.push({ name: "바로 알림 내역", value: immediateBreakdown, inline: false });
  }
  fields.push({
    name: "상세 기록",
    value: "상세 이벤트는 Workers Logs(`security.honeypot.pow`, `[honeypot]`)와 기존 신고 자료 수집 경로에 그대로 남습니다.",
    inline: false,
  });

  const title = `일일 보안 요약 · firstfluke 문의 폼 (${summary.day} KST)`.slice(0, 256);
  const footer = `firstfluke-contact · daily-digest · ${summary.day} KST · ${kst(now)}`;
  const color =
    summary.immediateAlerts > 0
      ? TONES.warn
      : summary.totalEvents === 0
        ? QUIET_TONE
        : TONES.info;

  return {
    content: content.slice(0, MAX_CONTENT),
    embeds: [{ title, color, fields: capFields(title, footer, fields), footer: { text: footer } }],
    allowed_mentions: { parse: [] },
  };
}

export function buildSurgeCard(
  ctx: ClientContext,
  surge: DigestRecordResult,
  requestId: string,
  now = Date.now(),
): Record<string, unknown> {
  const windowMin = Math.max(1, Math.round(surge.surgeWindowMs / 60_000));
  const content =
    `**보안 함정 [경보]** 대량 탐색 시작 · 최근 ${windowMin}분 서로 다른 IP ${surge.surgeUniqueIps}개` +
    ` (임계 ${surge.surgeThreshold}개 초과) · 종료 시까지 추가 경보 생략`;

  const triggerInfo = [
    `관측 창: 최근 ${windowMin}분`,
    `서로 다른 IP: ${code(String(surge.surgeUniqueIps))} (임계 ${code(`>${surge.surgeThreshold}`)})`,
    `촉발 요청: ${code(`${ctx.method} ${ctx.path}`)} · IP ${code(ctx.ip)}`,
  ];
  const place = [ctx.country, ctx.city].filter(Boolean).join(" ");
  if (place || ctx.asn) {
    triggerInfo.push(
      `위치/ASN: ${escapeMd(place || "미확인")}${ctx.asn ? ` · ${code(`AS${ctx.asn}`)}` : ""}`,
    );
  }

  const fields: { name: string; value: string; inline: boolean }[] = [
    { name: "대량 탐색 현황", value: triggerInfo.join("\n"), inline: false },
  ];
  if (surge.topGeo.length > 0) {
    fields.push({ name: "오늘 상위 국가/대역", value: rankedLines(surge.topGeo, 3), inline: true });
  }
  fields.push({
    name: "알림 정책",
    value: "자동 차단·지연·가짜 응답은 유지되며, 대량 탐색이 끝날 때까지 반복 경보를 보내지 않습니다. 전체 집계는 내일 09:00 KST 일일 요약에 포함됩니다.",
    inline: false,
  });

  const title = "대량 탐색 시작 · firstfluke 문의 폼";
  const footer = `firstfluke-contact · mass-scan-surge · request_id=${requestId} · ${kst(now)}`;
  return {
    content: content.slice(0, MAX_CONTENT),
    embeds: [{ title, color: TONES.block, fields: capFields(title, footer, fields), footer: { text: footer } }],
    allowed_mentions: { parse: [] },
  };
}

export interface AlertEnv {
  SECURITY_ALERTS_DISCORD_WEBHOOK_URL?: string;
  RATE_LIMIT_BURST: RateLimit;
}

export async function postCard(
  env: Pick<AlertEnv, "SECURITY_ALERTS_DISCORD_WEBHOOK_URL">,
  card: Record<string, unknown>,
): Promise<boolean> {
  const url = env.SECURITY_ALERTS_DISCORD_WEBHOOK_URL?.trim() ?? "";
  if (!url.startsWith("https://")) return false;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(card),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      console.warn("[honeypot] discord webhook non-2xx", { status: res.status });
      return false;
    }
    return true;
  } catch {
    console.warn("[honeypot] discord webhook failed");
    return false;
  }
}

// Routine cards share a per-edge cap (5/min) so a botnet of fresh IPs cannot
// flood the channel; blocks, canary reuse and PoW solves always go out.
export async function sendCard(
  env: AlertEnv,
  ctx: ExecutionContext,
  card: Record<string, unknown>,
  critical: boolean,
): Promise<boolean> {
  const url = env.SECURITY_ALERTS_DISCORD_WEBHOOK_URL?.trim() ?? "";
  if (!url.startsWith("https://")) return false;
  if (!critical) {
    try {
      if (!(await env.RATE_LIMIT_BURST.limit({ key: "hp:discord" })).success) {
        console.warn("[honeypot] discord routine card capped");
        return false;
      }
    } catch {
      // limiter unavailable: send anyway
    }
  }
  ctx.waitUntil(postCard(env, card));
  return true;
}
