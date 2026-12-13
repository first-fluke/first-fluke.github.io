import type { Env } from "./env";
import { handleLedgerRequest, pruneLedger, type LedgerStorage } from "./honeypot/ledger";

type Hit = { ipHash: string; at: number };
const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;

// One object across all locations and products. The rolling hour cap bounds
// the stored history to 960 hits. Never persist a plaintext IP.
export class ContactLimits {
  constructor(private readonly state: DurableObjectState) {}

  async fetch(request: Request): Promise<Response> {
    // Honeypot ledger objects share this class (named "hp:*"), so the
    // honeypot needs no new class or migration.
    const { pathname } = new URL(request.url);
    if (pathname.startsWith("/hp/")) {
      return handleLedgerRequest(this.state.storage as unknown as LedgerStorage, pathname, request);
    }
    const ipHash = await request.text();
    const storage = this.state.storage;
    const allowed = await storage.transaction(async (txn) => {
      const now = Date.now();
      const hits = (await txn.get<Hit[]>("hits") ?? []).filter(h => h.at > now - day);
      const sameIp = hits.filter(h => h.ipHash === ipHash);
      const recent = (h: Hit) => h.at > now - minute;
      if (sameIp.length >= 10 || sameIp.filter(recent).length >= 3 ||
          hits.filter(recent).length >= 10 ||
          hits.filter(h => h.at > now - hour).length >= 40) {
        return false;
      }
      hits.push({ ipHash, at: now });
      await txn.put("hits", hits);
      await txn.setAlarm(now + day);
      return true;
    });
    return new Response(null, { status: allowed ? 204 : 429 });
  }

  async alarm() {
    const storage = this.state.storage;
    await storage.transaction(async (txn) => {
      const hits = await txn.get<Hit[]>("hits");
      const latest = hits?.at(-1);
      if (latest && latest.at + day <= Date.now()) await txn.delete("hits");
    });
    await pruneLedger(storage as unknown as LedgerStorage);
  }
}

export async function checkRateLimit(env: Env, ipHash: string): Promise<boolean> {
  if (!(await env.RATE_LIMIT_BURST.limit({ key: ipHash })).success) return false;
  const limits = env.CONTACT_LIMITS.getByName("all");
  const result = await limits.fetch("https://limits.internal/", { method: "POST", body: ipHash });
  return result.ok;
}
