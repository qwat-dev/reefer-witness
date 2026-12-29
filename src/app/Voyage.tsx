/** The trip at the foot of the chart of the front page: a truck, a crane, a ship and another truck move the container along its dates. */
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { DemoCase } from './cases.ts';
import { homeTexts } from './homeText.ts';
import { metricsOf } from './metrics.ts';
import { M, nearest } from './Strip.tsx';
import type { Formatters } from './text.ts';

const DAY = 86_400_000;
/** Seconds that each leg lasts on screen. The road takes a day and the sea four weeks, so they do not share a clock. */
const SECONDS: Record<string, number> = { transit: 3, port: 5, sea: 11, arrival: 4, inland: 3 };
/** The trip slows down while the cargo is out of range. */
const SLOW = 0.55;
const HEIGHT = 84;
const WATER = 74;
/** Heights over the water, in the units of the drawings: the floor of a truck, our place on the ship and the arm of the crane. */
const TRUCK = -17;
const SLOT = -45;
const ARM = -92;
/** Colours of the containers on deck, by column from the stern. The gap at the top of the fourth is ours. */
const STACKS = ['bcba', 'abca', 'cabc', 'bac', 'acbb', 'cbab', 'bca'];

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Progress of a step that takes part of a leg. */
const part = (k: number, from: number, to: number) => { const p = Math.min(1, Math.max(0, (k - from) / (to - from))); return p * p * (3 - 2 * p); };

const Ship = () => (
  <>
    <path className="house" d="M-84 -14v-46h7v-9h13v9h8v46z" />
    <path className="glass" d="M-80 -54h20v5h-20z" />
    {STACKS.map((stack, i) => [...stack].map((colour, k) => <rect key={`${i}-${k}`} className={`box ${colour}`} x={-50 + i * 18.5} y={-25 - k * 10.5} width="17" height="9.5" />))}
    <path className="hull" d="M-95 -15H82L104 -21 92 4Q88 13 76 13H-82Q-91 13 -93 3z" />
    <path className="stripe" d="M-93.500 3H92.500" />
  </>
);
const Truck = () => (
  <>
    <path className="hull" d="M-29 -17H27V-13H-29z" />
    <path className="cab" d="M29 -11V-37H42L49 -26 53 -23V-11z" />
    <path className="window" d="M39 -34H41L46 -26H39z" />
    {[-21, -11, 20, 45].map((x) => <circle key={x} className="hull" cx={x} cy="-13.500" r="4.500" />)}
  </>
);
const Quay = () => (
  <>
    <path className="quay" d="M-400 0V-9H54V0z" />
    <path className="crane" d={`M-14 -9V${ARM}M14 -9V${ARM}M-14 -50H14M-40 ${ARM}H190M0 ${ARM}V-108L190 ${ARM}M0 -108L-40 ${ARM}`} />
  </>
);

