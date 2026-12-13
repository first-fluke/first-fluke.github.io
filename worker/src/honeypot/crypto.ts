// Keyed hashing shared by the honeypot: canaries, PoW challenges and the
// per-IP ledger key. The key is derived from a configured secret so tokens
// minted in one isolate verify in every other one.

const encoder = new TextEncoder();

export interface SigningEnv {
  HONEYPOT_SIGNING_KEY?: string;
  SUPPORT_INGEST_SECRET?: string;
}

let cached: { source: string; key: Promise<CryptoKey> } | null = null;
let ephemeral: string | null = null;

export function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let out = "";
  for (const b of bytes) out += b.toString(16).padStart(2, "0");
  return out;
}

export function randomHex(bytes: number): string {
  return toHex(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function sha256Hex(input: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", encoder.encode(input)));
}

// HONEYPOT_SIGNING_KEY wins; otherwise a domain-separated derivation of the
// ingest secret. Declared fallback for local dev and tests with neither set:
// a per-isolate random key, so canaries only verify inside that isolate.
function signingSource(env: SigningEnv): string {
  const configured = env.HONEYPOT_SIGNING_KEY?.trim() || env.SUPPORT_INGEST_SECRET?.trim();
  if (configured) return configured;
  ephemeral ??= randomHex(32);
  return ephemeral;
}

export async function hmacHex(env: SigningEnv, message: string): Promise<string> {
  const source = signingSource(env);
  if (!cached || cached.source !== source) {
    const key = crypto.subtle
      .digest("SHA-256", encoder.encode(`ff-honeypot-v1:${source}`))
      .then((raw) =>
        crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]),
      );
    cached = { source, key };
  }
  const sig = await crypto.subtle.sign("HMAC", await cached.key, encoder.encode(message));
  return toHex(sig);
}

export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Ledger key for one client IP. Keyed, so the Durable Object name never
// reveals the address and cannot be precomputed by an outsider.
export async function ipTag(env: SigningEnv, ip: string): Promise<string> {
  return (await hmacHex(env, `ip:${ip}`)).slice(0, 16);
}

export function base64UrlEncode(text: string): string {
  const bytes = encoder.encode(text);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function base64UrlDecode(input: string): string | null {
  try {
    const padded = input.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}
