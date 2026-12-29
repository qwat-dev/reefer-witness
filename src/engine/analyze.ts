import type { Analysis, CaseInput, CustodyLeg, Excursion, Finding, Gap, LegShare, Reading, Thresholds } from './types.ts';

const MIN = 60_000;
const HOUR = 60 * MIN;
/** Smaller differences are ordinary berthing time, not a delay. */
const LATE_AFTER = 24 * HOUR;

function validate({ cargo, container, legs, thresholds, plannedDelivery, voyage }: CaseInput): void {
  if (cargo.length === 0) throw new Error('The cargo recorder has no readings');
  for (const series of [cargo, container]) {
    for (let i = 1; i < series.length; i++) {
      if (series[i]!.t <= series[i - 1]!.t) throw new Error('Readings must be in time order, without repeats');
    }
  }
  if (legs.length === 0) throw new Error('Add at least one custody leg');
  for (const [i, leg] of legs.entries()) {
    if (leg.end <= leg.start) throw new Error(`Leg "${leg.name}" must end after it starts`);
    if (i > 0 && leg.start !== legs[i - 1]!.end) {
      throw new Error(`Leg "${leg.name}" must start when "${legs[i - 1]!.name}" ends`);
    }
  }
  if (new Set(legs.map((l) => l.id)).size !== legs.length) throw new Error('Leg ids must be unique');
  if (!legs.some((l) => l.custodian === 'carrier')) throw new Error('Mark at least one leg as carrier custody');
  if (!Number.isFinite(thresholds.setpointC)) throw new Error('The set point must be a number');
  if (plannedDelivery !== undefined && !Number.isFinite(plannedDelivery)) throw new Error('The planned delivery must be a date');
  for (const v of [voyage?.departure, voyage?.plannedDeparture, voyage?.maxTransitMin]) {
    if (v !== undefined && !Number.isFinite(v)) throw new Error('The voyage must have valid dates and a valid transit');
  }
  for (const v of [thresholds.toleranceC, thresholds.minExcursionMin, thresholds.maxGapMin]) {
    if (!Number.isFinite(v) || v < 0) throw new Error('Thresholds must be zero or more');
  }
}

/** Splits [a, b] between legs. Deviation is linear between the two readings. */
function addToLegs(shares: Map<string, LegShare>, legs: CustodyLeg[], a: Reading, b: Reading, over: (c: number) => number): void {
  const at = (t: number) => over(a.c) + ((over(b.c) - over(a.c)) * (t - a.t)) / (b.t - a.t);
  for (const leg of legs) {
    const from = Math.max(a.t, leg.start);
    const to = Math.min(b.t, leg.end);
    if (to <= from) continue;
    const share = shares.get(leg.id) ?? { legId: leg.id, minutes: 0, degreeHours: 0 };
    share.minutes += (to - from) / MIN;
    share.degreeHours += (((at(from) + at(to)) / 2) * (to - from)) / HOUR;
    shares.set(leg.id, share);
  }
}

/** Duration runs from first to last out-of-range reading, so it never claims more than was recorded. */
export function findExcursions(readings: Reading[], legs: CustodyLeg[], th: Thresholds): Excursion[] {
  const found: Excursion[] = [];
  for (const kind of th.frozen ? (['warm'] as const) : (['warm', 'cold'] as const)) {
    const over = (c: number) => (kind === 'warm' ? c - (th.setpointC + th.toleranceC) : th.setpointC - th.toleranceC - c);
    let run: Reading[] = [];
    const close = () => {
      const first = run[0];
      const last = run.at(-1);
      if (first && last && last.t > first.t && (last.t - first.t) / MIN >= th.minExcursionMin) {
        const shares = new Map<string, LegShare>();
        let degreeHours = 0;
        for (let i = 1; i < run.length; i++) {
          const a = run[i - 1]!;
          const b = run[i]!;
          addToLegs(shares, legs, a, b, over);
          degreeHours += (((over(a.c) + over(b.c)) / 2) * (b.t - a.t)) / HOUR;
        }
        const temps = run.map((r) => r.c);
        found.push({
          kind,
          start: first.t,
          end: last.t,
          minutes: (last.t - first.t) / MIN,
          peakC: kind === 'warm' ? Math.max(...temps) : Math.min(...temps),
          degreeHours,
          shares: [...shares.values()],
        });
      }
      run = [];
    };
    for (const r of readings) {
      const previous = run.at(-1);
      if (previous && (r.t - previous.t) / MIN > th.maxGapMin) close();
      if (over(r.c) > 0) run.push(r);
      else close();
    }
    close();
  }
  return found.sort((a, b) => a.start - b.start);
}

export function findGaps(readings: Reading[], maxGapMin: number): Gap[] {
  const gaps: Gap[] = [];
  for (let i = 1; i < readings.length; i++) {
    const start = readings[i - 1]!.t;
    const end = readings[i]!.t;
    if ((end - start) / MIN > maxGapMin) gaps.push({ start, end, minutes: (end - start) / MIN });
  }
  return gaps;
}

const overlaps = (a: { start: number; end: number }, b: { start: number; end: number }) => a.start < b.end && b.start < a.end;

