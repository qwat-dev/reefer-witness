import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { analyze, parseCsv } from '../src/engine/index.ts';
import type { CaseInput } from '../src/engine/index.ts';
import { readCarrier, readTive, toReadings } from '../src/feeds/messages.ts';
import { firstBroken, seal, coveredBy, readPrint } from '../src/feeds/seal.ts';
import { offlineWindow, simulateMessages } from '../src/feeds/simulate.ts';
import { watchTrip } from '../src/feeds/watch.ts';

const root = new URL('../cases/', import.meta.url);
function load(id: string): { input: CaseInput; expected: { mainLegId: string | null; findings: string[] } } {
  const read = (file: string) => readFileSync(new URL(`${id}/${file}`, root), 'utf8');
  const meta = JSON.parse(read('case.json'));
  return {
    expected: meta.expected,
    input: {
      cargo: parseCsv(read('cargo.csv'), { timeColumn: 'timestamp', tempColumn: 'temperature_c', unit: 'C' }),
      container: parseCsv(read('container.csv'), { timeColumn: 'timestamp', tempColumn: 'return_air_c', unit: 'C' }),
      legs: meta.legs.map((l: { start: string; end: string }) => ({ ...l, start: Date.parse(l.start), end: Date.parse(l.end) })),
      thresholds: meta.thresholds,
      plannedDelivery: Date.parse(meta.plannedDelivery),
    },
  };
}
const kinds = (id: string) => {
  const { input } = load(id);
  return watchTrip(input, simulateMessages(input)).filter((e) => e.alert).map((e) => e.kind);
};

test('reads the device message that Tive documents', () => {
  // Values from the public example; extra fields are ignored.
  const body = { EntityName: 'VD0001', EntryTimeEpoch: 1612465056823, EntryTimeUtc: '2021-02-04T18:57:36.8229403', DeviceId: 'X1', Temperature: { Celsius: 23, Fahrenheit: 73.4 }, Shipment: null };
  assert.deepEqual(readTive(body), { t: 1612465056823, c: 23, deviceId: 'X1' });
});

test('rejects broken messages instead of guessing', () => {
  assert.throws(() => readTive({ EntryTimeEpoch: 1, DeviceId: 'X' }), /Celsius/);
  assert.throws(() => readTive(null), /not an object/);
  assert.throws(() => readCarrier({ type: 'OTHER' }), /unknown type/);
  assert.throws(() => readCarrier({ type: 'REEFER_MEASUREMENT', containerNumber: 'A', measuredAt: '2026-01-01T00:00:00', returnAirCelsius: 1 }), /time zone/);
});

test('repeated messages count once', () => {
  const [m] = simulateMessages(load('01-failure-at-sea').input);
  assert.equal(toReadings([m!, m!], m!.source).length, 1);
});

for (const id of readdirSync(root).sort()) {
  test(`case ${id}: the messages lead to the same findings as the files`, () => {
    const { input, expected } = load(id);
    const messages = simulateMessages(input);
    const result = analyze({ ...input, cargo: toReadings(messages, 'pallet'), container: toReadings(messages, 'carrier') });
    assert.equal(result.mainLegId, expected.mainLegId);
    assert.deepEqual(result.findings.map((f) => f.code).sort(), [...expected.findings].sort());
  });
}

test('each trip raises its own alerts', () => {
  assert.deepEqual(kinds('01-failure-at-sea'), ['containerOut', 'cargoConfirms']);
  assert.deepEqual(kinds('02-warm-before-handover'), ['cargoEarly']);
  assert.deepEqual(kinds('03-sensors-disagree'), ['cargoAlone']);
  assert.deepEqual(kinds('04-late-arrival'), ['plannedPassed']);
});

test('at sea the pallet is confirmed only once its stored readings arrive', () => {
  const { input } = load('01-failure-at-sea');
  const events = watchTrip(input, simulateMessages(input));
  const at = (kind: string) => events.find((e) => e.kind === kind)!.at;
  assert.ok(at('containerOut') < offlineWindow(input)!.to);
  assert.equal(at('cargoConfirms'), offlineWindow(input)!.to);
});

test('the seal finds the first changed, removed or added message', async () => {
  const messages = simulateMessages(load('01-failure-at-sea').input).slice(0, 40);
  const chain = await seal(messages);
  assert.equal(await firstBroken(messages, chain), null);
  const edited = messages.map((m, i) => (i === 12 ? { ...m, body: { ...(m.body as object), Temperature: { Celsius: 9 } } } : m));
  assert.equal(await firstBroken(edited, chain), 12);
  assert.equal(await firstBroken(messages.filter((_, i) => i !== 5), chain), 5);
  assert.equal(await firstBroken([...messages, messages[0]!], chain), 40);
});

test('a pasted fingerprint says how much of the chain it covers', () => {
  const chain = ['a', 'b', 'c'].map((ch) => ch.repeat(64));
  assert.equal(readPrint(` SHA-256: ${'C'.repeat(32)}\n${'C'.repeat(32)} `), chain[2]);
  for (const text of ['', 'abc', 'g'.repeat(64), 'a'.repeat(65)]) assert.equal(readPrint(text), null, text);
  assert.deepEqual([chain[2]!, chain[0]!, 'd'.repeat(64)].map((p) => coveredBy(p, chain)), [3, 1, 0]);
});
