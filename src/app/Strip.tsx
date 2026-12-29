import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { flushSync } from 'react-dom';
import { findExcursions } from '../engine/index.ts';
import type { Finding, Reading } from '../engine/index.ts';
import type { DemoCase } from './cases.ts';
import { defrostsOf } from './metrics.ts';
import type { Formatters, Texts } from './text.ts';

export type Domain = readonly [number, number];
const HOUR = 3_600_000;
const NONE: Reading[] = [];
export const M = { bottom: 58, left: 46, right: 44 };
/** Two rows of terminal moves above the custody bar. */
const MOVES = 34;
/** Height of the custody bar. */
const BAR = 28;
/** The chart is drawn again at this width for paper, so that its text stays readable. */
const PAPER = 720;

/** Moves the visible window smoothly, unless the person prefers less motion. */
function useAnimatedDomain(target: Domain): Domain {
  const [shown, setShown] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    const from = current.current;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (from[0] === target[0] && from[1] === target[1]) return;
    let frame = 0;
    let began: number | null = null;
    const step = (now: number) => {
      began ??= now;
      const k = still ? 1 : Math.min(1, (now - began) / 480);
      const e = 1 - (1 - k) ** 3;
      current.current = [from[0] + (target[0] - from[0]) * e, from[1] + (target[1] - from[1]) * e];
      setShown(current.current);
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target[0], target[1]]);
  return shown;
}

export function nearest(readings: Reading[], t: number): Reading | undefined {
  let lo = 0;
  let hi = readings.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (readings[mid]!.t < t) lo = mid + 1;
    else hi = mid;
  }
  const after = readings[lo];
  const before = readings[lo - 1];
  return before && after && t - before.t < after.t - t ? before : after;
}

function linePath(readings: Reading[], x: (t: number) => number, y: (c: number) => number, maxGapMs: number): string {
  let d = '';
  readings.forEach((r, i) => {
    const before = readings[i - 1];
    const joined = before && r.t - before.t <= maxGapMs;
    d += `${joined ? 'L' : 'M'}${x(r.t).toFixed(1)} ${y(r.c).toFixed(1)}`;
  });
  return d;
}

/** Moves markers apart so that each one can be read and touched. */
function spread(wanted: number[], gap: number, min: number, max: number): number[] {
  const order = wanted.map((_, i) => i).sort((a, b) => wanted[a]! - wanted[b]!);
  const placed = wanted.map((w) => Math.min(Math.max(w, min), max));
  order.forEach((i, n) => {
    if (n > 0) placed[i] = Math.max(placed[i]!, placed[order[n - 1]!]! + gap);
  });
  let limit = max;
  for (const i of [...order].reverse()) {
    placed[i] = Math.min(placed[i]!, limit);
    limit = placed[i]! - gap;
  }
  return placed;
}

function dayTicks([from, to]: Domain, width: number): number[] {
  const room = Math.max(2, Math.floor(width / 92));
  const step = [6, 12, 24, 48, 72, 96, 120, 168, 240].find((h) => (to - from) / (h * HOUR) <= room) ?? 336;
  const size = step * HOUR;
  const ticks: number[] = [];
  for (let t = Math.ceil(from / size) * size; t <= to; t += size) ticks.push(t);
  return ticks;
}

/** During a replay the chart knows only what has arrived so far. */
export interface LiveView {
  now: number;
  cargo: Reading[];
  container: Reading[];
  storedFrom: number | null;
}

export function Legend({ shipment: { input, supply }, t, f }: { shipment: DemoCase; t: Texts; f: Formatters }) {
  const { setpointC, toleranceC, frozen } = input.thresholds;
  const defrosts = useMemo(() => defrostsOf(input), [input]);
  const range = f.range(frozen ? null : setpointC - toleranceC, setpointC + toleranceC);
  return (
    <>
      <span className="key cargo-key">{t.cargo}</span>
      {supply.length > 0 && <span className="key supply-key">{t.supply}</span>}
      {input.container.length > 0 && <span className="key container-key">{t.container}</span>}
      <span className="key allowed-key">{t.setpoint}: {toleranceC > 0 && `${f.temp(setpointC)} / `}{range}</span>
      {defrosts.length > 0 && <span className="key defrost-key">{t.defrost}</span>}
    </>
  );
}

