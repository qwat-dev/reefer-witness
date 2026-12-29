import { useId, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import { csvHeaders, dateOrderOf } from '../engine/index.ts';
import { Account } from './Account.tsx';
import { alertsOf } from './alerts.ts';
import { BackendError, hasBackend, openCase, saveCase } from './backend.ts';
import type { BackendProblem, SavedCaseFiles, User } from './backend.ts';
import { sampleFiles } from './cases.ts';
import type { DemoCase } from './cases.ts';
import { buildOwnCase, decodeFile, guessColumns, MAX_FILE_BYTES, OwnCaseError, withDateOrder } from './own.ts';
import type { Columns, DateField, FileField, Original, OwnDetails } from './own.ts';
import { claimTexts } from './claimText.ts';
import { sha256Hex } from './hash.ts';
import { SharePanel } from './Shared.tsx';
import { isXlsx, xlsxToCsv } from './xlsx.ts';
import { ownCaseTexts, ownTexts } from './ownText.ts';
import type { OwnTexts } from './ownText.ts';
import { noPapers } from './papers.ts';
import type { Papers } from './papers.ts';
import { PapersForm } from './PapersView.tsx';
import { GROUPS, OTHER, PRODUCT_IDS, PRODUCTS, productOf } from './products.ts';
import { ShipmentView } from './ShipmentView.tsx';
import { formatters, texts } from './text.ts';
import type { Lang, Side } from './text.ts';

interface PickedFile {
  name: string;
  text: string;
  columns: Columns;
  /** Set when the text came from an Excel workbook. */
  original?: Original;
}
interface Draft {
  product: string;
  productName: string;
  from: string;
  to: string;
  offset: string;
  dates: Record<DateField, string>;
  transit: string;
  papers: Papers;
  setpoint: string;
  tolerance: string;
  files: Record<FileField, PickedFile | null>;
}
interface Result {
  /** New for each analysis, so sealing one does not clear what the person wrote below it. */
  id: string;
  shipment: DemoCase;
  details: OwnDetails;
  cargoCsv: string;
  containerCsv: string | null;
}

const DATES: DateField[] = ['loaded', 'handover', 'sailed', 'delivered'];
const PROMISES: DateField[] = ['plannedSailing', 'planned'];
const OFFSETS = ['-12:00', '-11:00', '-10:00', '-09:00', '-08:00', '-07:00', '-06:00', '-05:00', '-04:00', '-03:00', '-02:00', '-01:00', 'Z',
  '+01:00', '+02:00', '+03:00', '+04:00', '+05:00', '+05:30', '+06:00', '+07:00', '+08:00', '+09:00', '+10:00', '+11:00', '+12:00', '+13:00'];

const emptyDraft: Draft = {
  product: '', productName: '', from: '', to: '', offset: '-03:00',
  dates: { loaded: '', handover: '', sailed: '', delivered: '', planned: '', plannedSailing: '' },
  transit: '', papers: noPapers(),
  setpoint: '', tolerance: '',
  files: { cargo: null, container: null },
};

const picked = (name: string, text: string): PickedFile => ({ name, text, columns: guessColumns(text) });

function sampleDraft(): Draft {
  const { cargo, container, papers, legs, thresholds, product, from, to } = sampleFiles();
  const [packhouse, port, sea] = legs;
  const local = (iso: string) => iso.slice(0, 16);
  const after = (hours: number) => new Date(Date.parse(packhouse!.start) + hours * 3_600_000).toISOString().slice(0, 16);
  return {
    product, productName: '', from, to, offset: 'Z',
    // The promised dates are invented, like the rest of the sample.
    dates: { loaded: local(packhouse!.start), handover: local(port!.start), sailed: local(sea!.start), delivered: local(sea!.end), plannedSailing: after(28), planned: after(516) },
    transit: '20',
    papers,
    setpoint: String(thresholds.setpointC), tolerance: String(thresholds.toleranceC),
    files: { cargo: picked('cargo.csv', cargo), container: picked('container.csv', container) },
  };
}

const toNumber = (text: string) => (text.trim() === '' ? NaN : Number(text.trim().replace(',', '.').replace('−', '-')));

const detailsOf = ({ product, productName, from, to, offset, dates, transit, papers, setpoint, tolerance, files }: Draft, cargo: PickedFile): OwnDetails => ({
  product, productName: product === OTHER ? productName.trim() : '', from: from.trim(), to: to.trim(), offset, ...dates,
  maxTransitDays: transit.trim() === '' ? null : toNumber(transit), papers,
  setpointC: toNumber(setpoint), toleranceC: toNumber(tolerance),
  cargo: cargo.columns, container: files.container?.columns ?? null,
  ...((cargo.original || files.container?.original) && { originals: { ...(cargo.original && { cargo: cargo.original }), ...(files.container?.original && { container: files.container.original }) } }),
});

function draftOf({ details: d, cargo_csv, container_csv }: SavedCaseFiles): Draft {
  return {
    // Cases saved before the product existed do not have it.
    product: d.product ?? '', productName: d.productName ?? '', from: d.from, to: d.to, offset: d.offset,
    dates: { loaded: d.loaded, handover: d.handover, sailed: d.sailed, delivered: d.delivered, planned: d.planned, plannedSailing: d.plannedSailing },
    transit: d.maxTransitDays === null ? '' : String(d.maxTransitDays), papers: d.papers,
    setpoint: String(d.setpointC), tolerance: String(d.toleranceC),
    files: {
      cargo: { name: 'cargo.csv', text: cargo_csv, columns: d.cargo, ...(d.originals?.cargo && { original: d.originals.cargo }) },
      container: container_csv !== null && d.container ? { name: 'container.csv', text: container_csv, columns: d.container, ...(d.originals?.container && { original: d.originals.container }) } : null,
    },
  };
}

export function Field({ label, note, children }: { label: string; note?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}{note && <small> ({note})</small>}</label>
      {children(id)}
    </div>
  );
}

