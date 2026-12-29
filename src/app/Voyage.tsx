/** The crossing on the front page: a sample container goes from Chile to China, and the sea is the chart of its readings. */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GoTo } from './Home.tsx';
import { homeTexts } from './homeText.ts';
import { sampleCase } from './cases.ts';
import { metricsOf } from './metrics.ts';
import type { Formatters } from './text.ts';

const DAY = 86_400_000;
const CROSSING_MS = 15_000;
/** The ship slows down while the cargo is out of range, or that stretch would last one second. */
const SLOW = 0.3;
const HEIGHT = 222;
const WATER = 138;
const STEPS = 1000;
/** Colours of the containers on deck, by column from the stern. The tall gap is where ours travels. */
const STACKS = ['bcba', 'abca', 'cabc', 'bac', 'acbb', 'cbab', 'bca'];
const OURS = 3;

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Ship({ hot }: { hot: boolean }) {
  return (
    <>
      <path className="house" d="M-84 -14v-46h7v-9h13v9h8v46z" />
      <path className="glass" d="M-80 -54h20v5h-20z" />
      {STACKS.map((stack, i) => [...stack].map((colour, k) => <rect key={`${i}-${k}`} className={`box ${colour}`} x={-50 + i * 18.5} y={-25 - k * 10.5} width="17" height="9.5" />))}
      <rect className={hot ? 'box ours hot' : 'box ours'} x={-50 + OURS * 18.5} y={-25 - 3 * 10.5} width="17" height="9.5" />
      <path className="hull" d="M-95 -15H82L104 -21 92 4Q88 13 76 13H-82Q-91 13 -93 3z" />
      <path className="stripe" d="M-93.500 3H92.500" />
    </>
  );
}

const Crane = ({ x }: { x: number }) => <path className="crane" d={`M${x} 0v-62M${x + 20} 0v-62M${x} -30h20M${x - 22} -62h72M${x + 10} -62v-20l38 20M${x + 10} -82l-30 20M${x + 38} -62v20`} />;