interface Props {
  live: LiveView | null;
  shipment: DemoCase;
  domain: Domain;
  pins: { finding: Finding; number: number; label: string }[];
  selected: number | null;
  onSelect: (index: number) => void;
  t: Texts;
  f: Formatters;
}

export function Strip({ live, shipment, domain, pins, selected, onSelect, t, f }: Props) {
  const { input, analysis } = shipment;
  const { thresholds: th, legs } = input;
  const cargo = live?.cargo ?? input.cargo;
  const container = live?.container ?? input.container;
  const supply = live ? NONE : shipment.supply;
  const defrosts = useMemo(() => defrostsOf({ container, thresholds: th }), [container, th]);
  const excursions = live ? findExcursions(cargo, legs, th) : analysis.cargoExcursions;
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [screen, setScreen] = useState(() => window.innerHeight);
  const [cursor, setCursor] = useState<number | null>(null);
  const id = useId();
  const shown = useAnimatedDomain(domain);

  useLayoutEffect(() => {
    const el = box.current!;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    setWidth(el.clientWidth);
    const toPaper = () => flushSync(() => setWidth(PAPER));
    const toScreen = () => setWidth(el.clientWidth);
    addEventListener('beforeprint', toPaper);
    addEventListener('afterprint', toScreen);
    return () => {
      observer.disconnect();
      removeEventListener('beforeprint', toPaper);
      removeEventListener('afterprint', toScreen);
    };
  }, []);
  useEffect(() => {
    // Phones resize the window as their address bar hides; small changes are not worth a redraw.
    const follow = () => setScreen((old) => (Math.abs(window.innerHeight - old) > 120 ? window.innerHeight : old));
    addEventListener('resize', follow);
    return () => removeEventListener('resize', follow);
  }, []);
  useEffect(() => setCursor(null), [shipment]);

  const up = shipment.milestones.length > 0 ? MOVES : 0;
  // The name of the last stage may need the margin.
  const right = up > 0 ? M.right : 14;
  const top = 66 + up;
  // Leaves room for the headline, so the whole chart fits on the first screen.
  const height = up + (width < 600 ? 350 : Math.round(Math.min(680, Math.max(350, screen * 0.42))));
  const plot = { w: Math.max(0, width - M.left - right), h: height - top - M.bottom };
  const [yMin, yMax] = useMemo(() => {
    // A loop, because a long file has too many readings to spread into Math.max.
    let min = th.setpointC - th.toleranceC - 0.5;
    let max = -Infinity;
    for (const { c } of [...input.cargo, ...input.container, ...shipment.supply]) {
      min = Math.min(min, c);
      max = Math.max(max, c);
    }
    return [Math.floor(min), Math.ceil(max + 0.4)];
  }, [input, th, shipment.supply]);
  const x = (time: number) => M.left + ((time - shown[0]) / (shown[1] - shown[0])) * plot.w;
  /** Edges between stages fall on whole pixels, so that the bar, the marks and the dotted lines meet. */
  const edge = (time: number) => Math.round(x(time)) + 0.5;
  const y = (c: number) => top + ((yMax - c) / (yMax - yMin)) * plot.h;
  const gapMs = th.maxGapMin * 60_000;
  const high = th.setpointC + th.toleranceC;
  // Frozen cargo has no lower limit.
  const low = th.frozen ? yMin : th.setpointC - th.toleranceC;
  const ticks = dayTicks(shown, plot.w);

  const late = analysis.findings.some((finding) => finding.code === 'DELIVERED_LATE');
  const plannedX = late && input.plannedDelivery !== undefined && (!live || live.now >= input.plannedDelivery) ? x(input.plannedDelivery) : null;

  const at = cursor === null ? undefined : nearest(cargo, cursor);
  const near = (r: Reading | undefined) => (r && cursor !== null && Math.abs(r.t - cursor) <= gapMs ? r : undefined);
  const cargoAt = near(at);
  const containerAt = near(cursor === null ? undefined : nearest(container, cursor));
  const supplyAt = near(cursor === null ? undefined : nearest(supply, cursor));
  const inDefrost = cursor !== null && defrosts.some((d) => cursor >= d.start && cursor <= d.end);
  const cursorX = cursor === null ? 0 : x(cursor);
  const cursorLeg = cursor === null ? undefined : legs.find((l) => cursor >= l.start && cursor < l.end) ?? legs.at(-1);

  function point(e: PointerEvent<SVGSVGElement>) {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    if (px < M.left || px > width - right) return setCursor(null);
    const time = shown[0] + ((px - M.left) / plot.w) * (shown[1] - shown[0]);
    setCursor(Math.round(time / (HOUR / 2)) * (HOUR / 2));
  }
  function key(e: KeyboardEvent) {
    if (e.key === 'Escape') return setCursor(null);
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const step = (e.shiftKey ? 6 : 1) * (HOUR / 2) * (e.key === 'ArrowLeft' ? -1 : 1);
    const from = cursor ?? (domain[0] + domain[1]) / 2;
    setCursor(Math.min(domain[1], Math.max(domain[0], Math.round((from + step) / (HOUR / 2)) * (HOUR / 2))));
  }

  const middles = pins.map(({ finding, number }) => ({ number, middle: x((finding.start + finding.end) / 2) }));
  const inView = middles.filter(({ middle }) => middle >= M.left - 1 && middle <= M.left + plot.w + 1);
  const spots = spread(inView.map((p) => p.middle), 30, M.left + 13, M.left + plot.w - 13);
  const pinAt = new Map(inView.map((p, i) => [p.number, spots[i]!]));

  const active = pins.find((p) => p.number === selected)?.finding;
  const summary = analysis.cargoExcursions.map((e) => `${f.moment(e.start)} – ${f.moment(e.end)}: ${f.temp(e.peakC)}`).join('. ');

  return (
    <div className="strip" ref={box}>
      {width > 0 && (
        <>
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            tabIndex={0}
            role="img"
            aria-label={`${t.strip}. ${summary} ${t.stripHelp}`}
            onPointerMove={point}
            onPointerDown={point}
            onPointerLeave={(e) => e.pointerType === 'mouse' && setCursor(null)}
            onKeyDown={key}
            onBlur={() => setCursor(null)}
          >
            <defs>
              <clipPath id={`${id}plot`}>
                <rect x={M.left} y={0} width={plot.w} height={height} />
                {/* Names above the bar may use the margins. */}
                <rect x={0} y={0} width={width} height={up} />
              </clipPath>
              <pattern id={`${id}hatch`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="7" className="hatch" />
              </pattern>
            </defs>

            <rect x={M.left} y={y(high)} width={plot.w} height={y(low) - y(high)} className="allowed" />
            {Array.from({ length: yMax - yMin + 1 }, (_, i) => yMin + i)
              .filter((c) => c % 2 === 0)
              .map((c) => (
                <g key={c}>
                  <line x1={M.left} x2={M.left + plot.w} y1={y(c)} y2={y(c)} className="grid" />
                  <text x={M.left - 9} y={y(c) + 4} textAnchor="end" className="tick">
                    {String(c).replace('-', '−')}°
                  </text>
                </g>
              ))}

            <g clipPath={`url(#${id}plot)`}>
              {active && (
                <rect x={x(active.start) - 3} width={Math.max(6, x(active.end) - x(active.start) + 6)} y={top} height={plot.h} className="focus-band" />
              )}
              {live && live.storedFrom !== null && (
                <rect x={x(live.storedFrom)} width={Math.max(0, x(live.now) - x(live.storedFrom))} y={top} height={plot.h} fill={`url(#${id}hatch)`} />
              )}
              {(live ? [] : analysis.cargoGaps).map((g) => {
                const w = x(g.end) - x(g.start);
                return (
                  <g key={g.start}>
                    <rect x={x(g.start)} width={w} y={top} height={plot.h} fill={`url(#${id}hatch)`} />
                    {w > 62 && (
                      <text x={x(g.start) + w / 2} y={top + 20} textAnchor="middle" className="note halo">
                        {t.noData}
                      </text>
                    )}
                  </g>
                );
              })}
              {excursions.map((e) => {
                const run = cargo.filter((r) => r.t >= e.start && r.t <= e.end);
                const limit = y(e.kind === 'warm' ? high : low).toFixed(1);
                return (
                  <path
                    key={`${e.kind}${e.start}`}
                    className="excess"
                    d={`M${x(e.start).toFixed(1)} ${limit}${linePath(run, x, y, Infinity).replace('M', 'L')}L${x(e.end).toFixed(1)} ${limit}Z`}
                  />
                );
              })}
              {legs.slice(1).map((l) => (
                <line key={l.id} x1={edge(l.start)} x2={edge(l.start)} y1={up + BAR} y2={top + plot.h} className="handover" />
              ))}
              {plannedX !== null && (
                <g>
                  <rect x={plannedX} width={Math.max(0, x(live ? Math.min(live.now, shipment.delivery) : shipment.delivery) - plannedX)} y={top} height={plot.h} className="excess" />
                  <line x1={plannedX} x2={plannedX} y1={top} y2={top + plot.h} className="planned" />
                  <text x={plannedX - 9} y={top + 20} textAnchor="end" className="note halo">{t.planned}</text>
                </g>
              )}
              {defrosts.map((d) => (
                <line key={d.start} x1={x((d.start + d.end) / 2)} x2={x((d.start + d.end) / 2)} y1={top + plot.h - 7} y2={top + plot.h} className="defrost-mark" />
              ))}
              <line x1={M.left} x2={M.left + plot.w} y1={y(th.setpointC)} y2={y(th.setpointC)} className="setpoint" />
              <path d={linePath(supply, x, y, gapMs)} className="line supply-line" />
              <path d={linePath(container, x, y, gapMs)} className="line container-line" />
              <path d={linePath(cargo, x, y, gapMs)} className="line cargo-line" />
              {live && <line x1={x(live.now)} x2={x(live.now)} y1={top - 34} y2={top + plot.h} className="now" />}

              {legs.map((l) => {
                const x0 = Math.max(M.left, edge(l.start));
                const x1 = Math.min(M.left + plot.w, edge(l.end));
                const w = x1 - x0;
                if (w <= 0) return null;
                const label = t.legs[l.id] ?? l.name;
                const fitting = [label, t.legShort[l.id]].find((name) => name && w > name.length * 6.5 + 4);
                return (
                  <g key={l.id}>
                    <title>{`${label}: ${t.custodian[l.custodian]}`}</title>
                    <rect x={x0 + 1} y={up} width={Math.max(0, w - 2)} height={BAR} className={`leg ${l.custodian}`} />
                    {fitting && (
                      <text x={x0 + w / 2} y={up + 18.5} textAnchor="middle" className={`leg-name ${l.custodian}`}>
                        {fitting}
                      </text>
                    )}
                    {/* The road takes hours in a trip of weeks: its name goes above the bar, away from the port. */}
                    {!fitting && l.id === 'transit' && <text x={x1 - 5} y={27} textAnchor="end" className="move-name">{t.legShort[l.id]}</text>}
                    {!fitting && l.id === 'inland' && <text x={x0 + 5} y={27} className="move-name">{t.legShort[l.id]}</text>}
                  </g>
                );
              })}
              {shipment.milestones.map(({ id: move, t: time }, i) => {
                const px = edge(time);
                const name = t.milestones[move];
                // The first and the last use the upper row, so that neighbours never share one.
                const row = i === 0 || i === shipment.milestones.length - 1 ? 11 : 27;
                const wide = 5 + name.length * 6.8;
                const next = shipment.milestones[i + 1];
                // On the right of its mark, unless it would cross the next one and there is room on the left.
                const left = px + wide <= Math.min(M.left + plot.w, next ? x(next.t) : Infinity) || px - wide < M.left;
                return (
                  <g key={move}>
                    <title>{`${name}: ${f.moment(time)} UTC`}</title>
                    <line x1={px} x2={px} y1={row - 9} y2={up + BAR} className="move" />
                    <text x={left ? px + 5 : px - 5} y={row} textAnchor={left ? 'start' : 'end'} className="move-name">{name}</text>
                  </g>
                );
              })}
            </g>

            {ticks.map((time) => {
              const px = x(time);
              if (px < M.left + 16 || px > M.left + plot.w - 16) return null;
              return (
                <g key={time}>
                  <line x1={px} x2={px} y1={top + plot.h} y2={top + plot.h + 5} className="axis" />
                  <text x={px} y={top + plot.h + 19} textAnchor="middle" className="tick">{f.day(time)}</text>
                  <text x={px} y={top + plot.h + 33} textAnchor="middle" className="tick clock-tick">{f.clock(time)}</text>
                </g>
              );
            })}
            <line x1={M.left} x2={M.left + plot.w} y1={top + plot.h} y2={top + plot.h} className="axis" />
            <text x={M.left + plot.w / 2} y={height - 6} textAnchor="middle" className="tick">{t.time}</text>

            {cursor !== null && (
              <g pointerEvents="none">
                <line x1={cursorX} x2={cursorX} y1={top - 34} y2={top + plot.h} className="cursor" />
                {containerAt && <circle cx={cursorX} cy={y(containerAt.c)} r={4.5} className="dot container-dot" />}
                {cargoAt && <circle cx={cursorX} cy={y(cargoAt.c)} r={4.5} className="dot cargo-dot" />}
              </g>
            )}
          </svg>

          {pins.map(({ finding, number, label }) => {
            const left = pinAt.get(number);
            if (left === undefined) return null;
            return (
              <button
                key={number}
                type="button"
                className={`pin ${finding.side}`}
                // Shares of the chart, so that they stay in place when paper shrinks it.
                style={{ left: `${(left / width) * 100}%`, top: `${((47 + up) / height) * 100}%` }}
                aria-pressed={selected === number}
                aria-label={`${number}. ${label}`}
                title={label}
                onClick={() => onSelect(number)}
              >
                {number}
              </button>
            );
          })}

          {cursor !== null && (
            <div className="tip" role="status" style={{ top: top + 8, ...(cursorX > width / 2 ? { right: width - cursorX + 14 } : { left: cursorX + 14 }) }}>
              <strong>{f.moment(cursor)}</strong>
              <span className="tip-leg">
                {cursorLeg && `${t.legs[cursorLeg.id] ?? cursorLeg.name}, ${t.custodian[cursorLeg.custodian].toLowerCase()}`}
              </span>
              <span className="key cargo-key">{t.cargo}</span>
              <b>{cargoAt ? f.temp(cargoAt.c) : t.noData}</b>
              {supply.length > 0 && <><span className="key supply-key">{t.supply}</span><b>{supplyAt ? f.temp(supplyAt.c) : t.noData}</b></>}
              <span className="key container-key">{t.container}</span>
              <b>{containerAt ? f.temp(containerAt.c) : t.noData}</b>
              {inDefrost && <span className="tip-leg">{t.defrost}</span>}
            </div>
          )}
        </>
      )}
    </div>
  );
}
