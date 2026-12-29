/** The bar that finds a container step by step, and the list of containers with their alerts. */
import { useId, useRef, useState } from 'react';
import type { Alert } from './alerts.ts';
import { choices, choose, hasAlert, hasText, inCascade, NO_CASCADE } from './finder.ts';
import type { AlertFilter, Cascade, FleetItem } from './finder.ts';
import { finderTexts } from './finderText.ts';
import { ownTexts } from './ownText.ts';
import { cargoName, OTHER, productOf } from './products.ts';
import type { Formatters, Lang } from './text.ts';

const FILTERS: AlertFilter[] = ['any', 'temperature', 'delay', 'sensors', 'data', 'none', 'all'];
const PAGE = 24;

export function AlertTags({ alerts, lang }: { alerts: readonly Alert[] | null; lang: Lang }) {
  const c = finderTexts[lang];
  if (!alerts) return null;
  if (alerts.length === 0) return <span className="tags"><span className="tag none">{c.noAlerts}</span></span>;
  return <span className="tags">{alerts.map((a) => <span key={a} className="tag">{c.alert[a]}</span>)}</span>;
}

/** Text and alerts. Used by the sample containers and by a person's own saved cases. */
export function FleetFilter({ items, text, alert, onText, onAlert, lang }: {
  items: FleetItem[]; text: string; alert: AlertFilter; onText: (text: string) => void; onAlert: (alert: AlertFilter) => void; lang: Lang;
}) {
  const c = finderTexts[lang];
  const id = useId();
  const matching = items.filter((i) => hasText(i, text));
  return (
    <div className="fleet-filter">
      <div className="field">
        <label htmlFor={id}>{c.search}</label>
        <input id={id} type="search" autoComplete="off" placeholder={c.searchHint} value={text} onChange={(e) => onText(e.target.value)} />
      </div>
      <fieldset className="chips">
        <legend>{c.filterLabel}</legend>
        {FILTERS.map((x) => (
          <label key={x}>
            <input type="radio" name={id} checked={alert === x} onChange={() => onAlert(x)} />
            <span>{c.filter[x]} <b>{matching.filter((i) => hasAlert(i, x)).length}</b></span>
          </label>
        ))}
      </fieldset>
    </div>
  );
}

export function Finder({ items, current, onOpen, f }: { items: FleetItem[]; current: string; onOpen: (id: string) => void; f: Formatters }) {
  const { lang } = f;
  const c = finderTexts[lang];
  const o = ownTexts[lang];
  const id = useId();
  const [cascade, setCascade] = useState<Cascade>(NO_CASCADE);
  const [listed, setListed] = useState(false);
  const [text, setText] = useState('');
  const [alert, setAlert] = useState<AlertFilter>('any');
  const [limit, setLimit] = useState(PAGE);
  const toggle = useRef<HTMLButtonElement>(null);

  const { groups, products, destinations } = choices(items, cascade);
  const narrowed = items.filter((i) => inCascade(i, cascade));
  const rows = narrowed.filter((i) => hasText(i, text) && hasAlert(i, alert));
  const filtered = cascade !== NO_CASCADE || text !== '';

  function narrow(level: keyof Cascade, value: string) {
    const next = choose(cascade, level, value);
    const left = items.filter((i) => inCascade(i, next));
    setCascade(next);
    setLimit(PAGE);
    if (left.length === 1) return open(left[0]!.id);
    if (!listed) setAlert('all');
    setListed(true);
  }
  function open(next: string) {
    setListed(false);
    onOpen(next);
    toggle.current?.focus({ preventScroll: true });
  }

  const select = (level: keyof Cascade, label: string, all: string, options: [string, string][]) => (
    <div className="field">
      <label htmlFor={`${id}${level}`}>{label}</label>
      <select id={`${id}${level}`} value={cascade[level]} onChange={(e) => narrow(level, e.target.value)}>
        <option value="">{all}</option>
        {options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
      </select>
    </div>
  );

  return (
    <section className="finder" aria-label={c.find}>
      <div className="finder-bar">
        {select('group', c.group, c.allGroups, groups.map((g) => [g, g === OTHER || g === '' ? o.otherProduct : o.groups[g]]))}
        {select('product', c.product, c.allProducts, products.map((p): [string, string] => [p, productOf(p)?.name[lang] ?? p]).sort((a, b) => a[1].localeCompare(b[1], lang)))}
        {select('to', c.destination, c.allDestinations, destinations.map((d) => [d, d]))}
        <div className="field">
          <label htmlFor={`${id}c`}>{c.container}</label>
          <select id={`${id}c`} value={narrowed.some((i) => i.id === current) ? current : ''} onChange={(e) => e.target.value && open(e.target.value)}>
            <option value="">{c.pick(narrowed.length)}</option>
            {narrowed.map((i) => <option key={i.id} value={i.id}>{i.container}{i.alerts?.length ? ` · ${i.alerts.map((a) => c.alert[a]).join(', ')}` : ''}</option>)}
          </select>
        </div>
        <button ref={toggle} type="button" className="outline alerts-button" aria-expanded={listed} onClick={() => { if (!listed) setAlert('any'); setListed(!listed); }}>
          <span className="alert-mark" aria-hidden="true">!</span>
          {listed ? c.close : c.alertsButton(narrowed.filter((i) => hasAlert(i, 'any')).length)}
        </button>
      </div>
      {listed && (
        <div className="fleet">
          <div className="fleet-head">
            <h2>{c.listTitle}</h2>
            <p role="status">{c.found(rows.length)}</p>
            {filtered && <button type="button" className="link" onClick={() => { setCascade(NO_CASCADE); setText(''); setLimit(PAGE); }}>{c.clear}</button>}
          </div>
          <FleetFilter items={narrowed} text={text} alert={alert} onText={(x) => { setText(x); setLimit(PAGE); }} onAlert={(x) => { setAlert(x); setLimit(PAGE); }} lang={lang} />
          {rows.length === 0 ? <p className="empty">{c.nothing}</p> : (
            <ul className="fleet-rows">
              {rows.slice(0, limit).map((i) => (
                <li key={i.id}>
                  <button type="button" aria-current={i.id === current || undefined} onClick={() => open(i.id)}>
                    <span className="fleet-number">{i.container}</span>
                    <span>{cargoName(i.cargo, lang)}<small>{i.from} – {i.to}</small></span>
                    <span className="fleet-ship">{i.vessel}<small>{o.short.booking} {i.booking}</small></span>
                    <span className="fleet-alerts"><AlertTags alerts={i.alerts} lang={lang} />{i.noticeBy && <small>{c.noticeBy(f.longDay(Date.parse(i.noticeBy)))}</small>}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {rows.length > limit && <button type="button" className="outline more" onClick={() => setLimit(limit + PAGE)}>{c.more(Math.min(PAGE, rows.length - limit))}</button>}
        </div>
      )}
    </section>
  );
}
