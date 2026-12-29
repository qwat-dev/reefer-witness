import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { certainHolidays } from '../src/app/holidays.ts';
import { buildOwnCase, decodeFile, guessColumns, OwnCaseError } from '../src/app/own.ts';
import { neededDocuments, noPapers, paperProblems, validContainerNumber } from '../src/app/papers.ts';
import { cargoName, PRODUCT_IDS, PRODUCTS } from '../src/app/products.ts';
import type { OwnDetails } from '../src/app/own.ts';

const read = (name: string) => readFileSync(new URL(`../cases/01-failure-at-sea/${name}.csv`, import.meta.url), 'utf8');
const cargo = read('cargo');
const container = read('container');
const details: OwnDetails = {
  product: 'cherries', productName: '', from: 'San Antonio', to: 'Shanghai', offset: 'Z',
  loaded: '2026-11-20T08:00', handover: '2026-11-21T08:00', sailed: '2026-11-22T20:00', delivered: '2026-12-15T20:00', planned: '', plannedSailing: '', maxTransitDays: null, papers: noPapers(),
  setpointC: -0.5, toleranceC: 1,
  cargo: guessColumns(cargo), container: guessColumns(container),
};
const problem = (change: Partial<OwnDetails>, cargoCsv = cargo) => {
  try {
    buildOwnCase({ ...details, ...change }, cargoCsv, container);
  } catch (error) {
    assert.ok(error instanceof OwnCaseError, String(error));
    return error.problem;
  }
  return null;
};

test('own files give the same answer as the sample case they come from', () => {
  const { analysis } = buildOwnCase(details, cargo, container);
  assert.equal(analysis.mainLegId, 'sea');
  assert.deepEqual(analysis.findings.map((f) => f.code), ['CONTAINER_CONFIRMS_CARGO']);
});

test('without the container log, the analysis says it is missing', () => {
  const { analysis } = buildOwnCase({ ...details, container: null }, cargo, null);
  assert.deepEqual(analysis.findings.map((f) => f.code), ['CONTAINER_DATA_MISSING']);
});

test('columns and units are guessed from the header', () => {
  assert.deepEqual(guessColumns('No;Fecha y hora;Temperatura (°F)\n'), { timeColumn: 'Fecha y hora', tempColumn: 'Temperatura (°F)', unit: 'F' });
  assert.deepEqual(guessColumns('timestamp,supply_air_temp,return_air_c\n'), { timeColumn: 'timestamp', tempColumn: 'return_air_c', unit: 'C' });
  assert.equal(guessColumns('time,temp_f\n').unit, 'F');
});

test('each problem names what to correct', () => {
  assert.deepEqual(problem({ handover: '' }), { code: 'DATE_MISSING', field: 'handover' });
  assert.deepEqual(problem({ sailed: '2026-11-21T07:00' }), { code: 'DATE_ORDER', field: 'sailed' });
  assert.deepEqual(problem({ setpointC: NaN }), { code: 'LIMITS' });
  assert.deepEqual(problem({ loaded: '2025-11-20T08:00', handover: '2025-11-21T08:00', sailed: '2025-11-22T20:00', delivered: '2025-12-15T20:00' }), { code: 'OUTSIDE_TRIP', field: 'cargo' });
  const csv = problem({}, 'timestamp,temperature_c\n03/04/2026 10:00,1\n');
  assert.ok(csv?.code === 'CSV' && csv.error.problem === 'AMBIGUOUS_DATE' && csv.error.line === 2);
});

test('the notice period starts on the local day of delivery', () => {
  // 22:00 in Chile is already the next day in UTC.
  const own = buildOwnCase({ ...details, offset: '-03:00', delivered: '2026-12-15T22:00' }, cargo, container);
  assert.equal(own.deadlines.visible, '2026-12-16');
});

test('Good Friday and Holy Saturday are holidays', () => {
  assert.ok(['2026-04-03', '2026-04-04'].every((d) => certainHolidays(2026).includes(d)));
  assert.ok(certainHolidays(2027).includes('2027-03-26'));
});

test('decoding keeps every byte and refuses other encodings', () => {
  const bytes = new Uint8Array([0xef, 0xbb, 0xbf, 0x61]);
  assert.deepEqual(new TextEncoder().encode(decodeFile(bytes.buffer)!), bytes);
  assert.equal(decodeFile(new Uint8Array([0x61, 0xb0]).buffer), null);
});

const codes = (change: Partial<OwnDetails>) => buildOwnCase({ ...details, ...change }, cargo, container).analysis.findings.map((f) => f.code);

