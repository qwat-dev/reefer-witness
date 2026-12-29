import type { Reading } from './types.ts';

export interface CsvOptions {
  timeColumn: string;
  tempColumn: string;
  unit: 'C' | 'F';
  /** Applied only to timestamps that carry no offset, e.g. "-03:00". */
  defaultOffset?: string;
  /** What comes first in dates such as 03/04/2026. The person decides when the file does not prove it. */
  dateOrder?: DateOrder;
}

export type DateOrder = 'dmy' | 'mdy';

/** Lets the interface explain the problem in any language. */
export type CsvProblem = 'EMPTY' | 'COLUMN_MISSING' | 'NOT_A_TEMPERATURE' | 'NOT_A_TIME' | 'AMBIGUOUS_DATE' | 'REPEATED_TIME';

export class CsvError extends Error {
  readonly problem: CsvProblem;
  readonly line: number | null;
  /** The text of the file that caused the problem. */
  readonly value: string;
  constructor(problem: CsvProblem, message: string, line: number | null = null, value = '') {
    super(line === null ? message : `Line ${line}: ${message}`);
    this.name = 'CsvError';
    this.problem = problem;
    this.line = line;
    this.value = value;
  }
}

function splitRow(row: string, delimiter: string): string[] {
  const cells: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < row.length; i++) {
    const ch = row[i]!;
    if (quoted) {
      if (ch === '"' && row[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) {
      cells.push(cell.trim());
      cell = '';
    } else cell += ch;
  }
  cells.push(cell.trim());
  return cells;
}

function detectDelimiter(header: string): string {
  const candidates = [',', ';', '\t'];
  return candidates.reduce((best, d) => (splitRow(header, d).length > splitRow(header, best).length ? d : best));
}

const CLOCK = /[T ,]\s*(\d{1,2}):(\d{2})(?::(\d{2})(?:[.,]\d+)?)?\s*(?:([ap])\.?\s?m\.?)?\s*(Z|[+-]\d{2}:?\d{2})?$/i;
const YEAR_FIRST = /^(\d{4})([-/.])(\d{1,2})\2(\d{1,2})$/;
const YEAR_LAST = /^(\d{1,2})([-/.])(\d{1,2})\2(\d{4}|\d{2})$/;

class AmbiguousDate extends Error {}

/** Year, month and day, or null when the text has another form. */
function readDay(text: string, order?: DateOrder): [string, string, string] | null {
  const iso = YEAR_FIRST.exec(text);
  if (iso) return [iso[1]!, iso[3]!, iso[4]!];
  const m = YEAR_LAST.exec(text);
  if (!m) return null;
  if (!order) throw new AmbiguousDate(`"${text}" may start with the day or with the month`);
  const [first, second, year] = [m[1]!, m[3]!, m[4]!.length === 2 ? `20${m[4]}` : m[4]!];
  return order === 'dmy' ? [year, second, first] : [year, first, second];
}

/** Never guesses between 03/04 and 04/03: it could move a deviation to another custodian. */
export function parseTimestamp(raw: string, defaultOffset?: string, order?: DateOrder): number {
  const text = raw.trim();
  const clock = CLOCK.exec(text);
  const day = clock && readDay(text.slice(0, clock.index), order);
  if (!clock || !day) throw new Error(`"${raw}" is not a date and time (YYYY-MM-DD HH:MM)`);
  const two = (part: string) => part.padStart(2, '0');
  const [y, mo, d] = [day[0], two(day[1]), two(day[2])];
  const [, hour, mi, s = '00', half, ownOffset] = clock;
  if (half && (+hour! < 1 || +hour! > 12)) throw new Error(`"${raw}" is not a valid date and time`);
  const h = two(half ? String((+hour! % 12) + (half.toLowerCase() === 'p' ? 12 : 0)) : hour!);
  let offset = ownOffset ?? defaultOffset;
  if (!offset) throw new Error(`"${raw}" has no time zone; choose the offset of the file`);
  if (/^[+-]\d{4}$/.test(offset)) offset = `${offset.slice(0, 3)}:${offset.slice(3)}`;
  const calendar = new Date(Date.UTC(+y!, +mo - 1, +d));
  if (calendar.getUTCMonth() !== +mo - 1 || calendar.getUTCDate() !== +d) throw new Error(`"${raw}" is not a real date`);
  const t = Date.parse(`${y}-${mo}-${d}T${h}:${mi}:${s}${offset.toUpperCase()}`);
  if (Number.isNaN(t)) throw new Error(`"${raw}" is not a valid date and time`);
  return t;
}

export function csvHeaders(text: string): string[] {
  const first = text.replace(/^\uFEFF/, '').split(/\r?\n/).find((l) => l.trim() !== '');
  return first ? splitRow(first, detectDelimiter(first)) : [];
}

/**
 * What comes first in the dates of a column: proven by a number above 12, or "unknown" when nothing proves it.
 * Null when the dates start with the year and there is nothing to decide.
 */
export function dateOrderOf(text: string, timeColumn: string): DateOrder | 'unknown' | null {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim() !== '');
  if (lines.length === 0) return null;
  const delimiter = detectDelimiter(lines[0]!);
  const at = splitRow(lines[0]!, delimiter).indexOf(timeColumn);
  let found = false;
  let day = false;
  let month = false;
  for (const line of lines.slice(1)) {
    const cell = splitRow(line, delimiter)[at] ?? '';
    const m = YEAR_LAST.exec(cell.split(/[T ,]/)[0]!);
    if (!m) continue;
    found = true;
    day ||= +m[1]! > 12;
    month ||= +m[3]! > 12;
  }
  if (!found) return null;
  return day === month ? 'unknown' : day ? 'dmy' : 'mdy';
}

