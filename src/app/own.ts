/** Turns a person's own files and dates into a case for the engine. Runs entirely in the browser. */
import { analyze, chileNoticeDeadlines, csvHeaders, CsvError, parseCsv, parseTimestamp } from '../engine/index.ts';
import type { CustodyLeg, Reading } from '../engine/index.ts';
import type { DemoCase } from './cases.ts';
import { paperProblems } from './papers.ts';
import type { Papers } from './papers.ts';
import { FROZEN_FROM_C } from './products.ts';

const DAY = 86_400_000;
export const MAX_FILE_BYTES = 2 * 1024 * 1024;

export interface Columns {
  timeColumn: string;
  tempColumn: string;
  unit: 'C' | 'F';
}

/** Dates are local "YYYY-MM-DDTHH:MM" values, read with `offset`. This is what a saved case stores. */
export interface OwnDetails {
  /** Id of a listed product, "other", or empty. */
  product: string;
  productName: string;
  from: string;
  to: string;
  offset: string;
  loaded: string;
  handover: string;
  sailed: string;
  delivered: string;
  /** Empty when no delivery date was agreed. */
  planned: string;
  /** Departure in the booking, or empty. */
  plannedSailing: string;
  /** Longest transit in the contract, or null. */
  maxTransitDays: number | null;
  papers: Papers;
  setpointC: number;
  toleranceC: number;
  cargo: Columns;
  container: Columns | null;
  /** The Excel workbooks that the CSV files came from. Fingerprints computed in the browser. */
  originals?: Partial<Record<FileField, Original>>;
}

export interface Original {
  name: string;
  sha256: string;
}

export type DateField = 'loaded' | 'handover' | 'sailed' | 'delivered' | 'planned' | 'plannedSailing';
export type FileField = 'cargo' | 'container';
export type OwnProblem =
  | { code: 'DATE_MISSING' | 'DATE_ORDER'; field: DateField }
  | { code: 'LIMITS' | 'TRANSIT' }
  | { code: 'OUTSIDE_TRIP'; field: FileField }
  | { code: 'CSV'; field: FileField; error: CsvError };

export class OwnCaseError extends Error {
  readonly problem: OwnProblem;
  constructor(problem: OwnProblem) {
    super(problem.code);
    this.name = 'OwnCaseError';
    this.problem = problem;
  }
}

/** A first guess that the person can correct. */
export function guessColumns(text: string): Columns {
  const headers = csvHeaders(text);
  const timeColumn = headers.find((h) => /time|date|fecha|hora/i.test(h)) ?? headers[0] ?? '';
  const others = headers.filter((h) => h !== timeColumn);
  const tempColumn = others.find((h) => /return|retorno/i.test(h)) ?? others.find((h) => /temp|°|celsius|fahrenheit/i.test(h)) ?? others[0] ?? '';
  return { timeColumn, tempColumn, unit: /°\s*f|fahrenheit|[\s_([]f[\s)\]]*$/i.test(tempColumn) ? 'F' : 'C' };
}

/** Keeps every byte, so the fingerprint of the text is the fingerprint of the file. Null when it is not UTF-8 text. */
export function decodeFile(bytes: ArrayBuffer): string | null {
  try {
    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
    return text.includes('\0') ? null : text;
  } catch {
    return null;
  }
}

/** Easter Sunday, by the anonymous Gregorian algorithm. */
function easter(year: number): number {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return Date.UTC(year, Math.floor(n / 31) - 1, (n % 31) + 1);
}

/** Chilean holidays with a certain date. Leaving out the ones that move makes a deadline early, never late. */
export function certainHolidays(year: number): string[] {
  const fixed = ['01-01', '05-01', '05-21', '07-16', '08-15', '09-18', '09-19', '11-01', '12-08', '12-25'].map((d) => `${year}-${d}`);
  const sunday = easter(year);
  return [...fixed, ...[2, 1].map((before) => new Date(sunday - before * DAY).toISOString().slice(0, 10))];
}

function readFile(field: FileField, text: string, columns: Columns, offset: string, [start, end]: readonly [number, number]): Reading[] {
  let readings: Reading[];
  try {
    readings = parseCsv(text, { ...columns, defaultOffset: offset });
  } catch (error) {
    if (error instanceof CsvError) throw new OwnCaseError({ code: 'CSV', field, error });
    throw error;
  }
  const during = readings.filter((r) => r.t >= start && r.t <= end);
  if (during.length === 0) throw new OwnCaseError({ code: 'OUTSIDE_TRIP', field });
  return during;
}

export function buildOwnCase(details: OwnDetails, cargoCsv: string, containerCsv: string | null): DemoCase {
  const at = (field: DateField): number => {
    try {
      return parseTimestamp(details[field], details.offset);
    } catch {
      throw new OwnCaseError({ code: 'DATE_MISSING', field });
    }
  };
  const loaded = at('loaded');
  const handover = at('handover');
  const sailed = at('sailed');
  const delivered = at('delivered');
  const plannedDelivery = details.planned === '' ? undefined : at('planned');
  if (handover <= loaded) throw new OwnCaseError({ code: 'DATE_ORDER', field: 'handover' });
  if (sailed <= handover) throw new OwnCaseError({ code: 'DATE_ORDER', field: 'sailed' });
  if (delivered <= sailed) throw new OwnCaseError({ code: 'DATE_ORDER', field: 'delivered' });
  const { setpointC, toleranceC } = details;
  if (!Number.isFinite(setpointC) || !Number.isFinite(toleranceC) || toleranceC < 0) throw new OwnCaseError({ code: 'LIMITS' });

  const plannedDeparture = details.plannedSailing === '' ? undefined : at('plannedSailing');
  const days = details.maxTransitDays;
  if (days !== null && !(Number.isFinite(days) && days > 0)) throw new OwnCaseError({ code: 'TRANSIT' });

  const end = delivered + DAY;
  const legs: CustodyLeg[] = [
    { id: 'packhouse', name: 'Packhouse', custodian: 'shipper', start: loaded, end: handover },
    { id: 'port', name: 'Port of origin', custodian: 'carrier', start: handover, end: sailed },
    { id: 'sea', name: 'Sea voyage', custodian: 'carrier', start: sailed, end: delivered },
    { id: 'destination', name: 'Destination', custodian: 'consignee', start: delivered, end },
  ];
  const input = {
    cargo: readFile('cargo', cargoCsv, details.cargo, details.offset, [loaded, end]),
    container: containerCsv === null || !details.container ? [] : readFile('container', containerCsv, details.container, details.offset, [loaded, end]),
    legs,
    thresholds: { setpointC, toleranceC, minExcursionMin: 120, maxGapMin: 90, frozen: setpointC <= FROZEN_FROM_C },
    voyage: {
      departure: sailed,
      ...(plannedDeparture === undefined ? {} : { plannedDeparture }),
      ...(days === null ? {} : { maxTransitMin: days * 1440 }),
    },
    ...(plannedDelivery === undefined ? {} : { plannedDelivery }),
  };
  // The calendar day where the dates were written, not the UTC one: a day's difference moves the deadline.
  const day = details.delivered.slice(0, 10);
  const year = Number(day.slice(0, 4));
  return {
    id: 'own',
    input,
    analysis: analyze(input),
    delivery: delivered,
    deliveryDay: day,
    cargo: { product: details.product, productName: details.productName },
    route: { from: details.from, to: details.to },
    papers: details.papers,
    paperProblems: paperProblems(details.papers, details),
    deadlines: chileNoticeDeadlines(day, [...certainHolidays(year), ...certainHolidays(year + 1)]),
  };
}
