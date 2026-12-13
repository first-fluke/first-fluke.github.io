// Attacker effort spent on the PoW ladder: puzzle time, poll waiting time and
// request count, plus the highest step reached (adaptive start). Kept per IP
// (inside the IP record) and per fingerprint (its own small object). Bounded:
// fixed-size fields and at most MAX_OPEN open challenge timestamps.

const minute = 60_000;
export const MAX_OPEN = 6;
const OPEN_WINDOW_MS = 30 * minute;
const RETENTION_MS = 7 * 24 * 60 * minute;
// Above this a solver is native code (browsers manage ~0.1–1 MH/s).
export const FAST_NATIVE_HPS = 2_000_000;

export interface EffortStats {
  max: number; // highest step index issued (never lowered)
  powMs: number;
  waitMs: number;
  solves: number;
  reqs: number;
  open: number[]; // issue times of unsolved challenges, newest last
  lastAt: number;
  hps?: number; // measured hash rate (hashes per second), biased high
  fast?: boolean; // classified fast_native (native solver or non-browser client)
}

export interface EffortDelta {
  // issue: new entry (start adaptively); next: chain moved on to `step` after
  // a poll wait; solve: step solved; poll: early status poll.
  phase: "issue" | "next" | "solve" | "poll";
  step?: number;
  floor?: number;
  ms?: number;
  top: number; // last ladder index, used when the open cap is hit
  forceTop?: boolean;
  hps?: number; // solve: rate observed for this solve
  fast?: boolean; // the request itself looks like a native client
}

export interface EffortResult {
  start: number;
  capped: boolean;
  max: number;
  powMs: number;
  waitMs: number;
  solves: number;
  reqs: number;
  hps: number;
  fast: boolean;
}

// One noisy solve should not let a fast solver look slow: a new reading
// replaces the estimate only upward, otherwise they are averaged.
export function blendRate(prev: number, observed: number): number {
  if (!(observed > 0)) return prev;
  if (!(prev > 0)) return observed;
  return Math.max(observed, (prev + observed) / 2);
}

export function applyEffort(
  prior: EffortStats | undefined,
  delta: EffortDelta,
  now: number,
): { stats: EffortStats; result: EffortResult } {
  const s: EffortStats =
    prior && prior.lastAt + RETENTION_MS > now
      ? { ...prior, open: prior.open.filter((t) => t > now - OPEN_WINDOW_MS) }
      : { max: 0, powMs: 0, waitMs: 0, solves: 0, reqs: 0, open: [], lastAt: now };
  s.reqs += 1;
  s.lastAt = now;
  const ms = Math.max(0, Math.round(delta.ms ?? 0));
  let start = -1;
  let capped = false;

  if (delta.phase === "issue" || delta.phase === "next") {
    if (delta.phase === "next") s.waitMs += ms;
    // Entries start at the highest step this IP/fingerprint/chain has seen;
    // a chain moving on keeps its own step. Neither ever goes down.
    start = delta.phase === "issue"
      ? Math.max(s.max, delta.floor ?? 0)
      : Math.max(delta.step ?? 0, delta.floor ?? 0);
    if (delta.forceTop) start = Math.max(start, delta.top);
    if (s.open.length >= MAX_OPEN) {
      start = Math.max(start, delta.top);
      capped = true;
    } else {
      s.open.push(now);
    }
    s.max = Math.max(s.max, start);
  } else if (delta.phase === "solve") {
    s.powMs += ms;
    s.solves += 1;
    s.open.shift();
    s.max = Math.max(s.max, (delta.step ?? 0) + 1);
    s.hps = blendRate(s.hps ?? 0, delta.hps ?? 0);
  }
  if (delta.fast || (s.hps ?? 0) >= FAST_NATIVE_HPS) s.fast = true;

  return {
    stats: s,
    result: {
      start, capped, max: s.max, powMs: s.powMs, waitMs: s.waitMs, solves: s.solves, reqs: s.reqs,
      hps: s.hps ?? 0, fast: s.fast === true,
    },
  };
}

export function effortLive(stats: EffortStats | undefined, now: number): boolean {
  return Boolean(stats) && (stats as EffortStats).lastAt + RETENTION_MS > now;
}
