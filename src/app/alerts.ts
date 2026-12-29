/** What deserves attention in a trip, in four words that can be searched. */
import type { Analysis, FindingCode, NoticeDeadlines } from '../engine/index.ts';

export const ALERTS = ['temperature', 'delay', 'sensors', 'data'] as const;
export type Alert = (typeof ALERTS)[number];

const CODES: Partial<Record<FindingCode, Alert>> = {
  OUT_OF_RANGE_AT_HANDOVER: 'temperature',
  DELIVERED_LATE: 'delay',
  TRANSIT_EXCEEDED: 'delay',
  DEPARTED_LATE: 'delay',
  HANDED_OVER_LATE: 'delay',
  CONTAINER_CONTRADICTS_CARGO: 'sensors',
  CONTAINER_DATA_MISSING: 'data',
  CARGO_DATA_GAP: 'data',
  CARGO_COVERAGE_INCOMPLETE: 'data',
};

export function alertsOf({ cargoExcursions, findings }: Analysis): Alert[] {
  const found = new Set(findings.map((f) => CODES[f.code]));
  if (cargoExcursions.length > 0) found.add('temperature');
  return ALERTS.filter((a) => found.has(a));
}

/** The first legal deadline that these alerts start, or null. */
export function noticeBy(alerts: readonly Alert[], deadlines: NoticeDeadlines): string | null {
  if (alerts.includes('temperature')) return deadlines.visible;
  return alerts.includes('delay') ? deadlines.delay : null;
}
