/** Builds the synthetic demo cases. No real shipment, company or person is represented. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { limitsOf } from '../src/app/products.ts';
import type { ProductId } from '../src/app/products.ts';

const HOUR = 3_600_000;
const T0 = Date.parse('2026-11-20T08:00:00Z');
const at = (h: number) => new Date(T0 + h * HOUR).toISOString();

/** Plant 24 h, port 36 h, the sea voyage, then the buyer's warehouse. */
const SAIL = 60;
const legsFor = ({ from, to }: Spec, delivery: number) => [
  { id: 'packhouse', name: 'Plant', custodian: 'shipper', start: at(0), end: at(24) },
  { id: 'port', name: `Port of ${from}`, custodian: 'carrier', start: at(24), end: at(SAIL) },
  { id: 'sea', name: 'Sea voyage', custodian: 'carrier', start: at(SAIL), end: at(delivery) },
  { id: 'destination', name: `${to} warehouse`, custodian: 'consignee', start: at(delivery), end: at(delivery + 24) },
];

/** Small repeatable generator, so the files never change between runs. */
function noise(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 48271) % 2147483647;
    return (s / 2147483647 - 0.5) * 0.4;
  };
}
/** Rises over 6 h, holds, and falls over 6 h. */
function bump(h: number, from: number, to: number, height: number): number {
  if (h <= from || h >= to) return 0;
  return height * Math.min(1, (h - from) / 6, (to - h) / 6);
}

interface Spec {
  id: string;
  title: string;
  /** Its published range sets the limits of the case. */
  product: ProductId;
  from: string;
  to: string;
  /** Planned days at sea. Invented. */
  days: number;
  /** Usual reading, when it is not the middle of the range. */
  usualC?: number;
  /** Degrees above the usual reading at each hour. */
  cargo: (h: number) => number;
  container: (h: number) => number;
  missing?: [number, number];
  delayDays?: number;
  expected: { mainLegId: string | null; findings: string[] };
}

const steady = () => 0;
const specs: Spec[] = [
  {
    id: '01-failure-at-sea',
    title: 'Cherries: cooling failure at sea',
    product: 'cherries', from: 'San Antonio', to: 'Shanghai', days: 23,
    cargo: (h) => bump(h, 260, 300, 5),
    container: (h) => bump(h, 257, 297, 6),
    expected: { mainLegId: 'sea', findings: ['CONTAINER_CONFIRMS_CARGO'] },
  },
  {
    id: '02-warm-before-handover',
    title: 'Frozen salmon: loaded too warm',
    product: 'frozenSalmon', from: 'San Vicente', to: 'Yokohama', days: 32, usualC: -20.5,
    cargo: (h) => bump(h, -6, 20, 6),
    container: steady,
    expected: { mainLegId: 'packhouse', findings: ['NO_CARRIER_EXCURSION', 'EXCURSION_BEFORE_HANDOVER'] },
  },
  {
    id: '03-sensors-disagree',
    title: 'Lemons: sensors disagree at the port',
    product: 'lemons', from: 'San Antonio', to: 'Rotterdam', days: 28,
    cargo: (h) => bump(h, 30, 54, 6),
    container: steady,
    missing: [210, 222],
    expected: { mainLegId: 'port', findings: ['CONTAINER_CONTRADICTS_CARGO', 'CARGO_DATA_GAP'] },
  },
  {
    id: '04-late-arrival',
    title: 'Chilled pork: cold, but twelve days late',
    product: 'pork', from: 'San Antonio', to: 'Busan', days: 30,
    cargo: steady,
    container: steady,
    delayDays: 12,
    expected: { mainLegId: null, findings: ['DELIVERED_LATE', 'NO_CARRIER_EXCURSION'] },
  },
];

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'cases');
for (const [n, spec] of specs.entries()) {
  const planned = SAIL + spec.days * 24;
  const delivery = planned + (spec.delayDays ?? 0) * 24;
  const dir = join(root, spec.id);
  mkdirSync(dir, { recursive: true });
  const limits = limitsOf(spec.product);
  const usual = spec.usualC ?? limits.setpointC;
  const cargoNoise = noise(1000 + n);
  const containerNoise = noise(2000 + n);
  const cargo = ['timestamp,temperature_c'];
  const container = ['timestamp,return_air_c'];
  for (let h = 0; h <= delivery + 24; h += 0.5) {
    const c = usual + spec.cargo(h) + cargoNoise();
    if (!(spec.missing && h > spec.missing[0] && h < spec.missing[1])) cargo.push(`${at(h)},${c.toFixed(1)}`);
    // The container unit only records from handover to delivery.
    if (h >= 24 && h <= delivery) {
      const defrost = h % 12 === 0 ? 3 : 0;
      container.push(`${at(h)},${(usual + spec.container(h) + containerNoise() + defrost).toFixed(1)}`);
    }
  }
  writeFileSync(join(dir, 'cargo.csv'), cargo.join('\n') + '\n');
  writeFileSync(join(dir, 'container.csv'), container.join('\n') + '\n');
  const { id, title, product, from, to, expected } = spec;
  const thresholds = { ...limits, minExcursionMin: 120, maxGapMin: 90 };
  const shipment = { product, from, to, plannedDelivery: at(planned), legs: legsFor(spec, delivery) };
  writeFileSync(join(dir, 'case.json'), JSON.stringify({ id, title, synthetic: true, ...shipment, thresholds, expected }, null, 2) + '\n');
}
