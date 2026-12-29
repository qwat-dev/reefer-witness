import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deflateRawSync } from 'node:zlib';
import { guessColumns } from '../src/app/own.ts';
import { isXlsx, XlsxError, xlsxToCsv } from '../src/app/xlsx.ts';
import { parseCsv } from '../src/engine/index.ts';

/** The smallest zip that a reader accepts: enough to test without a library. */
function zip(files: Record<string, string>, declared?: number): ArrayBuffer {
  const parts: Buffer[] = [];
  const directory: Buffer[] = [];
  let at = 0;
  for (const [name, text] of Object.entries(files)) {
    const data = deflateRawSync(text);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(name.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(8, 10);
    entry.writeUInt32LE(data.length, 20);
    entry.writeUInt32LE(declared ?? Buffer.byteLength(text), 24);
    entry.writeUInt16LE(name.length, 28);
    entry.writeUInt32LE(at, 42);
    parts.push(local, Buffer.from(name), data);
    directory.push(entry, Buffer.from(name));
    at += 30 + name.length + data.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(directory.length / 2, 10);
  end.writeUInt32LE(at, 16);
  return new Uint8Array(Buffer.concat([...parts, ...directory, end])).buffer;
}

const workbook = (sheet: string, extra: Record<string, string> = {}) => zip({
  'xl/workbook.xml': '<workbook><sheets><sheet name="Log" sheetId="1" r:id="rId1"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>',
  'xl/sharedStrings.xml': '<sst><si><t>Serial</t></si><si><t>Time</t></si><si><r><t>Temp </t></r><r><t>°C</t></r></si></sst>',
  'xl/styles.xml': '<styleSheet><numFmts><numFmt numFmtId="170" formatCode="dd/mm/yyyy\\ hh:mm"/></numFmts><cellXfs count="3"><xf numFmtId="0"/><xf numFmtId="170"/><xf numFmtId="2"/></cellXfs></styleSheet>',
  'xl/worksheets/sheet1.xml': sheet,
  ...extra,
});

const SHEET = `<worksheet><sheetData>
<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1"><v>12345</v></c></row>
<row r="3"><c r="A3" t="s"><v>1</v></c><c r="C3" t="s"><v>2</v></c></row>
<row r="4"><c r="A4" s="1"><v>46371.354166666664</v></c><c r="C4" s="2"><v>-0.5</v></c></row>
<row r="5"><c r="A5" s="1"><v>46371.375</v></c><c r="C5" s="2"/></row>
<row r="6"><c r="A6" s="1"><v>46371.395833333336</v></c><c r="C6" s="2"><v>1.25</v></c></row>
</sheetData></worksheet>`;

test('an Excel log becomes CSV: skips the summary and writes unambiguous dates', async () => {
  const bytes = workbook(SHEET);
  assert.ok(isXlsx(bytes));
  const csv = await xlsxToCsv(bytes);
  assert.equal(csv, 'Time,,Temp °C\n2026-12-15 08:30:00,,-0.5\n2026-12-15 09:00:00,,\n2026-12-15 09:30:00,,1.25\n');
  const readings = parseCsv(csv, { ...guessColumns(csv), defaultOffset: 'Z' });
  assert.deepEqual(readings.map((r) => r.c), [-0.5, 1.25]);
});

test('prefixed tags and the 1904 calendar read the same', async () => {
  const prefixed = SHEET.replace(/<(\/?)(?=\w)/g, '<$1x:').replaceAll('46371', '44909');
  const csv = await xlsxToCsv(workbook(prefixed, { 'xl/workbook.xml': '<x:workbook><x:workbookPr date1904="1"/><x:sheets><x:sheet r:id="rId1"/></x:sheets></x:workbook>' }));
  assert.match(csv, /2026-12-15 08:30:00,,-0\.5/);
});

test('a workbook without readings, or a damaged one, is refused', async () => {
  await assert.rejects(xlsxToCsv(workbook('<worksheet><sheetData/></worksheet>')), XlsxError);
  await assert.rejects(xlsxToCsv(workbook(SHEET).slice(0, 400)), XlsxError);
  assert.equal(isXlsx(new TextEncoder().encode('time,temp').buffer), false);
});

test('a file that lies about its size cannot fill the memory', async () => {
  const bomb = zip({ 'xl/workbook.xml': ' '.repeat(61 * 1024 * 1024) }, 10);
  assert.ok(bomb.byteLength < 100_000);
  await assert.rejects(xlsxToCsv(bomb), XlsxError);
});