export function Voyage({ id, f, Go }: { id: string; f: Formatters; Go: GoTo }) {
  const v = homeTexts[f.lang].voyage;
  const shipment = sampleCase(id)!;
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1100);
  const { cargo, sea, hot, hours, degrees } = useMemo(() => {
    const leg = shipment.input.legs.find((l) => l.id === 'sea')!;
    const { start, end } = shipment.analysis.cargoExcursions[0]!;
    const at = (t: number) => (t - leg.start) / (leg.end - leg.start);
    return {
      sea: leg, hot: [at(start), at(end)] as const, hours: metricsOf(shipment.input, shipment.analysis).outMinutes, degrees: shipment.input.thresholds,
      cargo: shipment.input.cargo.filter((r) => r.t >= leg.start && r.t <= leg.end).map((r) => ({ at: at(r.t), c: r.c })),
    };
  }, [shipment]);
  const [at, setAt] = useState(() => (still() ? (hot[0] + hot[1]) / 2 : 0));
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const element = box.current!;
    const size = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));
    size.observe(element);
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry!.isIntersecting) return;
      if (!still()) setPlaying(true);
      seen.disconnect();
    }, { threshold: 0.6 });
    seen.observe(element);
    return () => { size.disconnect(); seen.disconnect(); };
  }, []);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      const passed = Math.min(now - last, 100) / CROSSING_MS;
      last = now;
      setAt((p) => Math.min(1, p + passed * (p > hot[0] && p < hot[1] ? SLOW : 1)));
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, hot]);
  useEffect(() => { if (at >= 1) setPlaying(false); }, [at]);

  const scale = width < 640 ? 0.5 : 0.68;
  const from = 208 * scale;
  const to = width - 208 * scale;
  const x = (p: number) => from + p * (to - from);
  const y = (c: number) => HEIGHT - 17 - (c - degrees.setpointC) * 9.5;
  const line = useMemo(() => cargo.map((r, i) => `${i ? 'L' : 'M'}${x(r.at).toFixed(1)} ${y(r.c).toFixed(1)}`).join(''), [cargo, width]);
  const top = y(degrees.setpointC + degrees.toleranceC);
  const isHot = at >= hot[0] && at <= hot[1];
  const reading = cargo[Math.min(cargo.length - 1, Math.round(at * (cargo.length - 1)))]!;
  const day = Math.floor((at * (sea.end - sea.start)) / DAY) + 1;
  const state = at >= 1 ? v.arrived(f.hours(hours)) : isHot ? v.hot : at > hot[1] ? v.after(f.hours(hours)) : v.fine;

  return (
    <section className="voyage" aria-labelledby="voyage">
      <div className="voyage-head">
        <h2 id="voyage">{v.title}</h2>
        <p>{v.help}</p>
      </div>
      <div className="scene" ref={box}>
        <svg width={width} height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`} aria-hidden="true">
          <clipPath id="sailed"><rect width={x(at)} height={HEIGHT} /></clipPath>
          <clipPath id="over"><rect y={WATER} width={width} height={top - WATER} /></clipPath>
          <g transform={`translate(0 ${WATER}) scale(${scale})`}>
            <path className="far" d="M0 0V-70L22 -98 41 -78 66 -124 92 -84 108 -96 138 -46 160 -30 178 0z" />
            <path className="snow" d="M66 -124L79 -104 70 -108 63 -101 55 -104zM22 -98L31 -88.500 23 -90 15 -89z" />
            <path className="quay" d="M0 0V-9H112V0z" />
            <g transform="translate(0 -9)"><Crane x={62} /></g>
          </g>
          <g transform={`translate(${width} ${WATER}) scale(${scale})`}>
            <path className="far" d="M0 0V-88H-14V-118H-32V-70H-44V-138L-52 -148 -60 -138V-60H-74V-96H-92V-52H-104V-76H-120V-40H-138V0z" />
            <path className="quay" d="M0 0V-9H-112V0z" />
            <g transform="translate(0 -9)"><Crane x={-86} /></g>
          </g>
          <rect className="sea" y={WATER} width={width} height={HEIGHT - WATER} />
          <rect className="range" x={from} y={top} width={to - from} height={y(degrees.setpointC - degrees.toleranceC) - top} />
          <text className="range-name" x={to + 8} y={y(degrees.setpointC) + 4}>{v.range}</text>
          <g clipPath="url(#sailed)">
            <path className="warm" clipPath="url(#over)" d={`${line}V${top}H${from}z`} />
            <path className="trace" d={line} />
          </g>
          <g transform={`translate(${x(at)} ${WATER + 2}) scale(${scale}) rotate(${(Math.sin(at * 60) * 0.8).toFixed(2)})`}><Ship hot={isHot} /></g>
          <path className="surface" d={`M0 ${WATER + 9}${'q8 -5 16 0t16 0'.repeat(Math.ceil(width / 32))}`} />
          <text className={isHot ? 'reading-now hot' : 'reading-now'} x={x(at)} y={WATER - 82 * scale - 6} textAnchor="middle">{f.temp(reading.c)}</text>
        </svg>
        <p className="port-name">{v.from}</p>
        <p className="port-name arrival">{v.to}</p>
      </div>
      <div className="helm">
        <button type="button" className="outline" onClick={() => { if (at >= 1) setAt(0); setPlaying(!playing); }}>{playing ? v.pause : at >= 1 ? v.again : at > 0 ? v.resume : v.play}</button>
        <input type="range" min="0" max={STEPS} value={Math.round(at * STEPS)} aria-label={v.slider} aria-valuetext={`${v.day(f.number(day))}. ${f.temp(reading.c)}. ${state}`} onChange={(e) => { setPlaying(false); setAt(Number(e.target.value) / STEPS); }} />
      </div>
      <p className="voyage-state"><strong>{v.day(f.number(day))}</strong> {state}</p>
      <Go to={id} className="link">{v.open}</Go>
    </section>
  );
}
