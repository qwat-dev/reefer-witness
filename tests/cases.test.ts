import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { analyze, parseCsv } from '../src/engine/index.ts';

const root = new URL('../cases/', import.meta.url);

for (const id of readdirSync(root).sort()) {
  test(`case ${id}: finds the right leg and the expected findings, and nothing else`, () => {
    const read = (file: string) => readFileSync(new URL(`${id}/${file}`, root), 'utf8');
    const meta = JSON.parse(read('case.json'));
    const result = analyze({
      cargo: parseCsv(read('cargo.csv'), { timeColumn: 'timestamp', tempColumn: 'temperature_c', unit: 'C' }),
      container: parseCsv(read('container.csv'), { timeColumn: 'timestamp', tempColumn: 'return_air_c', unit: 'C' }),
      legs: meta.legs.map((l: { start: string; end: string }) => ({ ...l, start: Date.parse(l.start), end: Date.parse(l.end) })),
      thresholds: meta.thresholds,
      plannedDelivery: Date.parse(meta.plannedDelivery),
    });
    assert.equal(result.mainLegId, meta.expected.mainLegId);
    assert.deepEqual(result.findings.map((f) => f.code).sort(), [...meta.expected.findings].sort());
    assert.equal(result.cargoExcursions.length, meta.expected.mainLegId ? 1 : 0);
  });
}

test('there are four demo cases', () => assert.equal(readdirSync(root).length, 4));
