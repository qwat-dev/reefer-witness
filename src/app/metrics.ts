/** The key figures of a case and the technical checks a reviewer would run. Everything comes from the readings. */
import { findDefrosts } from '../engine/index.ts';
import type { Analysis, CaseInput, Defrost, Reading } from '../engine/index.ts';

const MIN = 60_000;
const DAY = 86_400_000;

export interface Metrics {
  outMinutes: number;
  degreeHours: number;
  highest: Reading;
  gapMinutes: number;
}

export function metricsOf({ cargo }: CaseInput, { cargoExcursions, cargoGaps }: Analysis): Metrics {
  return {
    outMinutes: cargoExcursions.reduce((n, e) => n + e.minutes, 0),
    degreeHours: cargoExcursions.reduce((n, e) => n + e.degreeHours, 0),
    highest: cargo.reduce((top, r) => (r.c > top.c ? r : top)),
    gapMinutes: cargoGaps.reduce((n, g) => n + g.minutes, 0),
  };
}

export const defrostsOf = ({ container, thresholds }: Pick<CaseInput, 'container' | 'thresholds'>): Defrost[] => findDefrosts(container, thresholds.minExcursionMin);

const median = (values: number[]) => [...values].sort((a, b) => a - b)[values.length >> 1]!;

export interface Audit {
  defrost: { count: number; everyMinutes: number; longestMinutes: number } | null;
  /** The cargo when the carrier received it, and whether it had been in range since loading. */
  received: { reading: Reading; inRange: boolean } | null;
  /** The longest gap, and whether the container's log covers it without a lasting deviation. */
  gap: { start: number; minutes: number; covered: boolean } | null;
  /** How much the difference between both sensors changed from the first to the last days. */
  driftC: number | null;
  /** Usual air of the unit while the carrier had the cargo, without defrost cycles. Null without a container log. */
  air: {
    outside: Air;
    /** During the cargo's deviations, or null when none happened then. */
    during: Air | null;
    /** Lasting deviations of the return air while the cargo recorder was in range. */
    unmatched: number;
  } | null;
}

/** Medians. The supply air is null when the log does not have it. */
interface Air { supplyC: number | null; returnC: number }

export function auditOf(input: CaseInput, analysis: Analysis, supply: Reading[] = []): Audit {
  const { cargo, container, legs, thresholds: th } = input;
  const carrier = legs.filter((l) => l.custodian === 'carrier');
  const handover = carrier[0]!.start;
  const delivery = carrier.at(-1)!.end;
  const defrosts = defrostsOf(input);
  const waits = defrosts.slice(1).map((d, i) => (d.start - defrosts[i]!.start) / MIN);

  const reading = cargo.find((r) => r.t >= handover);
  const gap = [...analysis.cargoGaps].sort((a, b) => b.minutes - a.minutes)[0];
  const during = gap ? container.filter((r) => r.t >= gap.start && r.t <= gap.end) : [];
  const times = gap ? [gap.start, ...during.map((r) => r.t), gap.end] : [];
  const covered = during.length > 0 && times.every((t, i) => i === 0 || (t - times[i - 1]!) / MIN <= th.maxGapMin)
    && !analysis.containerExcursions.some((e) => e.start < gap!.end && gap!.start < e.end);

  const within = (r: Reading, periods: { start: number; end: number }[]) => periods.some((e) => r.t >= e.start && r.t <= e.end);
  const airIn = (keep: (r: Reading) => boolean): Air | null => {
    const usual = (readings: Reading[]) => {
      const kept = readings.filter((r) => r.t >= handover && r.t <= delivery && !within(r, defrosts) && keep(r)).map((r) => r.c);
      return kept.length > 0 ? median(kept) : null;
    };
    const returnC = usual(container);
    return returnC === null ? null : { supplyC: usual(supply), returnC };
  };
  const events = [...analysis.cargoExcursions, ...analysis.containerExcursions];
  const outside = airIn((r) => !within(r, events));

  // Failures and defrost cycles separate the two sensors for reasons that are not drift.
  const unusual = [...events, ...defrosts];
  const cargoAt = new Map(cargo.map((r) => [r.t, r.c]));
  const pairs = container
    .filter((r) => cargoAt.has(r.t) && r.t >= handover && r.t <= delivery && !within(r, unusual))
    .map((r) => ({ t: r.t, difference: cargoAt.get(r.t)! - r.c }));
  const span = Math.min(5 * DAY, (delivery - handover) / 3);
  const early = pairs.filter((p) => p.t <= handover + span).map((p) => p.difference);
  const late = pairs.filter((p) => p.t >= delivery - span).map((p) => p.difference);

  return {
    defrost: defrosts.length > 0 ? { count: defrosts.length, everyMinutes: median(waits), longestMinutes: Math.max(...defrosts.map((d) => d.minutes)) } : null,
    received: reading ? { reading, inRange: !analysis.cargoExcursions.some((e) => e.start <= reading.t) } : null,
    gap: gap ? { start: gap.start, minutes: gap.minutes, covered } : null,
    driftC: early.length >= 24 && late.length >= 24 ? median(late) - median(early) : null,
    air: outside && {
      outside,
      during: airIn((r) => within(r, analysis.cargoExcursions)),
      unmatched: analysis.containerExcursions.filter((e) => !analysis.cargoExcursions.some((c) => c.start < e.end && e.start < c.end)).length,
    },
  };
}
