/** Builds the synthetic demo cases. No real shipment, company or person is represented. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOUR = 3_600_000;
const T0 = Date.parse('2026-11-20T08:00:00Z');
const at = (h: number) => new Date(T0 + h * HOUR).toISOString();

/** Packhouse 24 h, port 36 h, 23 days at sea as cherry services advertise, then the buyer's warehouse. */
const SAIL = 60;
const PLANNED = SAIL + 23 * 24;
const legsFor = (delivery: number) => [
  { id: 'packhouse', name: 'Packhouse', custodian: 'shipper', start: at(0), end: at(24) },
  { id: 'port', name: 'Port of San Antonio', custodian: 'carrier', start: at(24), end: at(SAIL) },
  { id: 'sea', name: 'Sea voyage', custodian: 'carrier', start: at(SAIL), end: at(delivery) },
  { id: 'destination', name: 'Shanghai warehouse', custodian: 'consignee', start: at(delivery), end: at(delivery + 24) },
];
// UC Davis gives -0.5 ± 0.5 °C as the optimum for cherries. The wider tolerance is a demo value.
const thresholds = { setpointC: -0.5, toleranceC: 1, minExcursionMin: 120, maxGapMin: 90 };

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
    title: 'Cooling failure at sea',
    cargo: (h) => bump(h, 260, 300, 5),
    container: (h) => bump(h, 257, 297, 6),
    expected: { mainLegId: 'sea', findings: ['CONTAINER_CONFIRMS_CARGO'] },
  },
  {
    id: '02-warm-before-handover',
    title: 'Cherries loaded before they were cold',
    cargo: (h) => bump(h, -6, 20, 6),
    container: steady,
    expected: { mainLegId: 'packhouse', findings: ['NO_CARRIER_EXCURSION', 'EXCURSION_BEFORE_HANDOVER'] },
  },
  {
    id: '03-sensors-disagree',
    title: 'Sensors disagree at the port',
    cargo: (h) => bump(h, 30, 54, 4),
    container: steady,
    missing: [210, 222],
    expected: { mainLegId: 'port', findings: ['CONTAINER_CONTRADICTS_CARGO', 'CARGO_DATA_GAP'] },
  },
  {
    id: '04-late-arrival',
    title: 'Cold, but twelve days late',
    cargo: steady,
    container: steady,
    delayDays: 12,
    expected: { mainLegId: null, findings: ['DELIVERED_LATE', 'NO_CARRIER_EXCURSION'] },
  },
];

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'cases');
for (const [n, spec] of specs.entries()) {
  const delivery = PLANNED + (spec.delayDays ?? 0) * 24;
  const dir = join(root, spec.id);
  mkdirSync(dir, { recursive: true });
  const cargoNoise = noise(1000 + n);
  const containerNoise = noise(2000 + n);
  const cargo = ['timestamp,temperature_c'];
  const container = ['timestamp,return_air_c'];
  for (let h = 0; h <= delivery + 24; h += 0.5) {
    const c = -0.2 + spec.cargo(h) + cargoNoise();
    if (!(spec.missing && h > spec.missing[0] && h < spec.missing[1])) cargo.push(`${at(h)},${c.toFixed(1)}`);
    // The container unit only records from handover to delivery.
    if (h >= 24 && h <= delivery) {
      const defrost = h % 12 === 0 ? 3 : 0;
      container.push(`${at(h)},${(-0.5 + spec.container(h) + containerNoise() + defrost).toFixed(1)}`);
    }
  }
  writeFileSync(join(dir, 'cargo.csv'), cargo.join('\n') + '\n');
  writeFileSync(join(dir, 'container.csv'), container.join('\n') + '\n');
  const { id, title, expected } = spec;
  const shipment = { cargo: 'cherries', from: 'San Antonio', to: 'Shanghai', plannedDelivery: at(PLANNED), legs: legsFor(delivery) };
  writeFileSync(join(dir, 'case.json'), JSON.stringify({ id, title, synthetic: true, ...shipment, thresholds, expected }, null, 2) + '\n');
}
