import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Analysis, Finding } from '../src/engine/index.ts';
import { verdictOf } from '../src/app/verdict.ts';

const finding = (side: Finding['side'], weight: Finding['weight']): Finding => ({ code: 'CARGO_DATA_GAP', side, weight, start: 0, end: 1, data: {} });
const excursion = { kind: 'warm', start: 0, end: 1, minutes: 1, peakC: 5, degreeHours: 1, shares: [] } as const;
const analysis = (findings: Finding[], excursions = 1): Analysis => ({
  cargoExcursions: Array.from({ length: excursions }, () => ({ ...excursion, shares: [] })),
  containerExcursions: [],
  cargoGaps: [],
  mainLegId: null,
  findings,
});

test('the verdict follows the most serious point against the claim', () => {
  assert.equal(verdictOf(analysis([finding('supports', 'high')])), 'holds');
  assert.equal(verdictOf(analysis([finding('supports', 'high'), finding('against', 'medium')])), 'contested');
  assert.equal(verdictOf(analysis([finding('against', 'medium'), finding('against', 'high')])), 'weak');
  assert.equal(verdictOf(analysis([], 0)), 'clean');
});

test('cold fruit that arrives late is a delay claim, not a clean trip', () => {
  assert.equal(verdictOf(analysis([{ ...finding('supports', 'high'), code: 'DELIVERED_LATE' }], 0)), 'late');
});