export function Voyage({ shipment, f, children }: { shipment: DemoCase; f: Formatters; children: ReactNode }) {
  const v = homeTexts[f.lang].voyage;
  const { legs, cargo, thresholds } = shipment.input;
  const { cargoExcursions, cargoGaps } = shipment.analysis;
  const start = legs[0]!.start;
  const end = legs.at(-1)!.end;
  const scene = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1100);
  const [now, setNow] = useState(() => (still() ? (cargoExcursions[0]!.start + cargoExcursions[0]!.end) / 2 : start));
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const size = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));
    size.observe(scene.current!);
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry!.isIntersecting) return;
      if (!still()) setPlaying(true);
      seen.disconnect();
    }, { threshold: 1 });
    seen.observe(scene.current!);
    return () => { size.disconnect(); seen.disconnect(); };
  }, []);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    const step = (time: number) => {
      const passed = Math.min(time - last, 100) / 1000;
      last = time;
      setNow((t) => {
        const leg = legs.find((l) => t < l.end);
        if (!leg) return end;
        const slow = cargoExcursions.some((e) => t > e.start && t < e.end) ? SLOW : 1;
        return Math.min(end, t + (passed * slow * (leg.end - leg.start)) / SECONDS[leg.id]!);
      });
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, legs, end, cargoExcursions]);
  useEffect(() => { if (now >= end) setPlaying(false); }, [now, end]);

  const leg = legs.find((l) => now < l.end) ?? legs.at(-1)!;
  const n = legs.indexOf(leg);
  const k = (now - leg.start) / (leg.end - leg.start);
  const hot = cargoExcursions.some((e) => now >= e.start && now <= e.end);
  const silent = cargoGaps.some((g) => now > g.start && now < g.end);
  const ended = now >= end;

  // The trucks stop and the ship docks at their dates in the chart. Where those are too close, on phones, they move apart.
  const scale = width < 640 ? 0.34 : 0.44;
  const x = (t: number) => ((t - start) / (end - start)) * width;
  const room = 156 * scale;
  const gateIn = x(legs[1]!.start);
  const gateOut = x(legs[4]!.start);
  const loaded = Math.max(x(legs[2]!.start), gateIn + room);
  const discharged = Math.min(x(legs[3]!.start), gateOut - room);
  const ship = n < 2 ? loaded : n > 2 ? discharged : mix(loaded, discharged, k);
  // The first truck turns back once the crane has its container. The second comes for it when the ship is in, and turns to wait.
  const first = n === 0 ? { x: mix(-30, gateIn, 1 - (1 - k) ** 2), turn: 1 } : { x: mix(gateIn, -40, n === 1 ? part(k, 0.46, 1) : 1), turn: mix(1, -1, n === 1 ? part(k, 0.36, 0.46) : 1) };
  const second = n === 4 ? { x: mix(gateOut, width + 40, k * k), turn: 1 } : { x: mix(width + 40, gateOut, n === 3 ? part(k, 0, 0.5) : 0), turn: mix(-1, 1, n === 3 ? part(k, 0.5, 0.6) : 0) };

  // Both cranes take the same path, one forwards and the other backwards.
  const p = n === 0 || n === 4 ? 0 : n === 1 ? k : n === 3 ? 1 - k : 1;
  const across = part(p, 0.32, 0.68);
  const lift = part(p, 0, 0.32) - part(p, 0.68, 1);
  const floor = lift > 0 ? mix(across < 1 ? TRUCK : SLOT, ARM + 23, lift) : p < 0.5 ? TRUCK : SLOT;
  const box = { x: n === 0 ? first.x : n === 4 ? second.x : n === 2 ? ship : mix(n === 1 ? gateIn : gateOut, ship, across), w: mix(54, 17, across), h: mix(20, 9.5, across) };
  const under = n === 2 ? mix(1, 0, part(Math.min(k, 1 - k), 0, 0.06)) : n === 0 || n === 4 ? 0 : 1;
  const tag = WATER + scale * (n === 2 ? mix(-80, ARM - 4, under) : mix(TRUCK - 20, ARM - 4, n === 1 || n === 3 ? part(p, 0, 0.3) : 0)) - 6;

  const day = v.day(f.number(Math.min(Math.floor((now - start) / DAY) + 1, Math.round((end - start) / DAY))));
  const state = ended ? v.ended(f.hours(metricsOf(shipment.input, shipment.analysis).outMinutes)) : hot ? v.hot : silent ? v.silent : v.stages[leg.id]!;

  return (
    <div className="voyage">
      <div className="on-chart">
        {children}
        <i style={{ left: M.left + x(now) }} />
        <div className="scene" style={{ left: M.left, right: M.right, bottom: M.bottom }} ref={scene}>
          <svg width={width} height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`} aria-hidden="true">
            <g transform={`translate(0 ${WATER}) scale(${scale})`}>
              <path className="far" d="M0 0V-70L22 -98 41 -78 66 -124 92 -84 108 -96 138 -46 160 -30 178 0z" />
              <path className="snow" d="M66 -124L79 -104 70 -108 63 -101 55 -104zM22 -98L31 -88.500 23 -90 15 -89z" />
            </g>
            <path className="far" transform={`translate(${width} ${WATER}) scale(${scale} ${scale * 0.8})`} d="M0 0V-88H-14V-118H-32V-70H-44V-138H-60V-60H-74V-96H-92V-52H-104V-76H-120V-40H-138V0z" />
            <g transform={`translate(${ship - 14 * scale} ${WATER + 2}) scale(${scale})`}><Ship /></g>
            <g transform={`translate(${gateIn} ${WATER}) scale(${scale})`}><Quay /></g>
            <g transform={`translate(${gateOut} ${WATER}) scale(${-scale} ${scale})`}><Quay /></g>
            {(n === 1 || n === 3) && lift > 0 && <path className="rope" d={`M${box.x - 4 * scale} ${WATER + ARM * scale}V${WATER + (floor - box.h) * scale}M${box.x + 4 * scale} ${WATER + ARM * scale}V${WATER + (floor - box.h) * scale}`} />}
            {[first, second].map((t, i) => <g key={i} transform={`translate(${t.x} ${WATER}) scale(${scale * t.turn} ${scale})`}><Truck /></g>)}
            <rect className={hot ? 'box ours hot' : 'box ours'} x={box.x - (box.w * scale) / 2} y={WATER + (floor - box.h) * scale} width={box.w * scale} height={box.h * scale} />
            <rect className="sea" y={WATER} width={width} height={HEIGHT - WATER} />
            <path className="surface" d={`M0 ${WATER + 5}${'q8 -4 16 0t16 0'.repeat(Math.ceil(width / 32))}`} />
            {n === 2 && !silent && (
              <g className={playing ? 'signal' : 'signal paused'} transform={`translate(${ship - 84 * scale} ${WATER - 66 * scale}) rotate(-16) scale(${scale * 2.2})`}>
                {[0, 1, 2].map((i) => <path key={i} d="M-21 -30A36.600 36.600 0 0 1 21 -30" />)}
              </g>
            )}
            {box.x < width && <text className={hot ? 'reading-now hot' : 'reading-now'} x={Math.min(width - 26, Math.max(26, box.x))} y={tag} textAnchor="middle">{silent ? '–' : f.temp(nearest(cargo, now)?.c ?? thresholds.setpointC)}</text>}
          </svg>
        </div>
      </div>
      <div className="helm">
        <button type="button" className="outline" onClick={() => { if (ended) setNow(start); setPlaying(!playing); }}>{playing ? v.pause : ended ? v.again : now > start ? v.resume : v.play}</button>
        <p><strong>{day}</strong> {state}</p>
      </div>
    </div>
  );
}
