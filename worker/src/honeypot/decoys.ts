// Decoy paths and their fake bodies. Every secret-looking value is a canary
// minted for the requesting IP; nothing here is a real credential.

import { randomHex } from "./crypto";

export type DecoyKind =
  | "env" | "git" | "wp_login" | "wp_admin" | "xmlrpc" | "backup" | "sql"
  | "config" | "openapi" | "docs" | "api" | "admin" | "phpmyadmin";

export interface DecoyRule {
  kind: DecoyKind;
  prefix: string;
  points: number;
  pow: boolean;
}

// Order matters only for overlapping prefixes (none today). All of these answer
// on workers.dev; on firstfluke.com only /api is routed here (wrangler.toml) and
// the zone's WAF Custom Rule blocks the rest before they reach a Worker.
export const DECOYS: readonly DecoyRule[] = [
  { kind: "env", prefix: "/.env", points: 30, pow: false },
  { kind: "git", prefix: "/.git", points: 30, pow: false },
  { kind: "wp_login", prefix: "/wp-login.php", points: 15, pow: false },
  { kind: "wp_admin", prefix: "/wp-admin", points: 15, pow: false },
  { kind: "xmlrpc", prefix: "/xmlrpc.php", points: 15, pow: false },
  { kind: "backup", prefix: "/backup.zip", points: 30, pow: true },
  { kind: "sql", prefix: "/db.sql", points: 30, pow: false },
  { kind: "config", prefix: "/config.json", points: 20, pow: false },
  { kind: "openapi", prefix: "/openapi.json", points: 15, pow: false },
  { kind: "docs", prefix: "/docs", points: 10, pow: true },
  { kind: "api", prefix: "/api", points: 10, pow: false },
  { kind: "admin", prefix: "/admin", points: 15, pow: true },
  { kind: "phpmyadmin", prefix: "/phpmyadmin", points: 20, pow: true },
];

export function matchDecoy(pathname: string): DecoyRule | null {
  const path = pathname.toLowerCase();
  return DECOYS.find((d) => path.startsWith(d.prefix)) ?? null;
}

export interface Canaries {
  apiKey: string;
  deployKey: string;
  dbPassword: string;
  jwtSecret: string;
}

const text = (body: string, status = 200, type = "text/plain; charset=utf-8") =>
  new Response(body, { status, headers: { "Content-Type": type, "Cache-Control": "no-store" } });

const html = (body: string, status = 200) => text(body, status, "text/html; charset=utf-8");

const jsonRes = (data: unknown, status = 200) =>
  text(JSON.stringify(data, null, 2), status, "application/json; charset=utf-8");

export function envFile(origin: string, c: Canaries): string {
  return [
    "# production — do not commit",
    "APP_ENV=production",
    "APP_URL=https://firstfluke.com",
    `FF_API_BASE=${origin}/api/v1`,
    `FF_API_KEY=${c.apiKey}`,
    `DATABASE_URL=postgresql://ff_app:${c.dbPassword}@db-primary.internal.firstfluke.com:5432/firstfluke`,
    `JWT_SECRET=${c.jwtSecret}`,
    "REDIS_URL=redis://cache.internal.firstfluke.com:6379/0",
    "",
  ].join("\n");
}

function gitConfig(origin: string, c: Canaries): string {
  return [
    "[core]",
    "\trepositoryformatversion = 0",
    "\tfilemode = true",
    "\tbare = false",
    "\tlogallrefupdates = true",
    '[remote "origin"]',
    `\turl = ${origin.replace("https://", `https://deploy:${c.deployKey}@`)}/api/git/firstfluke/site.git`,
    "\tfetch = +refs/heads/*:refs/remotes/origin/*",
    '[branch "main"]',
    "\tremote = origin",
    "\tmerge = refs/heads/main",
    "",
  ].join("\n");
}

