/** Turns a person's own files and dates into a case for the engine. Runs entirely in the browser. */
import { analyze, chileNoticeDeadlines, csvHeaders, CsvError, dateOrderOf, parseCsv, parseTimestamp } from '../engine/index.ts';
import type { CustodyLeg, DateOrder, Reading } from '../engine/index.ts';
import type { DemoCase } from './cases.ts';
import { certainHolidays } from './holidays.ts';
import { paperProblems } from './papers.ts';
import type { Papers } from './papers.ts';
import { FROZEN_FROM_C } from './products.ts';

const DAY = 86_400_000;
export const MAX_FILE_BYTES = 2 * 1024 * 1024;

export interface Columns {
  timeColumn: string;
  tempColumn: string;
  unit: 'C' | 'F';
  /** Only for dates that end with the year. Missing until the file proves it or the person chooses. */
  dateOrder?: DateOrder;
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
  // "Temp (°F)" and "Fahrenheit" say it anywhere; a lone "f", as in "temp_f", only at the end.
  const fahrenheit = /°\s*f|fahrenheit/i.test(tempColumn) || /[\s_([]f[\s)\]]*$/i.test(tempColumn);
  return withDateOrder(text, { timeColumn, tempColumn, unit: fahrenheit ? 'F' : 'C' });
}

/** Keeps the order of the dates only when the file proves it. */
export function withDateOrder(text: string, { timeColumn, tempColumn, unit }: Columns): Columns {
  const order = dateOrderOf(text, timeColumn);
  return { timeColumn, tempColumn, unit, ...(order !== null && order !== 'unknown' && { dateOrder: order }) };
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

/** The log may also carry the supply air. It is only drawn, so a problem in that column never stops the analysis. */
export function readSupply(text: string, columns: Columns, offset: string, start: number, end: number): Reading[] {
  const tempColumn = csvHeaders(text).find((h) => h !== columns.tempColumn && h !== columns.timeColumn && /supply|impulsi|suministro/i.test(h) && !/set\s*_?point|consigna|humid|humedad/i.test(h));
  if (!tempColumn) return [];
  try {
    return parseCsv(text, { ...columns, tempColumn, defaultOffset: offset }).filter((r) => r.t >= start && r.t <= end);
  } catch {
    return [];
  }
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
    supply: containerCsv === null || !details.container ? [] : readSupply(containerCsv, details.container, details.offset, loaded, end),
    milestones: [],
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
