// Stateless HMAC canaries planted in decoy responses.
//
//   ffk_live_<tag16><nonce8>_<sig12>   fake API key
//   cn_<tag16><nonce8>_<sig12>         generic canary (DB password, JWT secret)
//
// <tag16> is the keyed tag of the IP that received the canary, so a canary
// presented later — from any IP — points back to the ledger of its origin.

import { hmacHex, randomHex, safeEqual, type SigningEnv } from "./crypto";

export type CanaryKind = "ffk_live" | "cn";

const CANARY_RE = /\b(ffk_live|cn)_([0-9a-f]{24})_([0-9a-f]{12})\b/g;
const MAX_SCAN = 32_768;

export interface FoundCanary {
  token: string;
  originTag: string;
}

export async function mintCanary(env: SigningEnv, kind: CanaryKind, tag: string): Promise<string> {
  const body = `${tag}${randomHex(4)}`;
  const sig = (await hmacHex(env, `${kind}:${body}`)).slice(0, 12);
  return `${kind}_${body}_${sig}`;
}

export async function findCanaries(env: SigningEnv, text: string): Promise<FoundCanary[]> {
  const found: FoundCanary[] = [];
  const seen = new Set<string>();
  for (const m of text.slice(0, MAX_SCAN).matchAll(CANARY_RE)) {
    if (seen.has(m[0]) || found.length >= 3) continue;
    seen.add(m[0]);
    const expected = (await hmacHex(env, `${m[1]}:${m[2]}`)).slice(0, 12);
    if (safeEqual(expected, m[3])) found.push({ token: m[0], originTag: m[2].slice(0, 16) });
  }
  return found;
}

// Header values a client would use to present a stolen key, with HTTP Basic
// credentials decoded (the fake git remote carries the key as a password).
export function credentialText(headers: Headers): string {
  const parts: string[] = [];
  for (const name of ["authorization", "x-api-key", "proxy-authorization", "cookie"]) {
    const value = headers.get(name);
    if (!value) continue;
    parts.push(value.slice(0, 4096));
    const basic = /^basic\s+([A-Za-z0-9+/=]+)$/i.exec(value.trim());
    if (basic) {
      try {
        parts.push(atob(basic[1]));
      } catch {
        // not base64 — the raw value is already scanned
      }
    }
  }
  return parts.join("\n");
}