export function sqlDump(c: Canaries): string {
  const fakeHash = () => `$2b$12$${randomHex(27).slice(0, 53)}`;
  return [
    "-- PostgreSQL database dump",
    "-- Dumped from database version 15.6",
    "SET statement_timeout = 0;",
    "SET client_encoding = 'UTF8';",
    "",
    "CREATE TABLE public.api_keys (id bigint NOT NULL, owner text, key text, scopes text, created_at timestamptz);",
    "COPY public.api_keys (id, owner, key, scopes, created_at) FROM stdin;",
    `1\tops\t${c.apiKey}\tadmin\t2026-03-02 09:14:22+09`,
    `2\tdeploy\t${c.deployKey}\tdeploy\t2026-06-18 18:40:03+09`,
    "\\.",
    "",
    "CREATE TABLE public.admin_users (id bigint NOT NULL, username text, password_hash text, created_at timestamptz);",
    "COPY public.admin_users (id, username, password_hash, created_at) FROM stdin;",
    `1\tadmin\t${fakeHash()}\t2026-01-05 10:02:11+09`,
    `2\tops\t${fakeHash()}\t2026-04-21 15:47:39+09`,
    "\\.",
    "",
    `-- db credentials: ff_app / ${c.dbPassword}`,
    "",
  ].join("\n");
}

function openApi(origin: string): unknown {
  const secured = { security: [{ ApiKeyAuth: [] }] };
  return {
    openapi: "3.0.3",
    info: { title: "FirstFluke Internal API", version: "1.8.2" },
    servers: [{ url: `${origin}/api/v1` }],
    components: { securitySchemes: { ApiKeyAuth: { type: "apiKey", in: "header", name: "X-API-Key" } } },
    paths: {
      "/admin/export": { get: { summary: "Export all inquiries (CSV)", ...secured } },
      "/inquiries": { get: { summary: "List inquiries", ...secured } },
      "/users": { get: { summary: "List admin users", ...secured } },
      "/keys": { post: { summary: "Issue an API key", ...secured } },
    },
  };
}