function FileInput({ field, file, onFile, onError, o }: {
  field: FileField; file: PickedFile | null; onFile: (file: PickedFile | null) => void; onError: (message: string) => void; o: OwnTexts;
}) {
  const id = useId();
  async function choose(e: ChangeEvent<HTMLInputElement>) {
    const chosen = e.target.files?.[0];
    e.target.value = '';
    if (!chosen) return;
    if (chosen.size > MAX_FILE_BYTES) return onError(o.tooBig(chosen.name));
    let file: PickedFile;
    try {
      const bytes = await chosen.arrayBuffer();
      const excel = isXlsx(bytes);
      const text = excel ? await xlsxToCsv(bytes) : decodeFile(bytes);
      if (text === null) return onError(o.notText(chosen.name));
      if (excel && new Blob([text]).size > MAX_FILE_BYTES) return onError(o.tooBig(chosen.name));
      file = { ...picked(chosen.name, text), ...(excel && { original: { name: chosen.name.slice(0, 120), sha256: await sha256Hex(bytes) } }) };
    } catch {
      return onError(o.notText(chosen.name));
    }
    onError('');
    onFile(file);
  }
  const headers = file ? csvHeaders(file.text) : [];
  const order = useMemo(() => (file ? dateOrderOf(file.text, file.columns.timeColumn) : null), [file]);
  const setColumns = (change: Partial<Columns>) => file && onFile({ ...file, columns: { ...file.columns, ...change } });
  return (
    <div className="file">
      <p className="file-title">{o.file[field]}</p>
      <p className="help">{o.fileHelp[field]}</p>
      <div className="file-pick">
        <input id={id} type="file" accept=".csv,.tsv,.txt,.xlsx,text/csv,text/plain" onChange={choose} />
        <label htmlFor={id} className="outline">{file ? file.name : o.noFile}<span className="sr"> {o.file[field]}</span></label>
        {file && <button type="button" className="link" onClick={() => onFile(null)}>{o.remove}</button>}
      </div>
      {file && (
        <div className="fields three">
          <Field label={o.timeColumn}>
            {(fid) => <select id={fid} value={file.columns.timeColumn} onChange={(e) => onFile({ ...file, columns: withDateOrder(file.text, { ...file.columns, timeColumn: e.target.value }) })}>{headers.map((h, i) => <option key={i}>{h}</option>)}</select>}
          </Field>
          {order !== null && (
            <Field label={o.dateOrder}>
              {(fid) => (
                <select id={fid} value={file.columns.dateOrder ?? ''} onChange={(e) => setColumns({ dateOrder: e.target.value as 'dmy' | 'mdy' })}>
                  {file.columns.dateOrder === undefined && <option value="">{o.chooseOrder}</option>}
                  <option value="dmy">{o.dayFirst}</option>
                  <option value="mdy">{o.monthFirst}</option>
                </select>
              )}
            </Field>
          )}
          <Field label={o.tempColumn}>
            {(fid) => <select id={fid} value={file.columns.tempColumn} onChange={(e) => setColumns({ tempColumn: e.target.value })}>{headers.map((h, i) => <option key={i}>{h}</option>)}</select>}
          </Field>
          <Field label={o.unit}>
            {(fid) => (
              <select id={fid} value={file.columns.unit} onChange={(e) => setColumns({ unit: e.target.value as 'C' | 'F' })}>
                <option value="C">°C</option>
                <option value="F">°F</option>
              </select>
            )}
          </Field>
        </div>
      )}
    </div>
  );
}

