import { analyze, chileNoticeDeadlines, parseCsv } from '../engine/index.ts';
import type { Analysis, CaseInput, NoticeDeadlines } from '../engine/index.ts';
import { noticeBy } from './alerts.ts';
import type { FleetItem } from './finder.ts';
import { certainHolidays } from './holidays.ts';
import type { PaperProblem, Papers } from './papers.ts';
import type { Cargo } from './products.ts';
import { deliveryOf, featured, record, trips } from './trips.ts';
import type { Trip } from './trips.ts';

export interface DemoCase {
  id: string;
  input: CaseInput;
  analysis: Analysis;
  delivery: number;
  /** The calendar day of the delivery, where it was written. Deadlines count from it. */
  deliveryDay: string;
  deadlines: NoticeDeadlines;
  cargo: Cargo;
  route: { from: string; to: string };
  papers: Papers;
  /** What does not add up between the papers and the dates. */
  paperProblems: PaperProblem[];
}

const dayOf = (t: number) => new Date(t).toISOString().slice(0, 10);
function deadlinesOf(trip: Trip): NoticeDeadlines {
  const day = dayOf(deliveryOf(trip));
  const year = Number(day.slice(0, 4));
  return chileNoticeDeadlines(day, [...certainHolidays(year), ...certainHolidays(year + 1)]);
}

export function buildSample(trip: Trip): DemoCase {
  const { cargoCsv, containerCsv, plannedDelivery, legs, thresholds } = record(trip);
  const input: CaseInput = {
    cargo: parseCsv(cargoCsv, { timeColumn: 'timestamp', tempColumn: 'temperature_c', unit: 'C' }),
    container: parseCsv(containerCsv, { timeColumn: 'timestamp', tempColumn: 'return_air_c', unit: 'C' }),
    legs: legs.map((l) => ({ ...l, start: Date.parse(l.start), end: Date.parse(l.end) })),
    thresholds,
    plannedDelivery: Date.parse(plannedDelivery),
  };
  const delivery = deliveryOf(trip);
  return {
    id: trip.id,
    input,
    analysis: analyze(input),
    delivery,
    deliveryDay: dayOf(delivery),
    cargo: { product: trip.product, productName: '' },
    route: { from: trip.from, to: trip.to },
    papers: trip.papers,
    paperProblems: [],
    deadlines: deadlinesOf(trip),
  };
}

const built = new Map<string, DemoCase>();
/** The readings are generated the first time someone opens the container. */
export function sampleCase(id: string): DemoCase | null {
  const trip = trips.find((t) => t.id === id);
  if (!trip) return null;
  let sample = built.get(id);
  if (!sample) built.set(id, (sample = buildSample(trip)));
  return sample;
}

/** Every sample container, without its readings. */
export const sampleFleet: FleetItem[] = trips.map((t) => {
  const { container, booking, billOfLading, vessel } = t.papers.references;
  return {
    id: t.id, container, booking, billOfLading, vessel,
    cargo: { product: t.product, productName: '' }, from: t.from, to: t.to,
    alerts: t.alerts, noticeBy: noticeBy(t.alerts, deadlinesOf(t)),
  };
});

/** Lets anyone try the form without files of their own. */
export function sampleFiles() {
  const trip = featured[0]!;
  const { cargoCsv, containerCsv, legs, thresholds } = record(trip);
  return { cargo: cargoCsv, container: containerCsv, legs, thresholds, product: trip.product, from: trip.from, to: trip.to, papers: trip.papers };
}