function loginPage(title: string, action: string, userField: string, passField: string, error?: string): string {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex">
<title>${title}</title><style>body{font:14px system-ui,sans-serif;background:#f0f0f1;display:grid;place-items:center;min-height:90vh}form{background:#fff;padding:24px;border:1px solid #ddd;width:300px}label,input{display:block;width:100%;margin:6px 0}p.err{color:#b32d2e}</style></head>
<body><form method="post" action="${action}"><h1>${title}</h1>${error ? `<p class="err">${error}</p>` : ""}
<label>Username<input name="${userField}" autocomplete="username"></label>
<label>Password<input name="${passField}" type="password" autocomplete="current-password"></label>
<input type="submit" value="Log In"></form></body></html>`;
}

function docsPage(origin: string, c: Canaries): string {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>API Reference</title></head>
<body><h1>FirstFluke Internal API</h1><p>Base URL: <code>${origin}/api/v1</code></p>
<p>Spec: <a href="/openapi.json">/openapi.json</a></p>
<p>Sandbox key (rotates monthly): <code>${c.apiKey}</code></p>
<pre>curl -H "X-API-Key: ${c.apiKey}" ${origin}/api/v1/inquiries</pre></body></html>`;
}

export interface DecoyInput {
  rule: DecoyRule;
  url: URL;
  method: string;
  canaries: Canaries;
  credentialAttempt: boolean;
  canaryPresented: boolean;
}

// Body for a decoy hit once any PoW gate has been passed.
export function decoyResponse(input: DecoyInput): Response {
  const { rule, url, method, canaries: c } = input;
  const origin = url.origin;
  const path = url.pathname.toLowerCase();
  switch (rule.kind) {
    case "env":
      return text(envFile(origin, c));
    case "git":
      if (path === "/.git/config") return text(gitConfig(origin, c));
      if (path === "/.git/head") return text("ref: refs/heads/main\n");
      return text("Not Found", 404);
    case "wp_login":
      return html(loginPage("Log In", "/wp-login.php", "log", "pwd",
        input.credentialAttempt ? "<strong>Error:</strong> The password you entered is incorrect." : undefined));
    case "wp_admin":
      return new Response(null, {
        status: 302,
        headers: { Location: `/wp-login.php?redirect_to=${encodeURIComponent(url.href)}&reauth=1` },
      });
    case "xmlrpc":
      if (method !== "POST") return text("XML-RPC server accepts POST requests only.", 405);
      return text(
        '<?xml version="1.0" encoding="UTF-8"?><methodResponse><fault><value><struct>' +
          "<member><name>faultCode</name><value><int>403</int></value></member>" +
          "<member><name>faultString</name><value><string>Incorrect username or password.</string></value></member>" +
          "</struct></value></fault></methodResponse>",
        200,
        "text/xml; charset=utf-8",
      );
    case "backup":
      return new Response(buildZip([
        { name: "firstfluke-backup/.env", data: envFile(origin, c) },
        { name: "firstfluke-backup/db.sql", data: sqlDump(c) },
      ]), {
        headers: {
          "Content-Type": "application/zip",
          "Content-Disposition": 'attachment; filename="backup.zip"',
          "Cache-Control": "no-store",
        },
      });
    case "sql":
      return text(sqlDump(c), 200, "application/sql; charset=utf-8");
    case "config":
      return jsonRes({
        env: "production",
        apiBase: `${origin}/api/v1`,
        apiKey: c.apiKey,
        features: { exportV2: true, adminConsole: true },
      });
    case "openapi":
      return jsonRes(openApi(origin));
    case "docs":
      return html(docsPage(origin, c));
    case "api":
      if (input.canaryPresented) {
        return jsonRes({ ok: true, page: 1, total: 0, data: [] });
      }
      if (path.startsWith("/api/git/")) {
        // Ask git for the credentials embedded in the fake remote URL.
        return new Response("Authentication required\n", {
          status: 401,
          headers: { "WWW-Authenticate": 'Basic realm="git"', "Content-Type": "text/plain" },
        });
      }
      return jsonRes({ error: "unauthorized", message: "Missing or invalid X-API-Key" }, 401);
    case "admin":
    case "phpmyadmin": {
      const title = rule.kind === "admin" ? "Admin Console" : "phpMyAdmin";
      return html(loginPage(title, url.pathname, "username", "password",
        input.credentialAttempt ? "Invalid username or password." : undefined));
    }
  }
}

// ─── Minimal stored (uncompressed) ZIP writer ────────────────────────────────

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const b of bytes) crc = CRC_TABLE[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

export function buildZip(files: { name: string; data: string }[]): Uint8Array {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  // 2026-11-28 03:12 local, DOS format
  const time = (3 << 11) | (12 << 5);
  const date = ((2026 - 1980) << 9) | (11 << 5) | 28;
  for (const file of files) {
    const name = enc.encode(file.name);
    const data = enc.encode(file.data);
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(10, time, true);
    local.setUint16(12, date, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, name.length, true);
    chunks.push(new Uint8Array(local.buffer), name, data);

    const dir = new DataView(new ArrayBuffer(46));
    dir.setUint32(0, 0x02014b50, true);
    dir.setUint16(4, 20, true);
    dir.setUint16(6, 20, true);
    dir.setUint16(12, time, true);
    dir.setUint16(14, date, true);
    dir.setUint32(16, crc, true);
    dir.setUint32(20, data.length, true);
    dir.setUint32(24, data.length, true);
    dir.setUint16(28, name.length, true);
    dir.setUint32(42, offset, true);
    central.push(new Uint8Array(dir.buffer), name);
    offset += 30 + name.length + data.length;
  }
  const dirSize = central.reduce((n, c) => n + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, dirSize, true);
  end.setUint32(16, offset, true);
  const parts = [...chunks, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
