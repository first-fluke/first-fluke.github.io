// In-memory stand-ins for the Durable Object storage and namespace, so the
// honeypot ledger runs through the real ContactLimits class in tests.
import { createHash } from "node:crypto";
import { vi } from "vitest";
import { ContactLimits } from "../src/ratelimit";

export function memoryStorage() {
  const data = new Map<string, unknown>();
  const txn = {
    get: async (key: string) => structuredClone(data.get(key)),
    put: async (key: string, value: unknown) => {
      data.set(key, structuredClone(value));
    },
    delete: async (key: string) => data.delete(key),
    setAlarm: vi.fn(async () => undefined),
  };
  const storage = { transaction: <T>(fn: (t: typeof txn) => Promise<T>) => fn(txn) };
  return { data, txn, storage };
}

export function memoryLimits() {
  const objects = new Map<string, { obj: ContactLimits; data: Map<string, unknown> }>();
  const ns = {
    getByName(name: string) {
      let entry = objects.get(name);
      if (!entry) {
        const { data, storage } = memoryStorage();
        entry = { obj: new ContactLimits({ storage } as unknown as DurableObjectState), data };
        objects.set(name, entry);
      }
      const { obj } = entry;
      return { fetch: (input: string, init?: RequestInit) => obj.fetch(new Request(input, init)) };
    },
  };
  return { ns: ns as unknown as DurableObjectNamespace, objects };
}

export function collectingCtx() {
  const pending: Promise<unknown>[] = [];
  const ctx = {
    waitUntil: (p: Promise<unknown>) => {
      pending.push(p);
    },
    passThroughOnException: () => undefined,
  } as unknown as ExecutionContext;
  return { ctx, flush: () => Promise.all(pending.splice(0)) };
}

// Brute-force a PoW challenge the way the decoy page's script does.
export function solve(challenge: string, bits: number): number {
  for (let n = 0; ; n++) {
    const d = createHash("sha256").update(`${challenge}:${n}`).digest();
    let left = bits;
    let i = 0;
    let ok = true;
    while (left >= 8) {
      if (d[i++] !== 0) { ok = false; break; }
      left -= 8;
    }
    if (ok && (left === 0 || d[i] >> (8 - left) === 0)) return n;
  }
}
