import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { localDay, passedDeadlines } from '../engine/index.ts';
import type { Finding } from '../engine/index.ts';
import { TechnicalAudit } from './Audit.tsx';
import type { DemoCase } from './cases.ts';
import { feedOf } from './feed.ts';
import { eventText, LivePanel, Seal } from './Live.tsx';
import type { OwnTexts } from './ownText.ts';
import { Identity, PapersReport } from './PapersView.tsx';
import { Amount, Notice, Pulp } from './Claim.tsx';
import { claimTexts } from './claimText.ts';
import { cargoName } from './products.ts';
import { Metrics } from './KeyFigures.tsx';
import { Legend, nearest, Strip } from './Strip.tsx';
import type { Domain, LiveView } from './Strip.tsx';
import type { Formatters, Side, Texts } from './text.ts';
import { verdictOf } from './verdict.ts';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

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

export function wording({ code, data }: Finding, side: Side, t: Texts, f: Formatters) {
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

export function SideSwitch({ side, onSide, t }: { side: Side; onSide: (side: Side) => void; t: Texts }) {
  return (
    <fieldset className="switch">
      <legend>{t.sideLabel}</legend>
      <div>
        {(['exporter', 'carrier'] as const).map((s) => (
          <label key={s}>
            <input type="radio" name="side" checked={side === s} onChange={() => onSide(s)} />
            <span>{t.sides[s]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface Props {
  shipment: DemoCase;
  sample: boolean;
  side: Side;
  onSide: (side: Side) => void;
  t: Texts;
  o: OwnTexts;
  f: Formatters;
  /** Opened from a link: shows the evidence, not the exporter's own assessment. */
  shared?: { title: string; intro: string };
  /** Takes the place of the simulated seal in a person's own case. */
  children?: ReactNode;
}

/** The analysis of one shipment. Give it a new key per shipment so that zoom and replay start over. */
export function ShipmentView({ shipment, sample, side, onSide, t, o, f, shared, children }: Props) {
  const codes = shipment.analysis.findings.map((x) => x.code);
  const [selected, setSelected] = useState<number | null>(null);
  const [zoom, setZoom] = useState<Domain | null>(null);
  const chart = useRef<HTMLElement>(null);
  const { analysis, input, deadlines } = shipment;
  const trip = wholeTrip(shipment);
  const domain = zoom ?? trip;
  // Only the samples have simulated connections to replay.
  const feed = useMemo(() => (sample ? feedOf(shipment) : null), [sample, shipment]);
  const { now, playing, play, pause, seek, exit } = useReplay(trip);
  const live = useMemo<LiveView | null>(() => {
    if (now === null || !feed) return null;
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

  const pins = shared ? [] : analysis.findings.map((finding, i) => ({ finding, number: i + 1, label: wording(finding, side, t, f).title }));
  const against = pins.filter((p) => p.finding.side === 'against');
  const supports = pins.filter((p) => p.finding.side === 'supports');
  const verdict = verdictOf(analysis);
  const delivery = analysis.findings.find((x) => x.code === 'DELIVERED_LATE') ?? analysis.findings.find((x) => x.code === 'TRANSIT_EXCEEDED');
  const lateBy = f.days(Number(delivery?.data.minutes ?? 0));
  const main = [...analysis.cargoExcursions].sort((a, b) => b.degreeHours - a.degreeHours)[0];

  const headline = t.headline[side][verdict](t.legWhere[analysis.mainLegId ?? ''] ?? '', lateBy);
  const lastAlert = now === null ? undefined : feed?.events.findLast((e) => e.alert && e.at <= now);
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

  const passed = passedDeadlines(deadlines, localDay());
  const due = (kind: keyof typeof passed) => <dd>{passed[kind] && <span className="tag">{t.expired}</span>} {f.longDay(Date.parse(deadlines[kind]))}</dd>;

  const visible = input.cargo.filter((r) => r.t >= domain[0] && r.t <= domain[1]);
  const every = Math.max(1, Math.ceil(visible.length / 48));
  const rows = visible.filter((_, i) => i % every === 0);
  // The two devices rarely record at the same minute.
  const containerAt = (time: number) => {
    const reading = nearest(input.container, time);
    return reading && Math.abs(reading.t - time) <= 15 * 60_000 ? f.temp(reading.c) : t.noData;
  };

  const list = (items: typeof pins, empty = '') =>
    items.length === 0 ? (
      <p className="empty">{empty}</p>
    ) : (
      <ul className="findings">
        {items.map((p) => (
          <FindingRow key={p.number} finding={p.finding} number={p.number} side={side} open={selected === p.number} onOpen={() => open(p.number)} t={t} f={f} />
        ))}
      </ul>
    );

  const sections = [
    // Without anything to list, the heading alone would read as a problem.
    against.length > 0 && <section key="against">
      <h2>{t.against[side]}</h2>
      {list(against)}
    </section>,
    <section key="supports">
      <h2>{t.supports[side]}</h2>
      {list(supports, t.nothingSupports)}
    </section>,
  ];

  return (
    <>
      <div className="verdict">
        <div aria-live="polite">
          {now === null ? (
            <>
              <h1>{shared?.title ?? headline}</h1>
              {shared && <p>{shared.intro}</p>}
              <p>{t.route} {main ? t.facts(f.hours(main.minutes), f.temp(main.peakC)) : verdict === 'late' ? t.lateFacts(lateBy) : t.noFacts}</p>
            </>
          ) : (
            <>
              <h1>{lastAlert ? eventText(lastAlert, t, f).title : t.quiet}</h1>
              <p>{t.dayOf(f.number(Math.min(days, Math.floor((now - trip[0]) / DAY) + 1)), f.number(days), t.legs[leg.id] ?? leg.name)}</p>
            </>
          )}
        </div>
        {now === null && !shared && <SideSwitch side={side} onSide={onSide} t={t} />}
      </div>

      <div className="stage">
      <section className="chart" ref={chart} aria-label={t.strip}>
        <Identity papers={shipment.papers} cargo={cargoName(shipment.cargo, f.lang)} route={shipment.route} codes={codes} sample={sample} shared={!!shared} o={o}>
          {now === null && <button type="button" className="outline print" onClick={() => window.print()}>{t.print}</button>}
        </Identity>
        <div className="chart-tools">
        {feed && <div className="replay">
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
        </div>}
        <div className="chart-head">
          <Legend shipment={shipment} t={t} f={f} />
          <button type="button" className="whole" disabled={!zoom || now !== null} onClick={() => show(null, null)}>{t.wholeTrip}</button>
        </div>
        </div>
        {now === null && <Metrics shipment={shipment} t={t} f={f} />}
        <Strip live={live} shipment={shipment} domain={domain} pins={now === null ? pins : []} selected={selected} onSelect={open} t={t} f={f} />
        <p className="chart-note">{sample && `${t.source[input.thresholds.frozen ? 'frozen' : 'chilled']}. `}{t.ignored(f.hours(input.thresholds.minExcursionMin))} {t.utc}.</p>
      </section>

      {now !== null && feed ? (
        <LivePanel feed={feed} now={now} t={t} f={f} />
      ) : (
      <div className="columns">
        <div className="reading">
          {shared ? null : side === 'exporter' && (against.length === 0 || verdict === 'late') ? sections.reverse() : sections}
          <section>
            <h2>{t.deadlines}</h2>
            <dl>
              <dt>{t.visible}</dt>
              {due('visible')}
              <dt>{t.hidden}</dt>
              {due('hidden')}
              {delivery && <><dt>{t.delayed}</dt>{due('delay')}</>}
            </dl>
            <p className="help">{t.deadlineNote(f.day(Date.parse(shipment.deliveryDay)))}{delivery && ` ${t.delayNote}`}</p>
            {side === 'exporter' && !shared && <a className="outline to-notice" href="#notice">{claimTexts[f.lang].noticeLink}</a>}
          </section>
        </div>
        <aside>
          <section>
            <h2>{t.custody}</h2>
            <p className="help on-screen">{t.custodyHelp}</p>
            <p className="legs-head" aria-hidden="true"><span>{t.stage}</span><span>{t.heldBy}</span><span>{t.degreeHours}</span></p>
            <ul className="legs">
              {totals.map(({ leg, degreeHours }) => {
                const target = around(shipment, leg.start, leg.end);
                const on = selected === null && zoom !== null && zoom[0] === target[0] && zoom[1] === target[1];
                return (
                  <li key={leg.id}>
                    <button type="button" aria-pressed={on} onClick={() => show(on ? null : target, null)}>
                      <span className="leg-title">{t.legs[leg.id] ?? leg.name}</span>
                      <span className={`holder ${leg.custodian}`}>{t.custodian[leg.custodian]}</span>
                      <span className="amount">{f.number(degreeHours)}<span className="sr"> {t.degreeHours}</span></span>
                      {degreeHours > 0 && <span className="bar"><i style={{ width: `${(degreeHours / most) * 100}%` }} /></span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </aside>
      </div>
      )}
      </div>

      {(now === null || !feed) && (
        <>
      <PapersReport papers={shipment.papers} product={shipment.cargo.product} codes={codes} problems={shipment.paperProblems} shared={!!shared} o={o} f={f} />
      {/* Stays mounted, so reading the evidence as the carrier does not clear what the person wrote. */}
      {!shared && (
        <div hidden={side !== 'exporter'}>
          <Notice shipment={shipment} f={f} />
          <Pulp shipment={shipment} f={f} />
          <Amount shipment={shipment} f={f} />
        </div>
      )}
      {!shared && side === 'carrier' && <TechnicalAudit shipment={shipment} f={f} />}
      {feed ? <Seal feed={feed} t={t} f={f} /> : children}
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
                  <td>{containerAt(r.t)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
        </>
      )}
    </>
  );
}
