/** What comes after the analysis: the notice to the carrier and the amount. Nothing here leaves the page. */
import { useMemo, useState } from 'react';
import type { DemoCase } from './cases.ts';
import { damageLimit, delayLimit, lossOf, parseAmount } from './claim.ts';
import { claimTexts } from './claimText.ts';
import { suggestedKinds, writeNotice } from './notice.ts';
import { Field } from './OwnCase.tsx';
import type { Formatters, Lang } from './text.ts';

export function Notice({ shipment, f }: { shipment: DemoCase; f: Formatters }) {
  const c = claimTexts[f.lang];
  const [form, setForm] = useState(() => ({ ...suggestedKinds(shipment), carrier: '', sender: '', onBehalfOf: '' as string | null, nature: '' }));
  const [lang, setLang] = useState<Lang>(f.lang);
  const [copied, setCopied] = useState<boolean | null>(null);
  const change = (part: Partial<typeof form>) => {
    setForm((x) => ({ ...x, ...part }));
    setCopied(null);
  };
  const { deadlines, analysis } = shipment;
  const day = (iso: string) => f.longDay(Date.parse(iso));
  const none = !form.damage && !form.delay;
  const text = none ? '' : writeNotice(shipment, form, lang, Date.now());

  function print() {
    const root = document.documentElement;
    root.classList.add('print-notice');
    addEventListener('afterprint', () => root.classList.remove('print-notice'), { once: true });
    window.print();
  }

  return (
    <section className="seal claim" id="notice">
      <div>
        <h2>{c.notice}</h2>
        <p className="help">{c.noticeHelp}</p>
        {analysis.findings.some((x) => x.side === 'against' && x.weight === 'high') && <p className="form-error">{c.weak}</p>}
        <fieldset className="kinds">
          <legend>{c.covers}</legend>
          {(['damage', 'delay'] as const).map((kind) => (
            <label key={kind} className="check">
              <input type="checkbox" checked={form[kind]} onChange={(e) => change({ [kind]: e.target.checked })} />
              <span>{c[kind]}</span>
            </label>
          ))}
        </fieldset>
        <p className="help">{form.damage && c.sendBy(day(deadlines.visible), day(deadlines.hidden))} {form.delay && c.sendDelayBy(day(deadlines.delay))}</p>
        <div className="fields">
          <Field label={c.carrier}>{(id) => <input id={id} maxLength={80} value={form.carrier} onChange={(e) => change({ carrier: e.target.value })} />}</Field>
          <Field label={c.language}>
            {(id) => (
              <select id={id} value={lang} onChange={(e) => { setLang(e.target.value as Lang); setCopied(null); }}>
                <option value="en">English</option>
                <option value="es">Español</option>
              </select>
            )}
          </Field>
          <Field label={c.sender}>{(id) => <input id={id} maxLength={120} value={form.sender} onChange={(e) => change({ sender: e.target.value })} />}</Field>
          <Field label={c.capacity}>
            {(id) => (
              <select id={id} value={form.onBehalfOf === null ? 'self' : 'other'} onChange={(e) => change({ onBehalfOf: e.target.value === 'self' ? null : '' })}>
                <option value="self">{c.isConsignee}</option>
                <option value="other">{c.onBehalf}</option>
              </select>
            )}
          </Field>
          {form.onBehalfOf !== null && <Field label={c.consigneeName}>{(id) => <input id={id} maxLength={80} value={form.onBehalfOf ?? ''} onChange={(e) => change({ onBehalfOf: e.target.value })} />}</Field>}
        </div>
        <p className="help">{c.consignee}</p>
        {form.damage && (
          <>
            <div className="fields">
              <Field label={c.nature}>{(id) => <textarea id={id} rows={4} maxLength={1500} value={form.nature} onChange={(e) => change({ nature: e.target.value })} />}</Field>
            </div>
            <p className="help">{c.natureHelp}</p>
          </>
        )}
      </div>
      <div>
        {none ? <p className="empty">{c.chooseOne}</p> : (
          <>
            <div className="letter" lang={lang} tabIndex={0} role="region" aria-label={c.notice}>{text}</div>
            <div className="actions">
              <button type="button" className="solid" onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => setCopied(false))}>{copied ? c.copied : c.copy}</button>
              <button type="button" className="outline" onClick={print}>{c.print}</button>
            </div>
            {copied === false && <p className="form-error" role="alert">{c.copyFailed}</p>}
            <p className="help">{c.review}</p>
          </>
        )}
      </div>
    </section>
  );
}