export function parseCsv(text: string, options: CsvOptions): Reading[] {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  const headerIndex = lines.findIndex((l) => l.trim() !== '');
  if (headerIndex === -1) throw new CsvError('EMPTY', 'The file is empty');
  const header = lines[headerIndex]!;
  const delimiter = detectDelimiter(header);
  const names = splitRow(header, delimiter);
  const timeAt = names.indexOf(options.timeColumn);
  const tempAt = names.indexOf(options.tempColumn);
  if (timeAt === -1) throw new CsvError('COLUMN_MISSING', `Column "${options.timeColumn}" not found`, null, options.timeColumn);
  if (tempAt === -1) throw new CsvError('COLUMN_MISSING', `Column "${options.tempColumn}" not found`, null, options.tempColumn);

  const byTime = new Map<number, number>();
  for (let i = headerIndex + 1; i < lines.length; i++) {
    if (lines[i]!.trim() === '') continue;
    const cells = splitRow(lines[i]!, delimiter);
    const rawTemp = cells[tempAt] ?? '';
    // A blank temperature is a missed reading: it must surface as a gap, not as zero.
    if (rawTemp === '') continue;
    const value = Number(delimiter === ',' ? rawTemp : rawTemp.replace(',', '.'));
    if (!Number.isFinite(value)) throw new CsvError('NOT_A_TEMPERATURE', `"${rawTemp}" is not a temperature`, i + 1, rawTemp);
    let t: number;
    try {
      t = parseTimestamp(cells[timeAt] ?? '', options.defaultOffset, options.dateOrder);
    } catch (error) {
      throw new CsvError(error instanceof AmbiguousDate ? 'AMBIGUOUS_DATE' : 'NOT_A_TIME', (error as Error).message, i + 1, cells[timeAt] ?? '');
    }
    const c = options.unit === 'F' ? ((value - 32) * 5) / 9 : value;
    const previous = byTime.get(t);
    if (previous !== undefined && Math.abs(previous - c) > 1e-9) {
      throw new CsvError('REPEATED_TIME', 'Two different temperatures share the same time', i + 1, cells[timeAt] ?? '');
    }
    byTime.set(t, c);
  }
  if (byTime.size === 0) throw new CsvError('EMPTY', 'The file has no readings');
  return [...byTime].map(([t, c]) => ({ t, c })).sort((a, b) => a.t - b.t);
}
