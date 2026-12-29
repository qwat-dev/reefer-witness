import { useEffect, useMemo, useRef, useState } from 'react';
import type { Finding, Reading } from '../engine/index.ts';
import { demoCases } from './cases.ts';
import type { DemoCase } from './cases.ts';
import { feedOf } from './feed.ts';
import { eventText, LivePanel, Seal } from './Live.tsx';
import { Logo } from './Logo.tsx';
import { linePath, Strip } from './Strip.tsx';
import type { Domain, LiveView } from './Strip.tsx';
import { formatters, texts } from './text.ts';
import type { Formatters, Lang, Side, Texts } from './text.ts';
import { verdictOf } from './verdict.ts';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

function initial() {
  const q = new URLSearchParams(location.search);
  const lang = q.get('lang') ?? (navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en');
  return {
    caseId: demoCases.find((c) => c.id === q.get('case'))?.id ?? demoCases[0]!.id,
    side: (q.get('side') === 'carrier' ? 'carrier' : 'exporter') as Side,
    lang: (lang === 'es' ? 'es' : 'en') as Lang,
  };
}

const wholeTrip = (c: DemoCase): Domain => [c.input.legs[0]!.start, c.input.legs.at(-1)!.end];

/** Shows a period with room around it, never less than two days. */
function around(c: DemoCase, start: number, end: number): Domain {
  const [from, to] = wholeTrip(c);
  const span = Math.min(to - from, Math.max((end - start) * 1.6, 48 * HOUR));
  const middle = (start + end) / 2;
  const left = Math.min(Math.max(middle - span / 2, from), to - span);
  return [left, left + span];
}

/** A whole trip replays in this many seconds. */
const REPLAY_SECONDS = 26;

function useReplay([start, end]: Domain) {
  const [now, setNow] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last: number | null = null;
    const step = (time: number) => {
      // About 30 updates per second are enough for this chart.
      if (last === null) last = time;
      else if (time - last >= 32) {
        const move = ((time - last) / 1000) * ((end - start) / REPLAY_SECONDS);
        last = time;
        setNow((t) => Math.min(end, (t ?? start) + move));
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, start, end]);
  useEffect(() => {
    if (now !== null && now >= end) setPlaying(false);
  }, [now, end]);
  return {
    now,
    playing,
    play: () => {
      setNow((t) => (t === null || t >= end ? start : t));
      setPlaying(true);
    },
    pause: () => setPlaying(false),
    seek: (t: number) => {
      setPlaying(false);
      setNow(t);
    },
    exit: () => {
      setPlaying(false);
      setNow(null);
    },
  };
}

function Spark({ readings, maxGapMin }: { readings: Reading[]; maxGapMin: number }) {
  const first = readings[0]!.t;
  const last = readings.at(-1)!.t;
  const d = linePath(readings, (t) => ((t - first) / (last - first)) * 96, (c) => 24 - c * 3.2, maxGapMin * 60_000);
  return (
    <svg className="spark" viewBox="0 0 96 28" preserveAspectRatio="none" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function wording({ code, data }: Finding, side: Side, t: Texts, f: Formatters) {
  return t.findings[code]({
    peak: f.temp(Number(data.peakC ?? 0)),
    hours: f.hours(Number(data.minutes ?? 0)),
    temp: f.temp(Number(data.temperatureC ?? 0)),
    set: f.temp(Number(data.setpointC ?? 0)),
    late: data.late === 1,
    days: f.days(Number(data.minutes ?? 0)),
  })[side];
}

function FindingRow({ finding, number, side, open, onOpen, t, f }: {
  finding: Finding; number: number; side: Side; open: boolean; onOpen: () => void; t: Texts; f: Formatters;
}) {
  const text = wording(finding, side, t, f);
  return (
    <li>
      <button type="button" className="finding" aria-pressed={open} onClick={onOpen}>
        <span className={`number ${finding.side}`}>{number}</span>
        <span className="finding-text">
          <span className="finding-title">{text.title}</span>
          <span className="finding-body">{text.body}</span>
        </span>
        {finding.side === 'against' && (
          <span className={`weight ${finding.weight}`}>
            <i aria-hidden="true"><i /><i /><i /></i>
            {t.weight[finding.weight]}
          </span>
        )}
      </button>
    </li>
  );
}

export function App() {
  const [{ caseId, side, lang }, setView] = useState(initial);
  const [selected, setSelected] = useState<number | null>(null);
  const [zoom, setZoom] = useState<Domain | null>(null);
  const chart = useRef<HTMLElement>(null);
  const t = texts[lang];
  const f = useMemo(() => formatters(lang), [lang]);
  const shipment = demoCases.find((c) => c.id === caseId)!;
  const { analysis, input, deadlines } = shipment;
  const trip = wholeTrip(shipment);
  const domain = zoom ?? trip;
  const feed = feedOf(shipment);
  const { now, playing, play, pause, seek, exit } = useReplay(trip);
  const live = useMemo<LiveView | null>(() => {
    if (now === null) return null;
    const known = (source: 'carrier' | 'pallet') =>
      feed.arrivals.filter((a) => a.source === source && a.at <= now).map((a) => a.reading).sort((a, b) => a.t - b.t);
    const { offline } = feed;
    return {
      now,
      cargo: known('pallet'),
      container: known('carrier'),
      storedFrom: offline && now >= offline.from && now < offline.to ? offline.from : null,
    };
  }, [feed, now]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.side = side;
    history.replaceState(null, '', `?${new URLSearchParams({ case: caseId, side, lang })}`);
  }, [caseId, side, lang]);

  const pins = analysis.findings.map((finding, i) => ({ finding, number: i + 1, label: wording(finding, side, t, f).title }));
  const against = pins.filter((p) => p.finding.side === 'against');
  const supports = pins.filter((p) => p.finding.side === 'supports');
  const verdict = verdictOf(analysis);
  const lateBy = f.days((shipment.delivery - (input.plannedDelivery ?? shipment.delivery)) / 60_000);
  const main = [...analysis.cargoExcursions].sort((a, b) => b.degreeHours - a.degreeHours)[0];

  const headline = t.headline[side][verdict](t.legWhere[analysis.mainLegId ?? ''] ?? '', lateBy);
  const lastAlert = now === null ? undefined : feed.events.findLast((e) => e.alert && e.at <= now);
  const days = Math.ceil((trip[1] - trip[0]) / DAY);
  const leg = input.legs.find((l) => now !== null && now < l.end) ?? input.legs.at(-1)!;

  const totals = input.legs.map((leg) => ({
    leg,
    degreeHours: analysis.cargoExcursions.flatMap((e) => e.shares).reduce((n, s) => n + (s.legId === leg.id ? s.degreeHours : 0), 0),
  }));
  const most = Math.max(...totals.map((x) => x.degreeHours), 1e-9);

  function show(next: Domain | null, number: number | null) {
    setZoom(next);
    setSelected(number);
    if (next && chart.current && chart.current.getBoundingClientRect().top < 0) {
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      chart.current.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
    }
  }
  function open(number: number) {
    const { finding } = pins[number - 1]!;
    if (selected === number) show(null, null);
    else show(around(shipment, finding.start, finding.end), number);
  }

  const visible = input.cargo.filter((r) => r.t >= domain[0] && r.t <= domain[1]);
  const every = Math.max(1, Math.ceil(visible.length / 48));
  const rows = visible.filter((_, i) => i % every === 0);
  const containerAt = new Map(input.container.map((r) => [r.t, r.c]));

  const list = (items: typeof pins, empty: string) =>
    items.length === 0 ? (
      <p className="empty">{empty}</p>
    ) : (
      <ul className="findings">
        {items.map((p) => (
          <FindingRow key={`${caseId}${p.number}`} finding={p.finding} number={p.number} side={side} open={selected === p.number} onOpen={() => open(p.number)} t={t} f={f} />
        ))}
      </ul>
    );

  const sections = [
    <section key="against">
      <h2>{t.against[side]}</h2>
      {list(against, t.nothingAgainst)}
    </section>,
    <section key="supports">
      <h2>{t.supports[side]}</h2>
      {list(supports, t.nothingSupports)}
    </section>,
  ];

  return (
    <div className="page">
      <header>
        <span className="brand">
          <Logo />
          Reefer Witness
        </span>
        <div className="langs" role="group" aria-label={t.language}>
          {(['en', 'es'] as const).map((l) => (
            <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => setView((v) => ({ ...v, lang: l }))}>
              {l === 'en' ? 'English' : 'Español'}
            </button>
          ))}
        </div>
      </header>

      <nav className="cases" aria-label={t.chooseCase}>
        {demoCases.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={c.id === caseId}
            onClick={() => {
              setView((v) => ({ ...v, caseId: c.id }));
              setZoom(null);
              setSelected(null);
              exit();
            }}
          >
            <Spark readings={c.input.cargo} maxGapMin={c.input.thresholds.maxGapMin} />
            <span>{t.caseTitles[c.id]}</span>
          </button>
        ))}
      </nav>

      <main>
        <div className="verdict">
          <div aria-live="polite">
            {now === null ? (
              <>
                <h1>{headline}</h1>
                <p>{t.route} {main ? t.facts(f.hours(main.minutes), f.temp(main.peakC)) : verdict === 'late' ? t.lateFacts(lateBy) : t.noFacts}</p>
              </>
            ) : (
              <>
                <h1>{lastAlert ? eventText(lastAlert, t, f).title : t.quiet}</h1>
                <p>{t.dayOf(f.number(Math.min(days, Math.floor((now - trip[0]) / DAY) + 1)), f.number(days), t.legs[leg.id] ?? leg.name)}</p>
              </>
            )}
          </div>
          {now === null && <fieldset className="switch">
            <legend>{t.sideLabel}</legend>
            <div>
              {(['exporter', 'carrier'] as const).map((s) => (
                <label key={s}>
                  <input type="radio" name="side" checked={side === s} onChange={() => setView((v) => ({ ...v, side: s }))} />
                  <span>{t.sides[s]}</span>
                </label>
              ))}
            </div>
          </fieldset>}
        </div>

        <section className="chart" ref={chart} aria-label={t.strip}>
          <div className="chart-head">
            <span className="key cargo-key">{t.cargo}</span>
            <span className="key container-key">{t.container}</span>
            <span className="key allowed-key">{t.allowed}</span>
            <button type="button" className="whole" disabled={!zoom || now !== null} onClick={() => show(null, null)}>{t.wholeTrip}</button>
          </div>
          <div className="replay">
            <button type="button" className="solid" onClick={() => { if (playing) return pause(); show(null, null); play(); }}>
              <svg viewBox="0 0 12 12" aria-hidden="true"><path d={playing ? 'M2 1h3v10H2zM7 1h3v10H7z' : 'M2 1l9 5-9 5z'} /></svg>
              {playing ? t.pause : now === null || now >= trip[1] ? t.replay : t.resume}
            </button>
            {now !== null && (
              <>
                <input
                  type="range"
                  aria-label={t.tripTime}
                  aria-valuetext={f.moment(now)}
                  min={trip[0]}
                  max={trip[1]}
                  step={HOUR}
                  value={now}
                  onChange={(e) => seek(Number(e.target.value))}
                />
                <output>{f.moment(now)}</output>
                <button type="button" className="outline" onClick={exit}>{t.seeAnalysis}</button>
              </>
            )}
          </div>
          <Strip key={caseId} live={live} shipment={shipment} domain={domain} pins={now === null ? pins : []} selected={selected} onSelect={open} t={t} f={f} />
          <p className="chart-note">{t.ignored(f.hours(input.thresholds.minExcursionMin))} {t.utc}.</p>
        </section>

        {now !== null ? (
          <LivePanel feed={feed} now={now} t={t} f={f} />
        ) : (
          <>
        <div className="columns">
          <div className="reading">
            {side === 'exporter' && (against.length === 0 || verdict === 'late') ? sections.reverse() : sections}
            <section>
              <h2>{t.deadlines}</h2>
              <dl>
                <dt>{t.visible}</dt>
                <dd>{f.longDay(Date.parse(deadlines.visible))}</dd>
                <dt>{t.hidden}</dt>
                <dd>{f.longDay(Date.parse(deadlines.hidden))}</dd>
              </dl>
              <p className="help">{t.deadlineNote(f.day(shipment.delivery))}</p>
            </section>
          </div>
          <aside>
            <section>
              <h2>{t.custody}</h2>
              <p className="help">{t.custodyHelp}</p>
              <ul className="legs">
                {totals.map(({ leg, degreeHours }) => {
                  const target = around(shipment, leg.start, leg.end);
                  const on = selected === null && zoom !== null && zoom[0] === target[0] && zoom[1] === target[1];
                  return (
                    <li key={leg.id}>
                      <button type="button" aria-pressed={on} onClick={() => show(on ? null : target, null)}>
                        <span className="leg-title">{t.legs[leg.id] ?? leg.name}</span>
                        <span className={`holder ${leg.custodian}`}>{t.custodian[leg.custodian]}</span>
                        <span className="bar"><i style={{ width: `${(degreeHours / most) * 100}%` }} /></span>
                        <span className="amount">{f.number(degreeHours)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <p className="unit">{t.degreeHours}</p>
            </section>
          </aside>
        </div>
        <Seal key={caseId} feed={feed} t={t} f={f} />
        <details className="table">
          <summary>{t.readings}</summary>
          <p className="help">{t.readingsNote(rows.length, visible.length)}</p>
          <div className="scroll" tabIndex={0} role="region" aria-label={t.readings}>
            <table>
              <thead>
                <tr><th scope="col">{t.time}</th><th scope="col">{t.cargo}</th><th scope="col">{t.container}</th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.t}>
                    <th scope="row">{f.moment(r.t)}</th>
                    <td>{f.temp(r.c)}</td>
                    <td>{containerAt.has(r.t) ? f.temp(containerAt.get(r.t)!) : t.noData}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
          </>
        )}
      </main>
      <footer>{t.footer}</footer>
    </div>
  );
}