export function analyze(input: CaseInput): Analysis {
  validate(input);
  const { cargo, container, legs, thresholds: th, plannedDelivery, voyage } = input;
  const cargoExcursions = findExcursions(cargo, legs, th);
  const containerExcursions = findExcursions(container, legs, th);
  const cargoGaps = findGaps(cargo, th.maxGapMin);
  const findings: Finding[] = [];

  const custodian = new Map(legs.map((l) => [l.id, l.custodian]));
  const carrierLegs = legs.filter((l) => l.custodian === 'carrier');
  const handover = carrierLegs[0]!.start;
  const delivery = carrierLegs.at(-1)!.end;

  const totals = new Map<string, number>();
  for (const s of cargoExcursions.flatMap((e) => e.shares)) totals.set(s.legId, (totals.get(s.legId) ?? 0) + s.degreeHours);
  const mainLegId = [...totals].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  const late = plannedDelivery !== undefined && delivery - plannedDelivery > LATE_AFTER;
  if (late) {
    findings.push({
      code: 'DELIVERED_LATE',
      side: 'supports',
      weight: 'high',
      start: plannedDelivery,
      end: delivery,
      data: { minutes: (delivery - plannedDelivery) / MIN },
    });
  }

  if (voyage?.plannedDeparture !== undefined && voyage.departure - voyage.plannedDeparture > LATE_AFTER) {
    const { departure, plannedDeparture } = voyage;
    // Cargo handed over after the booked departure gives the carrier its excuse.
    const excused = handover > plannedDeparture;
    findings.push({
      code: excused ? 'HANDED_OVER_LATE' : 'DEPARTED_LATE',
      side: excused ? 'against' : 'supports',
      weight: 'medium',
      start: plannedDeparture,
      end: excused ? handover : departure,
      data: { minutes: ((excused ? handover : departure) - plannedDeparture) / MIN },
    });
  }

  const transitLimit = voyage?.maxTransitMin === undefined ? Infinity : voyage.departure + voyage.maxTransitMin * MIN;
  const overTransit = delivery - transitLimit > LATE_AFTER;
  if (overTransit) {
    findings.push({ code: 'TRANSIT_EXCEEDED', side: 'supports', weight: 'high', start: transitLimit, end: delivery, data: { minutes: (delivery - transitLimit) / MIN } });
  }

  const inCarrier = cargoExcursions.filter((e) => e.shares.some((s) => custodian.get(s.legId) === 'carrier'));
  if (inCarrier.length === 0) {
    findings.push({ code: 'NO_CARRIER_EXCURSION', side: 'against', weight: late || overTransit ? 'medium' : 'high', start: handover, end: delivery, data: { late: late || overTransit ? 1 : 0 } });
  }

  for (const e of cargoExcursions) {
    const before = e.shares.filter((s) => legs.find((l) => l.id === s.legId)!.end <= handover);
    if (before.length > 0) {
      findings.push({
        code: 'EXCURSION_BEFORE_HANDOVER',
        side: 'against',
        weight: 'high',
        start: e.start,
        end: Math.min(e.end, handover),
        data: { minutes: before.reduce((n, s) => n + s.minutes, 0), peakC: e.peakC },
      });
    }
  }

  const atHandover = cargo.find((r) => r.t >= handover);
  if (atHandover && (atHandover.t - handover) / MIN <= th.maxGapMin && (th.frozen ? atHandover.c - th.setpointC : Math.abs(atHandover.c - th.setpointC)) > th.toleranceC) {
    findings.push({
      code: 'OUT_OF_RANGE_AT_HANDOVER',
      side: 'against',
      weight: 'high',
      start: atHandover.t,
      end: atHandover.t,
      data: { temperatureC: atHandover.c, setpointC: th.setpointC },
    });
  }

  for (const e of inCarrier) {
    const start = Math.max(e.start, handover);
    const end = Math.min(e.end, delivery);
    const during = container.filter((r) => r.t >= start && r.t <= end);
    const covered =
      during.length > 0 &&
      (during[0]!.t - start) / MIN <= th.maxGapMin &&
      (end - during.at(-1)!.t) / MIN <= th.maxGapMin &&
      findGaps(during, th.maxGapMin).length === 0;
    const confirmed = containerExcursions.some((c) => c.kind === e.kind && overlaps(c, { start, end }));
    const common = { start, end, data: { peakC: e.peakC, minutes: (end - start) / MIN } };
    if (confirmed) findings.push({ code: 'CONTAINER_CONFIRMS_CARGO', side: 'supports', weight: 'high', ...common });
    else if (covered) findings.push({ code: 'CONTAINER_CONTRADICTS_CARGO', side: 'against', weight: 'medium', ...common });
    else findings.push({ code: 'CONTAINER_DATA_MISSING', side: 'against', weight: 'medium', ...common });
  }

  // A failure after the date the cargo should have arrived would not have happened on time.
  const extraFrom = Math.min(late ? plannedDelivery : Infinity, overTransit ? transitLimit : Infinity);
  for (const e of inCarrier) {
    const start = Math.max(e.start, extraFrom);
    const end = Math.min(e.end, delivery);
    if (end <= start) continue;
    findings.push({ code: 'EXCURSION_IN_EXTRA_TIME', side: 'supports', weight: 'high', start, end, data: { minutes: (end - start) / MIN, peakC: e.peakC } });
  }

  for (const g of cargoGaps) {
    if (!overlaps(g, { start: handover, end: delivery })) continue;
    findings.push({ code: 'CARGO_DATA_GAP', side: 'against', weight: 'medium', start: g.start, end: g.end, data: { minutes: g.minutes } });
  }

  for (const [start, end] of [
    [handover, Math.min(cargo[0]!.t, delivery)],
    [Math.max(cargo.at(-1)!.t, handover), delivery],
  ] as const) {
    if ((end - start) / MIN > th.maxGapMin) {
      findings.push({ code: 'CARGO_COVERAGE_INCOMPLETE', side: 'against', weight: 'medium', start, end, data: { minutes: (end - start) / MIN } });
    }
  }

  const order = { high: 0, medium: 1, low: 2 };
  findings.sort((a, b) => order[a.weight] - order[b.weight] || a.start - b.start);
  return { cargoExcursions, containerExcursions, cargoGaps, mainLegId, findings };
}