test('a ship that leaves late supports the claim, unless the cargo was late too', () => {
  assert.ok(codes({ plannedSailing: '2026-11-21T12:00' }).includes('DEPARTED_LATE'));
  assert.ok(codes({ plannedSailing: '2026-11-20T20:00' }).includes('HANDED_OVER_LATE'));
  assert.ok(!codes({ plannedSailing: '2026-11-22T10:00' }).some((c) => c === 'DEPARTED_LATE'), 'less than a day is ordinary');
});

test('a cooling failure in the extra time is tied to the delay', () => {
  // The sample fails at sea around day 9 to 10 of a 23-day voyage.
  assert.deepEqual(codes({ maxTransitDays: 20 }).filter((c) => /TRANSIT|EXTRA/.test(c)), ['TRANSIT_EXCEEDED']);
  assert.deepEqual(codes({ maxTransitDays: 5 }).filter((c) => /TRANSIT|EXTRA/.test(c)).sort(), ['EXCURSION_IN_EXTRA_TIME', 'TRANSIT_EXCEEDED']);
  assert.deepEqual(problem({ maxTransitDays: 0 }), { code: 'TRANSIT' });
});

test('losses from delay have their own notice period of 60 days', () => {
  assert.equal(buildOwnCase(details, cargo, container).deadlines.delay, '2027-02-13');
});

test('the container number carries a check digit', () => {
  assert.ok(validContainerNumber('CSQU3054383'));
  assert.ok(validContainerNumber('csqu 305438-3'));
  assert.ok(!validContainerNumber('CSQU3054384'));
  assert.ok(!validContainerNumber('CSQU305438'));
});

test('papers that contradict each other are reported', () => {
  const papers = noPapers();
  const dates = { sailed: '2026-11-22T20:00', plannedSailing: '2026-11-21T12:00' };
  assert.deepEqual(paperProblems(papers, dates), []);
  papers.references.billOfLading = 'BL-1';
  papers.documents.billOfLading = { number: 'BL 2', date: '2026-11-23', sha256: '', fileName: '' };
  papers.documents.dus = { number: '1', date: '2026-11-22', sha256: '', fileName: '' };
  assert.deepEqual(paperProblems(papers, dates), ['BILL_DATE', 'BILL_NUMBER', 'DUS_LATE']);
});

test('each claim asks for the documents that back it', () => {
  assert.deepEqual(neededDocuments(['DEPARTED_LATE']), ['bookingConfirmation', 'dus', 'billOfLading', 'delayNotice']);
  assert.deepEqual(neededDocuments([]), ['billOfLading']);
});

test('a frozen set point makes only warming count', () => {
  const colder = cargo.replace(/,-?\d+\.\d/g, ',-25.0');
  const { analysis } = buildOwnCase({ ...details, setpointC: -18, toleranceC: 3, container: null }, colder, null);
  assert.deepEqual(analysis.findings.map((f) => f.code), ['NO_CARRIER_EXCURSION']);
});

test('each product has a name in both languages and a sensible reference', () => {
  for (const id of PRODUCT_IDS) {
    const { name, low, high, group } = PRODUCTS[id];
    assert.ok(name.en && name.es, id);
    assert.ok(low === null ? group === 'frozen' && high === -18 : low <= high, id);
  }
  assert.equal(cargoName({ product: 'other', productName: ' Quinoa ' }, 'es'), 'Quinoa');
  assert.equal(cargoName({ product: '', productName: '' }, 'en'), '');
});

test('the sample containers have valid check digits', () => {
  for (const number of ['RWSU4829157', 'RWSU6130472', 'RWSU2705861', 'RWSU9053214']) assert.ok(validContainerNumber(number), number);
});

test('a file with the day first gives the same analysis, and asks when it cannot tell', () => {
  const turn = (text: string) => text.replace(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2})[^,]*/gm, '$3/$2/$1 $4');
  const csv = turn(cargo);
  assert.equal(guessColumns(csv).dateOrder, 'dmy');
  const { analysis } = buildOwnCase({ ...details, cargo: guessColumns(csv) }, csv, container);
  assert.deepEqual(analysis, buildOwnCase(details, cargo, container).analysis);
  const early = csv.split('\n').filter((l, i) => i === 0 || /^0[1-9]\/12/.test(l)).join('\n');
  assert.equal(guessColumns(early).dateOrder, undefined);
  const asked = problem({ cargo: guessColumns(early) }, early);
  assert.ok(asked?.code === 'CSV' && asked.error.problem === 'AMBIGUOUS_DATE');
  assert.equal(problem({ cargo: { ...guessColumns(early), dateOrder: 'dmy' } }, early), null);
});
