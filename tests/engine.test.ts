import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analyze, chileNoticeDeadlines, csvHeaders, findExcursions, parseCsv, parseTimestamp } from '../src/engine/index.ts';
import type { CaseInput, CustodyLeg, Reading } from '../src/engine/index.ts';

const H = 3_600_000;
const legs: CustodyLeg[] = [
  { id: 'a', name: 'A', custodian: 'shipper', start: 0, end: 10 * H },
  { id: 'b', name: 'B', custodian: 'carrier', start: 10 * H, end: 20 * H },
];
const thresholds = { setpointC: 0, toleranceC: 1, minExcursionMin: 60, maxGapMin: 60 };
const series = (f: (h: number) => number, from = 0, to = 20): Reading[] =>
  Array.from({ length: to - from + 1 }, (_, i) => ({ t: (from + i) * H, c: f(from + i) }));
const codes = (input: Partial<CaseInput>) =>
  analyze({ cargo: series(() => 0), container: series(() => 0, 10), legs, thresholds, ...input }).findings.map((f) => f.code);
const csv = { timeColumn: 'time', tempColumn: 'temp', unit: 'C' } as const;

test('splits an excursion between custodians at the handover', () => {
  const [e] = findExcursions(series((h) => (h >= 8 && h <= 14 ? 3 : 0)), legs, thresholds);
  assert.equal(e!.minutes, 360);
  assert.equal(e!.degreeHours, 12);
  assert.deepEqual(e!.shares, [
    { legId: 'a', minutes: 120, degreeHours: 4 },
    { legId: 'b', minutes: 240, degreeHours: 8 },
  ]);
});

test('a reading exactly at the limit is in range', () => {
  assert.equal(findExcursions(series(() => 1), legs, thresholds).length, 0);
});

test('detects cold excursions (freezing risk)', () => {
  const [e] = findExcursions(series((h) => (h >= 12 && h <= 15 ? -4 : 0)), legs, thresholds);
  assert.equal(e!.kind, 'cold');
  assert.equal(e!.peakC, -4);
});

test('extra cold is not a failure for frozen cargo, but warming is', () => {
  const frozen = { ...thresholds, setpointC: -18, toleranceC: 3, frozen: true };
  const cold = series(() => -25);
  assert.deepEqual(analyze({ cargo: cold, container: series(() => -25, 10), legs, thresholds: frozen }).findings.map((f) => f.code), ['NO_CARRIER_EXCURSION']);
  const [e, ...rest] = findExcursions(series((h) => (h >= 12 && h <= 15 ? -10 : -25)), legs, frozen);
  assert.equal(e!.kind, 'warm');
  assert.equal(rest.length, 0);
});

test('a data gap splits an excursion instead of being counted as warm time', () => {
  const cargo = series((h) => (h >= 11 && h <= 18 ? 3 : 0)).filter((r) => r.t < 13 * H || r.t > 16 * H);
  const found = findExcursions(cargo, legs, thresholds);
  assert.deepEqual(found.map((e) => e.minutes), [60, 60]);
});

test('reports fruit out of range at handover', () => {
  const found = codes({ cargo: series((h) => (h >= 8 && h <= 12 ? 3 : 0)) });
  assert.ok(found.includes('OUT_OF_RANGE_AT_HANDOVER'));
  assert.ok(found.includes('EXCURSION_BEFORE_HANDOVER'));
});

test('missing container data is not treated as a contradiction', () => {
  const found = codes({ cargo: series((h) => (h >= 12 && h <= 15 ? 3 : 0)), container: [] });
  assert.deepEqual(found, ['CONTAINER_DATA_MISSING']);
});

test('reports a recorder that stops before delivery', () => {
  assert.ok(codes({ cargo: series(() => 0, 0, 15) }).includes('CARGO_COVERAGE_INCOMPLETE'));
});

test('reports once a recorder with no data in carrier custody', () => {
  const found = codes({ cargo: series(() => 0, 0, 5) });
  assert.equal(found.filter((c) => c === 'CARGO_COVERAGE_INCOMPLETE').length, 1);
});

test('rejects legs with holes between them', () => {
  assert.throws(() => codes({ legs: [legs[0]!, { ...legs[1]!, start: 11 * H }] }), /must start when/);
});

test('reads semicolons, decimal commas, quotes, BOM and Fahrenheit', () => {
  const text = '\uFEFF"time";"temp"\r\n"2026-01-01 00:00";"33,8"\r\n';
  assert.deepEqual(csvHeaders(text), ['time', 'temp']);
  const [r] = parseCsv(text, { ...csv, unit: 'F', defaultOffset: '-03:00' });
  assert.equal(r!.t, Date.parse('2026-01-01T03:00:00Z'));
  assert.ok(Math.abs(r!.c - 1) < 1e-9);
});

test('a blank temperature is skipped, never read as zero', () => {
  assert.equal(parseCsv('time,temp\n2026-01-01T00:00Z,\n2026-01-01T01:00Z,2\n', csv).length, 1);
});

test('rejects ambiguous dates, unreal dates and missing time zones', () => {
  assert.throws(() => parseTimestamp('03/04/2026 10:00', 'Z'), /not an ISO/);
  assert.throws(() => parseTimestamp('2026-02-30 10:00', 'Z'), /not a real date/);
  assert.throws(() => parseTimestamp('2026-02-10 10:00'), /no time zone/);
});

test('errors name the line of the file', () => {
  assert.throws(() => parseCsv('time,temp\n2026-01-01T00:00Z,1\n2026-01-01T01:00Z,abc\n', csv), /Line 3/);
  assert.throws(() => parseCsv('time,temp\n2026-01-01T00:00Z,1\n2026-01-01T00:00Z,2\n', csv), /Line 3/);
});

test('Chilean notice deadlines', () => {
  // Saturday delivery: Sunday is skipped.
  assert.deepEqual(chileNoticeDeadlines('2026-11-21'), { rule: 'CL-CCOM-1027', visible: '2026-11-23', hidden: '2026-12-06', delay: '2027-01-20' });
  assert.equal(chileNoticeDeadlines('2026-12-31', ['2027-01-01']).visible, '2027-01-02');
  assert.throws(() => chileNoticeDeadlines('2026-13-01'), /not a real date/);
});

test('a delay counts only past one day, and only with an agreed date', () => {
  const cargo = series(() => 0, 0, 60);
  const container = series(() => 0, 10, 60);
  const late: CustodyLeg[] = [legs[0]!, { ...legs[1]!, end: 60 * H }];
  const run = (plannedDelivery?: number) =>
    analyze({ cargo, container, legs: late, thresholds, ...(plannedDelivery === undefined ? {} : { plannedDelivery }) }).findings;
  assert.ok(!run().some((f) => f.code === 'DELIVERED_LATE'));
  assert.ok(!run(36 * H).some((f) => f.code === 'DELIVERED_LATE'));
  const [first] = run(12 * H);
  assert.equal(first!.code, 'DELIVERED_LATE');
  assert.equal(first!.data.minutes, 48 * 60);
});
