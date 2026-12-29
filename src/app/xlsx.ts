/** Reads the first table of an Excel workbook (.xlsx) as CSV text, in the browser and without a library. */

export class XlsxError extends Error {}

const MAX_PART_BYTES = 60 * 1024 * 1024;

export const isXlsx = (bytes: ArrayBuffer): boolean => {
  const b = new Uint8Array(bytes, 0, Math.min(4, bytes.byteLength));
  return b[0] === 0x50 && b[1] === 0x4b && b[2] === 3 && b[3] === 4;
};

/** An .xlsx file is a zip. Returns a reader of its text parts. */
function unzip(bytes: ArrayBuffer): (name: string) => Promise<string | null> {
  const view = new DataView(bytes);
  let end = bytes.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new XlsxError('No zip directory');
  const parts = new Map<string, { method: number; size: number; full: number; at: number }>();
  let p = view.getUint32(end + 16, true);
  for (let i = view.getUint16(end + 10, true); i > 0; i--) {
    if (view.getUint32(p, true) !== 0x02014b50) throw new XlsxError('Damaged zip directory');
    const nameLength = view.getUint16(p + 28, true);
    const name = new TextDecoder().decode(new Uint8Array(bytes, p + 46, nameLength));
    parts.set(name, { method: view.getUint16(p + 10, true), size: view.getUint32(p + 20, true), full: view.getUint32(p + 24, true), at: view.getUint32(p + 42, true) });
    p += 46 + nameLength + view.getUint16(p + 30, true) + view.getUint16(p + 32, true);
  }
  return async (name) => {
    const part = parts.get(name);
    if (!part) return null;
    if (part.full > MAX_PART_BYTES) throw new XlsxError('Too big');
    const start = part.at + 30 + view.getUint16(part.at + 26, true) + view.getUint16(part.at + 28, true);
    const data = new Uint8Array(bytes, start, part.size);
    if (part.method === 0) return new TextDecoder().decode(data);
    if (part.method !== 8) throw new XlsxError('Unknown compression');
    // The size written in the file may be false, so the limit applies to what really comes out.
    let total = 0;
    const limit = new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, out) {
        total += chunk.byteLength;
        if (total > MAX_PART_BYTES) throw new XlsxError('Too big');
        out.enqueue(chunk);
      },
    });
    return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).pipeThrough(limit)).text();
  };
}

/** Drops namespace prefixes, so "<x:row>" and "<row>" read the same. */
const plain = (xml: string) => xml.replace(/<(\/?)\w+:/g, '<$1');
const attr = (tag: string, name: string) => new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(tag)?.[1];
const decode = (text: string) =>
  text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) =>
    hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(Number(dec)) : ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" } as Record<string, string>)[name] ?? all);
const textOf = (xml: string) => [...xml.replace(/<rPh\b.*?<\/rPh>/gs, '').matchAll(/<t\b[^>]*?(?:\/>|>(.*?)<\/t>)/gs)].map((m) => decode(m[1] ?? '')).join('');

