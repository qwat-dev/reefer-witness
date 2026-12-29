import type { Reading } from './types.ts';

export interface CsvOptions {
  timeColumn: string;
  tempColumn: string;
  unit: 'C' | 'F';
  /** Applied only to timestamps that carry no offset, e.g. "-03:00". */
  defaultOffset?: string;
}

export class CsvError extends Error {
  readonly line: number | null;
  constructor(message: string, line: number | null = null) {
    super(line === null ? message : `Line ${line}: ${message}`);
    this.name = 'CsvError';
    this.line = line;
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

const ISO = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?\s*(Z|[+-]\d{2}:?\d{2})?$/i;

/** Only ISO dates are accepted: guessing between 03/04 and 04/03 could move a deviation to another custodian. */
export function parseTimestamp(raw: string, defaultOffset?: string): number {
  const m = ISO.exec(raw.trim());
  if (!m) throw new Error(`"${raw}" is not an ISO date and time (YYYY-MM-DD HH:MM)`);
  const [, y, mo, d, h, mi, s = '00', ownOffset] = m;
  let offset = ownOffset ?? defaultOffset;
  if (!offset) throw new Error(`"${raw}" has no time zone; choose the offset of the file`);
  if (/^[+-]\d{4}$/.test(offset)) offset = `${offset.slice(0, 3)}:${offset.slice(3)}`;
  const calendar = new Date(Date.UTC(+y!, +mo! - 1, +d!));
  if (calendar.getUTCMonth() !== +mo! - 1 || calendar.getUTCDate() !== +d!) throw new Error(`"${raw}" is not a real date`);
  const t = Date.parse(`${y}-${mo}-${d}T${h}:${mi}:${s}${offset.toUpperCase()}`);
  if (Number.isNaN(t)) throw new Error(`"${raw}" is not a valid date and time`);
  return t;
}

export function csvHeaders(text: string): string[] {
  const first = text.replace(/^\uFEFF/, '').split(/\r?\n/).find((l) => l.trim() !== '');
  return first ? splitRow(first, detectDelimiter(first)) : [];
}

export function parseCsv(text: string, options: CsvOptions): Reading[] {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  const headerIndex = lines.findIndex((l) => l.trim() !== '');
  if (headerIndex === -1) throw new CsvError('The file is empty');
  const header = lines[headerIndex]!;
  const delimiter = detectDelimiter(header);
  const names = splitRow(header, delimiter);
  const timeAt = names.indexOf(options.timeColumn);
  const tempAt = names.indexOf(options.tempColumn);
  if (timeAt === -1) throw new CsvError(`Column "${options.timeColumn}" not found`);
  if (tempAt === -1) throw new CsvError(`Column "${options.tempColumn}" not found`);

  const byTime = new Map<number, number>();
  for (let i = headerIndex + 1; i < lines.length; i++) {
    if (lines[i]!.trim() === '') continue;
    const cells = splitRow(lines[i]!, delimiter);
    const rawTemp = cells[tempAt] ?? '';
    // A blank temperature is a missed reading: it must surface as a gap, not as zero.
    if (rawTemp === '') continue;
    const value = Number(delimiter === ',' ? rawTemp : rawTemp.replace(',', '.'));
    if (!Number.isFinite(value)) throw new CsvError(`"${rawTemp}" is not a temperature`, i + 1);
    let t: number;
    try {
      t = parseTimestamp(cells[timeAt] ?? '', options.defaultOffset);
    } catch (error) {
      throw new CsvError((error as Error).message, i + 1);
    }
    const c = options.unit === 'F' ? ((value - 32) * 5) / 9 : value;
    const previous = byTime.get(t);
    if (previous !== undefined && Math.abs(previous - c) > 1e-9) {
      throw new CsvError('Two different temperatures share the same time', i + 1);
    }
    byTime.set(t, c);
  }
  if (byTime.size === 0) throw new CsvError('The file has no readings');
  return [...byTime].map(([t, c]) => ({ t, c })).sort((a, b) => a.t - b.t);
}
