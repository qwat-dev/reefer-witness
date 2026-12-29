import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildSample, sampleCase } from '../src/app/cases.ts';
import { featured } from '../src/app/trips.ts';
import { checkPulp, damageLimit, delayLimit, lossOf, parseAmount, parseTemperature } from '../src/app/claim.ts';
import { localDay, passedDeadlines } from '../src/engine/index.ts';
import { carrierExcursions, suggestedKinds, writeNotice } from '../src/app/notice.ts';
import type { NoticeForm } from '../src/app/notice.ts';
import { buildOwnCase, guessColumns } from '../src/app/own.ts';
import type { OwnDetails } from '../src/app/own.ts';
import { noPapers } from '../src/app/papers.ts';

test('amounts are read as written in Chile or abroad, and never guessed', () => {
  for (const [text, value] of [['25000', 25000], ['25.000', 25000], ['25,000', 25000], ['1.234.567', 1234567], ['25.000,50', 25000.5], ['25,000.50', 25000.5], ['12,5', 12.5], ['$ 300', 300], ['0', 0]] as const) {
    assert.equal(parseAmount(text), value, text);
  }
  for (const text of ['', 'abc', '-5', '1.2.3', '25.000.50', '1,2345']) assert.equal(parseAmount(text), null, text);
});

test('the damage limit takes the higher of packages and weight', () => {
  assert.deepEqual(damageLimit({ packages: 1, grossKg: 24000, unitValue: 2 }), { amount: 120000, basis: 'weight' });
  assert.deepEqual(damageLimit({ packages: 4800, grossKg: 24000, unitValue: 1 }), { amount: 4008000, basis: 'packages' });
});

test('the delay limit never exceeds the freight of the contract', () => {
  assert.equal(delayLimit(5000, 5000).amount, 5000);
  assert.equal(delayLimit(5000, 40000).amount, 12500);
});

test('a loss is never negative', () => {
  assert.equal(lossOf({ expected: 100, obtained: 40, extra: 5 }), 65);
  assert.equal(lossOf({ expected: 100, obtained: 140, extra: 5 }), 5);
});

const read = (name: string) => readFileSync(new URL(`../cases/01-failure-at-sea/${name}.csv`, import.meta.url), 'utf8');
const cargo = read('cargo');
const container = read('container');
const papers = noPapers();
papers.references.container = 'RWSU4829157';
const details: OwnDetails = {
  product: 'cherries', productName: '', from: 'San Antonio', to: 'Shanghai', offset: 'Z',
  loaded: '2026-11-20T08:00', handover: '2026-11-21T08:00', sailed: '2026-11-22T20:00', delivered: '2026-12-15T20:00',
  planned: '2026-12-11T20:00', plannedSailing: '', maxTransitDays: null, papers,
  setpointC: -0.5, toleranceC: 0.5, cargo: guessColumns(cargo), container: guessColumns(container),
};
const form: NoticeForm = { damage: true, delay: true, carrier: 'Carrier X', sender: '', onBehalfOf: null, nature: '40 boxes with rot' };

test('the notice states the facts of the case, in both languages', () => {
  const shipment = buildOwnCase(details, cargo, container);
  assert.deepEqual(suggestedKinds(shipment), { damage: true, delay: true });
  const en = writeNotice(shipment, form, 'en', 0);
  for (const part of ['To: Carrier X', 'RWSU4829157', '40 boxes with rot', 'own log also left the range', '4\u00a0days after the agreed date', 'articles 1027 and 1029', '[name, position and company]']) assert.ok(en.includes(part), part);
  const es = writeNotice(shipment, { ...form, delay: false, onBehalfOf: '' }, 'es', 0);
  for (const part of ['En nombre de [consignatario]', 'el artículo 1027 del Código']) assert.ok(es.includes(part), part);
  assert.ok(!es.includes('1029') && !es.includes('Atraso\n'));
});

test('the notice does not blame the carrier for what happened before handover', () => {
  // Handed over in the middle of the failure: only what follows belongs to the carrier.
  const shipment = buildOwnCase({ ...details, handover: '2026-12-01T16:00', sailed: '2026-12-01T20:00', planned: '' }, cargo, null);
  const [e] = carrierExcursions(shipment);
  assert.equal(e!.start, Date.parse('2026-12-01T16:00Z'));
  const before = buildOwnCase({ ...details, handover: '2026-12-04T08:00', sailed: '2026-12-05T08:00', planned: '' }, cargo, null);
  assert.deepEqual(carrierExcursions(before), []);
  assert.ok(!writeNotice(before, { ...form, delay: false }, 'en', 0).includes('in your charge'));
});

test('a deadline passes the day after, not on its last day', () => {
  const { deadlines } = buildSample(featured[0]!);
  assert.deepEqual([deadlines.visible, deadlines.hidden], ['2026-12-16', '2026-12-30']);
  const on = (day: string) => { const p = passedDeadlines(deadlines, day); return [p.visible, p.hidden, p.delay]; };
  assert.deepEqual(on('2026-12-16'), [false, false, false]);
  assert.deepEqual(on('2026-12-29'), [true, false, false]);
  assert.deepEqual(on('2026-12-30'), [true, false, false]);
  assert.deepEqual(on('2026-12-31'), [true, true, false]);
  assert.equal(localDay(new Date(2027, 0, 5, 23, 59)), '2027-01-05');
});

test('temperatures are read as typed, and never guessed', () => {
  for (const [text, value] of [['4,7', 4.7], ['-0.5', -0.5], ['−18 °C', -18], ['3', 3]] as const) assert.equal(parseTemperature(text), value, text);
  for (const text of ['', '-', 'abc', '4.7.1', '400', '40 °F']) assert.equal(parseTemperature(text), null, text);
});

test('the pulp is compared with the limit, the peak and the recorder at delivery', () => {
  const { input, analysis, delivery } = sampleCase('01-failure-at-sea')!;
  const warm = checkPulp(3, input, analysis, delivery);
  assert.deepEqual([warm.peakC, warm.beyondC, warm.agrees], [4.7, 3, true]);
  assert.ok(Math.abs(warm.atDeliveryC! + 0.5) < 0.4);
  assert.deepEqual([checkPulp(-0.5, input, analysis, delivery)].map((c) => [c.beyondC, c.agrees]), [[0, false]]);
  assert.deepEqual([checkPulp(-3, input, analysis, delivery)].map((c) => [c.beyondC, c.agrees]), [[-2, false]]);
  assert.equal(checkPulp(3, { ...input, cargo: input.cargo.slice(0, 50) }, analysis, delivery).atDeliveryC, null);
  const frozen = sampleCase('02-warm-before-handover')!;
  assert.equal(checkPulp(-30, frozen.input, frozen.analysis, frozen.delivery).beyondC, 0);
});