/** Built-in date formats, and custom ones that mention days, years, hours or seconds outside quotes and colours. */
function dateStyles(xml: string): boolean[] {
  const custom = new Map([...xml.matchAll(/<numFmt\b([^>]*)>/g)].map((m) => [Number(attr(m[1]!, 'numFmtId')), decode(attr(m[1]!, 'formatCode') ?? '')]));
  const cells = /<cellXfs\b.*?<\/cellXfs>/s.exec(xml)?.[0] ?? '';
  return [...cells.matchAll(/<xf\b([^>]*)>/g)].map((m) => {
    const id = Number(attr(m[1]!, 'numFmtId'));
    const code = custom.get(id);
    if (code !== undefined) return /[ydhs]/i.test(code.replace(/"[^"]*"|\\.|\[(?!h|m|s)[^\]]*\]/gi, ''));
    return (id >= 14 && id <= 22) || (id >= 45 && id <= 47);
  });
}

/** Excel counts days; the result has no time zone, like the cell. */
function dateText(serial: number, from1904: boolean): string {
  const ms = Math.round((serial - (from1904 ? 24107 : 25569)) * 86_400) * 1000;
  return Number.isFinite(ms) && Math.abs(ms) < 8e15 ? new Date(ms).toISOString().slice(0, 19).replace('T', ' ') : String(serial);
}

interface Cell {
  text: string;
  number: boolean;
}

function readRows(xml: string, shared: string[], dates: boolean[], from1904: boolean): Cell[][] {
  return [...xml.matchAll(/<row\b[^>]*?(?:\/>|>(.*?)<\/row>)/gs)].map(([, inner = '']) => {
    const row: Cell[] = [];
    for (const [, tag = '', body = ''] of inner.matchAll(/<c\b([^>]*?)(?:\/>|>(.*?)<\/c>)/gs)) {
      const letters = /^[A-Z]+/.exec(attr(tag, 'r') ?? '')?.[0];
      const at = letters ? [...letters].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1 : row.length;
      if (at > 16_383) continue;
      const type = attr(tag, 't') ?? 'n';
      const value = decode(/<v\b[^>]*>(.*?)<\/v>/s.exec(body)?.[1] ?? '');
      while (row.length < at) row.push({ text: '', number: false });
      if (type === 's') row[at] = { text: shared[Number(value)] ?? '', number: false };
      else if (type === 'inlineStr') row[at] = { text: textOf(body), number: false };
      else if (type === 'n' && value !== '') {
        const isDate = dates[Number(attr(tag, 's') ?? 0)] === true;
        row[at] = { text: isDate ? dateText(Number(value), from1904) : String(Number(value)), number: true };
      } else row[at] = { text: type === 'd' ? value.replace('T', ' ') : value, number: type === 'd' };
    }
    return row;
  });
}

/** Recorders often print a summary first. The table starts where titles are followed by a row with numbers. */
function tableStart(rows: Cell[][]): number {
  const filled = (row: Cell[] | undefined) => (row ?? []).filter((c) => c.text.trim() !== '');
  return rows.findIndex((row, i) => {
    const titles = filled(row);
    const next = filled(rows[i + 1]);
    return titles.length >= 2 && titles.every((c) => !c.number) && next.length >= 2 && next.some((c) => c.number);
  });
}

const quote = (text: string) => (/[",;\t\r\n]/.test(text) ? `"${text.replace(/\s*[\r\n]+\s*/g, ' ').replace(/"/g, '""')}"` : text);

export async function xlsxToCsv(bytes: ArrayBuffer): Promise<string> {
  let part: (name: string) => Promise<string | null>;
  try {
    part = unzip(bytes);
    const book = plain((await part('xl/workbook.xml')) ?? '');
    const links = plain((await part('xl/_rels/workbook.xml.rels')) ?? '');
    const shared = [...plain((await part('xl/sharedStrings.xml')) ?? '').matchAll(/<si\b[^>]*?(?:\/>|>(.*?)<\/si>)/gs)].map((m) => textOf(m[1] ?? ''));
    const dates = dateStyles(plain((await part('xl/styles.xml')) ?? ''));
    const from1904 = /<workbookPr\b[^>]*date1904="(?:1|true)"/.test(book);
    const targets = new Map([...links.matchAll(/<Relationship\b([^>]*)>/g)].map((m) => [attr(m[1]!, 'Id'), attr(m[1]!, 'Target') ?? '']));
    for (const [, tag = ''] of book.matchAll(/<sheet\b([^>]*)>/g)) {
      const target = targets.get(attr(tag, '\\w+:id'));
      if (!target) continue;
      const xml = await part(target.startsWith('/') ? target.slice(1) : `xl/${target}`);
      if (!xml) continue;
      const rows = readRows(plain(xml), shared, dates, from1904);
      const start = tableStart(rows);
      if (start === -1) continue;
      const width = rows[start]!.length;
      return `${rows.slice(start).filter((r) => r.some((c) => c.text.trim() !== ''))
        .map((r) => Array.from({ length: width }, (_, i) => quote(r[i]?.text ?? '')).join(',')).join('\n')}\n`;
    }
  } catch (error) {
    throw error instanceof XlsxError ? error : new XlsxError(String(error));
  }
  throw new XlsxError('No table found');
}
