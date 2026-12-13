// Header fingerprint (HFP): the same scanner rotating IPs or User-Agents keeps
// the same header set, Accept values and TLS/HTTP traits. Workers do not
// expose raw header order, so this hashes header names and stable values.

import { sha256Hex } from "./crypto";

const VOLATILE = new Set([
  "host", "content-length", "authorization", "cookie", "user-agent", "origin", "referer",
  "x-forwarded-for", "x-forwarded-proto", "x-real-ip", "cdn-loop", "true-client-ip",
  "if-none-match", "if-modified-since", "x-api-key", "proxy-authorization",
]);

export async function headerFingerprint(request: Request): Promise<string> {
  const h = request.headers;
  const names = [...h.keys()].filter((k) => !VOLATILE.has(k) && !k.startsWith("cf-")).sort();
  const cf = (request.cf ?? {}) as Record<string, unknown>;
  const parts = [
    names.join(","),
    h.get("accept") ?? "",
    h.get("accept-language") ?? "",
    String(cf.clientAcceptEncoding ?? h.get("accept-encoding") ?? ""),
    String(cf.httpProtocol ?? ""),
    String(cf.tlsVersion ?? ""),
    String(cf.tlsCipher ?? ""),
    String(cf.tlsClientCiphersSha1 ?? ""),
    String(cf.tlsClientExtensionsSha1 ?? ""),
    String(cf.tlsClientHelloLength ?? ""),
  ];
  return `hfp_${(await sha256Hex(parts.join("|"))).slice(0, 12)}`;
}