const FIGURES = { expected: '', obtained: '', extra: '', packages: '', grossKg: '', unitValue: '', freight: '', contractFreight: '' };

export function Amount({ shipment, f }: { shipment: DemoCase; f: Formatters }) {
  const c = claimTexts[f.lang];
  const [cause, setCause] = useState<'damage' | 'delay'>(() => (suggestedKinds(shipment).damage ? 'damage' : 'delay'));
  const [currency, setCurrency] = useState('USD');
  const [figures, setFigures] = useState(FIGURES);
  const money = useMemo(() => new Intl.NumberFormat(f.lang === 'es' ? 'es-CL' : 'en-GB', { maximumFractionDigits: 0 }), [f.lang]);
  const show = (n: number) => `${currency.trim()}\u00a0${money.format(n)}`.trim();

  const read = (key: keyof typeof FIGURES, blank: number | null) => (figures[key].trim() === '' ? blank : parseAmount(figures[key]));
  const expected = read('expected', null);
  const obtained = read('obtained', null);
  const extra = read('extra', 0);
  const loss = expected === null || obtained === null || extra === null ? null : lossOf({ expected, obtained, extra });
  const limit = (() => {
    if (cause === 'delay') {
      const freight = read('freight', null);
      const total = read('contractFreight', freight);
      return freight === null || total === null ? null : delayLimit(freight, total);
    }
    const packages = read('packages', 1);
    const grossKg = read('grossKg', null);
    // Always a decimal: "1.324" is not one thousand here.
    const unitValue = Number(figures.unitValue.trim().replace(',', '.'));
    return packages === null || grossKg === null || !(unitValue > 0) ? null : damageLimit({ packages, grossKg, unitValue });
  })();

  const input = (key: keyof typeof FIGURES, label: string, note?: string) => (
    <Field key={key} label={label} {...(note && { note })}>
      {(id) => <input id={id} inputMode="decimal" maxLength={20} value={figures[key]} onChange={(e) => setFigures((x) => ({ ...x, [key]: e.target.value }))} />}
    </Field>
  );

  return (
    <section className="seal claim" id="amount">
      <div>
        <h2>{c.amount}</h2>
        <p className="help">{c.amountHelp}</p>
        <div className="fields">
          <Field label={c.cause}>
            {(id) => (
              <select id={id} value={cause} onChange={(e) => setCause(e.target.value as 'damage' | 'delay')}>
                <option value="damage">{c.damage}</option>
                <option value="delay">{c.delay}</option>
              </select>
            )}
          </Field>
          <Field label={c.currency}>{(id) => <input id={id} maxLength={8} value={currency} onChange={(e) => setCurrency(e.target.value)} />}</Field>
          {input('expected', c.expected)}
          {input('obtained', c.obtained)}
          {input('extra', c.extra)}
          {cause === 'damage'
            ? [input('packages', c.packages), input('grossKg', c.grossKg), input('unitValue', c.unitValue)]
            : [input('freight', c.freight), input('contractFreight', c.contractFreight, c.sameFreight)]}
        </div>
        {cause === 'damage' && <p className="help">{c.packagesHelp} {c.unitHelp}</p>}
      </div>
      <div aria-live="polite">
        {loss === null || limit === null ? <p className="empty">{c.incomplete}</p> : (
          <>
            <p className="help">{c.claimable}</p>
            <p className="amount-total">{show(Math.min(loss, limit.amount))}</p>
            <dl>
              <dt>{c.loss}</dt><dd>{show(loss)}</dd>
              <dt>{c.limit}</dt><dd>{show(limit.amount)}</dd>
            </dl>
            <p className="help">{c.basis[limit.basis]}</p>
            {loss > limit.amount && <p className="form-error">{c.over(show(loss - limit.amount))}</p>}
          </>
        )}
        <p className="help">{c.amountNote}</p>
      </div>
    </section>
  );
}
