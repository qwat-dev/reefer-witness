/** Writes the four featured trips as files, so anyone can upload them in the app or read them. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { featured, record } from '../src/app/trips.ts';

const TOLD: Record<string, { title: string; expected: { mainLegId: string | null; findings: string[] } }> = {
  '01-failure-at-sea': { title: 'Cherries: cooling failure at sea', expected: { mainLegId: 'sea', findings: ['CONTAINER_CONFIRMS_CARGO'] } },
  '02-warm-before-handover': { title: 'Frozen salmon: loaded too warm', expected: { mainLegId: 'packhouse', findings: ['NO_CARRIER_EXCURSION', 'EXCURSION_BEFORE_HANDOVER'] } },
  '03-sensors-disagree': { title: 'Lemons: sensors disagree at the port', expected: { mainLegId: 'port', findings: ['CONTAINER_CONTRADICTS_CARGO', 'CARGO_DATA_GAP'] } },
  '04-late-arrival': { title: 'Chilled pork: cold, but twelve days late', expected: { mainLegId: null, findings: ['DELIVERED_LATE', 'NO_CARRIER_EXCURSION'] } },
};

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'cases');
for (const trip of featured) {
  const { id, product, from, to } = trip;
  const { title, expected } = TOLD[id]!;
  const { cargoCsv, containerCsv, plannedDelivery, legs, thresholds } = record(trip);
  const dir = join(root, id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'cargo.csv'), cargoCsv);
  writeFileSync(join(dir, 'container.csv'), containerCsv);
  writeFileSync(join(dir, 'case.json'), JSON.stringify({ id, title, synthetic: true, product, from, to, plannedDelivery, legs, thresholds, expected }, null, 2) + '\n');
}
