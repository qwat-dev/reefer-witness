/** Builds the synthetic demo cases. No real shipment, company or person is represented. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOUR = 3_600_000;
const T0 = Date.parse('2026-11-02T08:00:00Z');
const at = (h: number) => new Date(T0 + h * HOUR).toISOString();

const legs = [
  { id: 'packhouse', name: 'Packhouse', custodian: 'shipper', start: at(0), end: at(24) },
  { id: 'port', name: 'Port of loading', custodian: 'carrier', start: at(24), end: at(60) },
  { id: 'sea', name: 'Sea voyage', custodian: 'carrier', start: at(60), end: at(420) },
  { id: 'destination', name: 'Destination warehouse', custodian: 'consignee', start: at(420), end: at(444) },
];
// Demo values, not a recommendation for any product.
const thresholds = { setpointC: 0, toleranceC: 1.5, minExcursionMin: 120, maxGapMin: 90 };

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
  cargo: (h: number) => number;
  container: (h: number) => number;
  missing?: [number, number];
  expected: { mainLegId: string; findings: string[] };
}

const specs: Spec[] = [
  {
    id: '01-failure-at-sea',
    title: 'Cooling failure at sea',
    cargo: (h) => 0.3 + bump(h, 200, 240, 5),
    container: (h) => bump(h, 197, 237, 6),
    expected: { mainLegId: 'sea', findings: ['CONTAINER_CONFIRMS_CARGO'] },
  },
  {
    id: '02-warm-before-handover',
    title: 'Fruit loaded before it was cold',
    cargo: (h) => 0.3 + bump(h, -6, 20, 6),
    container: () => 0,
    expected: { mainLegId: 'packhouse', findings: ['NO_CARRIER_EXCURSION', 'EXCURSION_BEFORE_HANDOVER'] },
  },
  {
    id: '03-sensors-disagree',
    title: 'Sensors disagree at the port',
    cargo: (h) => 0.3 + bump(h, 30, 54, 4),
    container: () => 0,
    missing: [150, 162],
    expected: { mainLegId: 'port', findings: ['CONTAINER_CONTRADICTS_CARGO', 'CARGO_DATA_GAP'] },
  },
];

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'cases');
for (const [n, spec] of specs.entries()) {
  const dir = join(root, spec.id);
  mkdirSync(dir, { recursive: true });
  const cargoNoise = noise(1000 + n);
  const containerNoise = noise(2000 + n);
  const cargo = ['timestamp,temperature_c'];
  const container = ['timestamp,return_air_c'];
  for (let h = 0; h <= 444; h += 0.5) {
    const c = spec.cargo(h) + cargoNoise();
    if (!(spec.missing && h > spec.missing[0] && h < spec.missing[1])) cargo.push(`${at(h)},${c.toFixed(1)}`);
    // The container unit only records from handover to delivery.
    if (h >= 24 && h <= 420) {
      const defrost = h % 12 === 0 ? 3 : 0;
      container.push(`${at(h)},${(spec.container(h) + containerNoise() + defrost).toFixed(1)}`);
    }
  }
  writeFileSync(join(dir, 'cargo.csv'), cargo.join('\n') + '\n');
  writeFileSync(join(dir, 'container.csv'), container.join('\n') + '\n');
  const { id, title, expected } = spec;
  writeFileSync(join(dir, 'case.json'), JSON.stringify({ id, title, synthetic: true, legs, thresholds, expected }, null, 2) + '\n');
}
