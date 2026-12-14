import { SECURITY_PILLAR_IDS } from "@/lib/architecture.constants";

/**
 * How the pinned security walkthrough spends its scroll: a short hold on the
 * approach, six legs between the seven stops, and a hold over the control
 * office. The page and the 3D scene both read these numbers, so the caption
 * and the camera always agree on where the visitor is.
 */

/** One number for each leg between two stops: a stop added to the list has to be given its leg. */
type PerLeg = typeof SECURITY_PILLAR_IDS extends readonly [unknown, ...infer Later]
  ? { readonly [Leg in keyof Later]: number }
  : never;

const LEAD = 0.25;
const TAIL = 0.45;
/** Scroll spent travelling to each next stop; the ride up to the front door is the long one. */
const LEGS: PerLeg = [0.9, 0.8, 0.85, 1.65, 1.1, 1.2];
/** How far along a leg the caption changes to the next stop. */
const HANDOVER: PerLeg = [0.5, 0.5, 0.5, 0.3, 0.38, 0.42];

const TOTAL = LEAD + LEGS.reduce((sum, leg) => sum + leg, 0) + TAIL;

/** Scroll progress (0..1 across the pinned track) at which the camera rests on each stop. */
export const SECURITY_STOP_PROGRESS: readonly number[] = SECURITY_PILLAR_IDS.map((_, index) => {
  let travelled = LEAD;
  for (let leg = 0; leg < index; leg++) travelled += LEGS[leg];
  return travelled / TOTAL;
});

const LAST_STOP = SECURITY_PILLAR_IDS.length - 1;

/** Mostly eased, with a little constant speed left in, so the camera never fully stops mid-scroll. */
function easeLeg(x: number) {
  const smooth = x * x * (3 - 2 * x);
  return 0.16 * x + 0.84 * smooth;
}

/**
 * Where the camera is on the route, as a stop number with a fraction:
 * 0 is the encrypted approach, 6 the control office, 3.5 halfway up to the door.
 */
export function securityJourneyAt(progress: number): number {
  const p = Math.min(1, Math.max(0, progress));
  if (p <= SECURITY_STOP_PROGRESS[0]) return 0;
  for (let leg = 0; leg < LAST_STOP; leg++) {
    const from = SECURITY_STOP_PROGRESS[leg];
    const to = SECURITY_STOP_PROGRESS[leg + 1];
    if (p <= to) return leg + easeLeg((p - from) / (to - from));
  }
  return LAST_STOP;
}

/** The stop whose caption shows at this scroll progress. */
export function securityStopAt(progress: number): number {
  const p = Math.min(1, Math.max(0, progress));
  for (let leg = LAST_STOP - 1; leg >= 0; leg--) {
    const from = SECURITY_STOP_PROGRESS[leg];
    const to = SECURITY_STOP_PROGRESS[leg + 1];
    if (p >= from + (to - from) * HANDOVER[leg]) return leg + 1;
  }
  return 0;
}