export function OwnCase({ lang, side, onSide, user, onUser }: {
  lang: Lang; side: Side; onSide: (side: Side) => void; user: User | null | undefined; onUser: (user: User | null) => void;
}) {
  const o = ownTexts[lang];
  const f = formatters(lang);
  const [draft, setDraft] = useState(emptyDraft);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState<SavedCaseFiles | null>(null);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<BackendProblem | null>(null);
  const listed = productOf(draft.product);
  const top = useRef<HTMLDivElement>(null);
  const t = ownCaseTexts(texts[lang], lang, result?.shipment ?? null);

  const change = (part: Partial<Draft>) => setDraft((d) => ({ ...d, ...part }));
  const setFile = (field: FileField, file: PickedFile | null) => setDraft((d) => ({ ...d, files: { ...d.files, [field]: file } }));

  function show(next: Draft): boolean {
    const cargo = next.files.cargo;
    if (!cargo) {
      setError(o.chooseCargo);
      return false;
    }
    try {
      const details = detailsOf(next, cargo);
      const containerCsv = next.files.container?.text ?? null;
      setResult({ id: crypto.randomUUID(), shipment: buildOwnCase(details, cargo.text, containerCsv), details, cargoCsv: cargo.text, containerCsv });
      setError('');
      setProblem(null);
      top.current?.scrollIntoView({ block: 'start' });
      return true;
    } catch (e) {
      if (!(e instanceof OwnCaseError)) throw e;
      setError(o.problem(e.problem));
      return false;
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!show(draft)) return;
    setSaved(null);
    setName([draft.from, draft.to].map((s) => s.trim()).filter(Boolean).join(' – ').slice(0, 80));
  }

  const fail = (e: unknown) => {
    const code = e instanceof BackendError ? e.problem : 'UNKNOWN';
    if (code === 'SIGNED_OUT') onUser(null);
    setProblem(code);
  };

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!result || saving) return;
    setSaving(true);
    setProblem(null);
    try {
      setSaved(await saveCase({ name: name.trim(), details: result.details, cargo_csv: result.cargoCsv, container_csv: result.containerCsv, alerts: alertsOf(result.shipment.analysis) }));
    } catch (error) {
      fail(error);
    } finally {
      setSaving(false);
    }
  }

  async function open(id: string) {
    const row = await openCase(id);
    const next = draftOf(row);
    setDraft(next);
    if (show(next)) setSaved(row);
  }

  const account = hasBackend && (
    <Account o={o} f={f} user={user} onUser={onUser} onOpen={open} onDeleted={(id) => setSaved((s) => (s?.id === id ? null : s))} listVersion={saved?.id ?? ''} />
  );

  if (result) {
    return (
      <div ref={top}>
        <button type="button" className="outline back" onClick={() => setResult(null)}>{o.edit}</button>
        <ShipmentView key={result.id} shipment={result.shipment} sample={false} side={side} onSide={onSide} t={t} o={o} f={f}>
          {hasBackend && (
            <section className={saved ? 'seal' : 'seal unfilled'}>
              <div>
                <h2>{saved ? saved.name : o.saveTitle}</h2>
                <p className="help">{saved ? o.sealHelp : o.saveHelp}</p>
              </div>
              {saved ? (
                <div>
                  <p className="verdict-line" role="status">{o.sealedAt(f.moment(Date.parse(saved.sealed_at)))}</p>
                  {(['cargo', 'container'] as const).map((field) => {
                    const print = field === 'cargo' ? saved.cargo_sha256 : saved.container_sha256;
                    return print && <div key={field}><p className="help">{o.fingerprint[field]}</p><code>{print}</code></div>;
                  })}
                  {Object.values(result.details.originals ?? {}).map((x) => <div key={x.sha256}><p className="help">{claimTexts[lang].original(x.name)}</p><code>{x.sha256}</code></div>)}
                  <SharePanel caseId={saved.id} lang={lang} />
                </div>
              ) : user ? (
                <form className="save" onSubmit={save}>
                  <Field label={o.caseName}>{(id) => <input id={id} required maxLength={80} pattern=".*\S.*" value={name} onChange={(e) => setName(e.target.value)} />}</Field>
                  <button className="solid" disabled={saving}>{saving ? o.saving : o.save}</button>
                  {problem && <p className="form-error" role="alert">{o.backend[problem]}</p>}
                </form>
              ) : (
                <div>
                  <p className="help">{o.toSave}</p>
                  {account}
                </div>
              )}
            </section>
          )}
        </ShipmentView>
        <footer>{t.footer}</footer>
      </div>
    );
  }

  return (
    <div ref={top}>
      <div className="own-head">
        <h1>{o.title}</h1>
        <p>{o.intro}</p>
        <button type="button" className="outline" onClick={() => { setDraft(sampleDraft()); setError(''); }}>{o.sample}</button>
      </div>
      <div className="columns own">
        <form className="own-form" onSubmit={submit} noValidate>
          <fieldset>
            <legend>{o.files}</legend>
            {(['cargo', 'container'] as const).map((field) => (
              <FileInput key={field} field={field} file={draft.files[field]} onFile={(file) => setFile(field, file)} onError={setError} o={o} />
            ))}
          </fieldset>
          <fieldset>
            <legend>{o.trip}</legend>
            <div className="fields">
              <Field label={o.product} note={o.optional}>
                {(id) => (
                  <select id={id} value={draft.product} onChange={(e) => change({ product: e.target.value })}>
                    <option value="">{o.chooseProduct}</option>
                    {GROUPS.map((g) => (
                      <optgroup key={g} label={o.groups[g]}>
                        {PRODUCT_IDS.filter((p) => PRODUCTS[p].group === g).map((p) => <option key={p} value={p}>{PRODUCTS[p].name[lang]}</option>)}
                      </optgroup>
                    ))}
                    <option value={OTHER}>{o.otherProduct}</option>
                  </select>
                )}
              </Field>
              {draft.product === OTHER && <Field label={o.productName}>{(id) => <input id={id} maxLength={60} value={draft.productName} onChange={(e) => change({ productName: e.target.value })} />}</Field>}
              <Field label={o.from} note={o.optional}>{(id) => <input id={id} maxLength={60} value={draft.from} onChange={(e) => change({ from: e.target.value })} />}</Field>
              <Field label={o.to} note={o.optional}>{(id) => <input id={id} maxLength={60} value={draft.to} onChange={(e) => change({ to: e.target.value })} />}</Field>
              {DATES.map((field) => (
                <Field key={field} label={o.dates[field]}>
                  {(id) => <input id={id} type="datetime-local" value={draft.dates[field]} onChange={(e) => change({ dates: { ...draft.dates, [field]: e.target.value } })} />}
                </Field>
              ))}
              <Field label={o.offset}>
                {(id) => <select id={id} value={draft.offset} onChange={(e) => change({ offset: e.target.value })}>{OFFSETS.map((z) => <option key={z} value={z}>{z === 'Z' ? 'UTC' : `UTC${z.replace('-', '−')}`}</option>)}</select>}
              </Field>
            </div>
            <p className="help">{o.offsetHelp}</p>
          </fieldset>
          <fieldset>
            <legend>{o.promise}</legend>
            <p className="help">{o.promiseHelp}</p>
            <div className="fields">
              {PROMISES.map((field) => (
                <Field key={field} label={o.dates[field]} note={o.optional}>
                  {(id) => <input id={id} type="datetime-local" value={draft.dates[field]} onChange={(e) => change({ dates: { ...draft.dates, [field]: e.target.value } })} />}
                </Field>
              ))}
              <Field label={o.transit} note={o.optional}>{(id) => <input id={id} inputMode="decimal" value={draft.transit} onChange={(e) => change({ transit: e.target.value })} />}</Field>
            </div>
          </fieldset>
          <PapersForm papers={draft.papers} onChange={(papers) => change({ papers })} o={o} />
          <fieldset>
            <legend>{o.limits}</legend>
            <div className="fields">
              <Field label={o.setpoint}>{(id) => <input id={id} inputMode="text" value={draft.setpoint} onChange={(e) => change({ setpoint: e.target.value })} />}</Field>
              <Field label={o.tolerance}>{(id) => <input id={id} inputMode="decimal" value={draft.tolerance} onChange={(e) => change({ tolerance: e.target.value })} />}</Field>
            </div>
            <p className="help">{listed && `${o.published(listed.name[lang], f.range(listed.low, listed.high), listed.varies === true, listed.group === 'frozen')} `}{o.limitsHelp}</p>
          </fieldset>
          <div>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="solid">{o.analyze}</button>
          </div>
        </form>
        <aside>{account}</aside>
      </div>
      <footer>{t.footer}</footer>
    </div>
  );
}
