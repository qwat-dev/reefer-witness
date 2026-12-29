import type { Reading } from './types.ts';

export interface Defrost {
  /** Last reading before the rise. */
  start: number;
  /** First reading back to normal. */
  end: number;
  minutes: number;
  peakC: number;
  /** Times of the raised readings. */
  raised: number[];
}

const MIN = 60_000;
/** A jump between two readings. A cooling failure climbs more slowly. */
const RISE_C = 1.5;

/**
 * Short and regular rises of the return air, as a unit makes when it melts the ice on its coil.
 * Only a repeated rhythm counts: an isolated peak has some other explanation, and is left as it is.
 */
export function findDefrosts(readings: Reading[], maxMinutes: number): Defrost[] {
  const found: Defrost[] = [];
  const add = (from: number, to: number, first: number, last: number) => {
    const start = readings[from]!.t;
    const end = readings[to]!.t;
    const minutes = (end - start) / MIN;
    if (minutes <= maxMinutes) {
      const raised = readings.slice(first, last + 1);
      found.push({ start, end, minutes, peakC: Math.max(...raised.map((r) => r.c)), raised: raised.map((r) => r.t) });
    }
    return minutes <= maxMinutes;
  };
  let i = 1;
  // The log may start in the middle of a cycle.
  if (readings.length > 1 && readings[0]!.c - readings[1]!.c >= RISE_C && add(0, 1, 0, 0)) i = 2;
  for (; i < readings.length; i++) {
    const base = readings[i - 1]!.c;
    if (readings[i]!.c - base < RISE_C) continue;
    let peak = readings[i]!.c;
    let j = i + 1;
    while (j < readings.length && readings[j]!.c > base + (peak - base) / 2 && (readings[j]!.t - readings[i - 1]!.t) / MIN <= maxMinutes) {
      peak = Math.max(peak, readings[j]!.c);
      j++;
    }
    if (add(i - 1, Math.min(j, readings.length - 1), i, j - 1)) i = j;
  }
  return isRegular(found) ? found : [];
}

/** Most waits between peaks are the usual one, or a multiple of it when a cycle was not recorded. */
function isRegular(found: Defrost[]): boolean {
  if (found.length < 4) return false;
  const waits = found.slice(1).map((d, i) => d.start - found[i]!.start);
  const usual = [...waits].sort((a, b) => a - b)[waits.length >> 1]!;
  const onTime = waits.filter((w) => Math.abs(w / usual - Math.max(1, Math.round(w / usual))) <= 0.1);
  return onTime.length >= waits.length * 0.8;
}
