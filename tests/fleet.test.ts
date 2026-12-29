import assert from 'node:assert/strict';
import { test } from 'node:test';
import { alertsOf } from '../src/app/alerts.ts';
import { pathOf, readPlace } from '../src/app/address.ts';
import { buildSample, sampleFleet } from '../src/app/cases.ts';
import { choices, choose, hasAlert, hasText, inCascade, NO_CASCADE } from '../src/app/finder.ts';
import { validContainerNumber } from '../src/app/papers.ts';
import { PRODUCT_IDS } from '../src/app/products.ts';
import { deliveryOf, featured, recent, trips } from '../src/app/trips.ts';

test('every product has ten containers without alerts and three with them', () => {
  for (const product of PRODUCT_IDS) {
    const own = trips.filter((t) => t.product === product);
    assert.equal(own.filter((t) => t.alerts.length === 0).length, 10, product);
    assert.equal(own.filter((t) => t.alerts.length > 0).length, 3, product);
  }
});

test('the alerts in the list are the ones the engine finds in the readings', () => {
  for (const trip of trips) {
    const { analysis } = buildSample(trip);
    assert.deepEqual(alertsOf(analysis), trip.alerts, trip.id);
    if (trip.alerts.length === 0) assert.deepEqual(analysis.findings.map((f) => f.code), ['NO_CARRIER_EXCURSION'], trip.id);
  }
});

test('containers have valid and unique numbers', () => {
  for (const key of ['id', 'container', 'booking', 'billOfLading'] as const) assert.equal(new Set(sampleFleet.map((i) => i[key])).size, trips.length, key);
  for (const { container } of sampleFleet) assert.ok(validContainerNumber(container), container);
});

test('the cascade narrows each level and clears the ones below', () => {
  const fruit = choose(NO_CASCADE, 'group', 'fruit');
  assert.ok(choices(sampleFleet, fruit).products.includes('cherries') && !choices(sampleFleet, fruit).products.includes('pork'));
  const cherries = choose(fruit, 'product', 'cherries');
  assert.equal(sampleFleet.filter((i) => inCascade(i, cherries)).length, 13);
  const shanghai = choose(cherries, 'to', 'Shanghai');
  assert.ok(sampleFleet.filter((i) => inCascade(i, shanghai)).every((i) => i.to === 'Shanghai'));
  assert.deepEqual(choose(shanghai, 'group', 'meat'), { group: 'meat', product: '', to: '' });
});

test('text finds a container by number, booking, product or port, in either language', () => {
  const [first] = sampleFleet;
  for (const text of ['rwsu 482915-7', '261148203', 'saisha2611482', 'cerezas shanghai', 'Cherries', 'austral']) assert.ok(hasText(first!, text), text);
  assert.ok(hasText(sampleFleet.find((i) => i.cargo.product === 'blueberries')!, 'arandanos'));
  assert.ok(!hasText(first!, 'limones'));
});

test('alerts filter, and an unknown state is neither with nor without alerts', () => {
  assert.equal(sampleFleet.filter((i) => hasAlert(i, 'any')).length, PRODUCT_IDS.length * 3);
  const unknown = { ...sampleFleet[0]!, alerts: null };
  assert.ok(hasAlert(unknown, 'all') && !hasAlert(unknown, 'any') && !hasAlert(unknown, 'none') && !hasAlert(unknown, 'delay'));
});

test('addresses name the container, and the first ones still work', () => {
  assert.equal(pathOf('01-failure-at-sea', sampleFleet), '/RWSU4829157');
  assert.equal(readPlace('/rwsu9053214/', '', sampleFleet).page, '04-late-arrival');
  assert.deepEqual(readPlace('/', '?case=04-late-arrival&side=carrier&lang=en', sampleFleet), { page: '04-late-arrival', side: 'carrier', lang: 'en' });
  assert.equal(readPlace('/login', '?token=x', sampleFleet).page, 'login');
  for (const page of ['home', 'own', 'login', 'signup', 'cherries-05']) assert.equal(readPlace(pathOf(page, sampleFleet), '', sampleFleet).page, page);
  assert.equal(readPlace('/', '?case=own', sampleFleet).page, 'own');
  assert.equal(readPlace('/nothing', '', sampleFleet).page, 'missing');
});

test('the featured trips always ended in the last days, and only their dates change', () => {
  const DAY = 86_400_000;
  for (const now of ['2026-12-29T17:00Z', '2027-02-01T03:00Z', '2027-02-22T23:59Z', '2028-02-29T12:00Z'].map((d) => Date.parse(d))) {
    for (const trip of featured) {
      const moved = recent(trip, now, 1);
      const ago = (now - deliveryOf(moved)) / DAY;
      assert.ok(ago >= 1 && ago < 8, `${trip.id} ${ago}`);
      const { deadlines, analysis } = buildSample(moved);
      assert.ok(Date.parse(deadlines.hidden) > now, 'non-visible damage can still be notified');
      assert.deepEqual(analysis.findings.map((f) => f.code), buildSample(trip).analysis.findings.map((f) => f.code));
      const gap = (t: typeof trip) => Date.parse(t.papers.documents.billOfLading!.date) - t.start;
      assert.equal(gap(moved), gap(trip));
    }
    for (const trip of trips) assert.ok(deliveryOf(recent(trip, now, 52)) < now, trip.id);
  }
});
