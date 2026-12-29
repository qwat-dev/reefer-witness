import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sampleCase } from '../src/app/cases.ts';
import { auditOf, metricsOf } from '../src/app/metrics.ts';
import { readSupply } from '../src/app/own.ts';
import { trips } from '../src/app/trips.ts';
import { findDefrosts } from '../src/engine/index.ts';

const HOUR = 3_600_000;
const log = (hours: number, c: (h: number) => number) => Array.from({ length: hours * 2 + 1 }, (_, i) => ({ t: (i / 2) * HOUR, c: c(i / 2) }));

test('regular short peaks are defrost cycles, also at both ends of the log', () => {
  const found = findDefrosts(log(48, (h) => (h % 12 === 0 ? 3 : 0)), 120);
  assert.equal(found.length, 5);
  assert.deepEqual(found.map((d) => d.start / HOUR), [0, 11.5, 23.5, 35.5, 47.5]);
  assert.ok(found.every((d) => d.peakC === 3 && d.minutes <= 60));
});

test('peaks without a rhythm, slow rises and long rises are not defrost cycles', () => {
  assert.deepEqual(findDefrosts(log(60, (h) => ([3, 10, 31, 37, 58].includes(h) ? 3 : 0)), 120), []);
  assert.deepEqual(findDefrosts(log(96, (h) => Math.min(h % 24, 24 - (h % 24), 6)), 120), []);
  assert.deepEqual(findDefrosts(log(96, (h) => (h % 12 < 4 ? 3 : 0)), 120), []);
  assert.deepEqual(findDefrosts([], 120), []);
});

test('the front page example gives the figures it shows', () => {
  const { input, analysis } = sampleCase('03-sensors-disagree')!;
  const m = metricsOf(input, analysis);
  assert.deepEqual([m.outMinutes / 60, Math.round(m.degreeHours * 10) / 10, m.highest.c, m.gapMinutes / 60], [17, 44.4, 16.2, 12]);
  const a = auditOf(input, analysis);
  assert.equal(a.defrost?.everyMinutes, 720);
  assert.equal(a.received?.inRange, true);
  assert.equal(a.gap?.covered, true);
  assert.ok(Math.abs(a.driftC!) < 0.1);
});

test('the audit notices a drifting recorder and a gap that nothing covers', () => {
  const { input, analysis } = sampleCase('03-sensors-disagree')!;
  const first = input.cargo[0]!.t;
  const drifting = { ...input, cargo: input.cargo.map((r) => ({ t: r.t, c: r.c + (r.t - first) / (700 * HOUR) })) };
  assert.ok(auditOf(drifting, analysis).driftC! > 0.6);
  const alone = auditOf({ ...input, container: [] }, analysis);
  assert.deepEqual([alone.defrost, alone.gap?.covered, alone.driftC], [null, false, null]);
});

test('every sample shows its defrost cycles', () => {
  for (const trip of trips) {
    const { input, analysis } = sampleCase(trip.id)!;
    assert.equal(auditOf(input, analysis).defrost?.everyMinutes, 720, trip.id);
  }
});

test('the supply air of an uploaded log is optional and never stops the analysis', () => {
  const columns = { timeColumn: 'time', tempColumn: 'return', unit: 'C' as const };
  const read = (header: string, cells: string) => readSupply(`${header}\n2026-01-01T00:00Z,${cells}\n`, columns, '+00:00', 0, Infinity).map((r) => r.c);
  assert.deepEqual(read('time,return,supply air', '5,4'), [4]);
  assert.deepEqual(read('time,return,Aire de impulsión', '5,4'), [4]);
  assert.deepEqual(read('time,return', '5'), []);
  assert.deepEqual(read('time,return,supply air', '5,error'), []);
  assert.deepEqual(read('time,return,supply setpoint', '5,4'), []);
});

test('the audit separates the air of the unit during the event from the rest of the trip', () => {
  const at = (id: string) => { const { input, analysis, supply } = sampleCase(id)!; return auditOf(input, analysis, supply).air!; };
  const failure = at('01-failure-at-sea');
  assert.ok(Math.abs(failure.outside.returnC + 0.5) < 0.2 && Math.abs(failure.outside.supplyC! + 0.9) < 0.2);
  assert.ok(failure.during!.returnC > 5 && failure.during!.supplyC! > 4);
  assert.equal(failure.unmatched, 0);
  const contradicted = at('03-sensors-disagree');
  assert.ok(Math.abs(contradicted.during!.returnC - contradicted.outside.returnC) < 0.3);
  assert.equal(at('04-late-arrival').during, null);
  const { input, analysis } = sampleCase('01-failure-at-sea')!;
  assert.equal(auditOf({ ...input, container: [] }, analysis).air, null);
  assert.equal(auditOf(input, analysis).air!.outside.supplyC, null);
});
