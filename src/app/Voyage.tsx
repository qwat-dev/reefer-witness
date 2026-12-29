/** The trip on the front page: a film of the container going from truck to truck, and under it the readings of a sample trip and who held it. */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GoTo } from './Home.tsx';
import { homeTexts } from './homeText.ts';
import { sampleCase, sampleFleet } from './cases.ts';
import { metricsOf } from './metrics.ts';
import { texts } from './text.ts';
import type { Formatters } from './text.ts';
import film from './voyage.mp4';
import poster from './voyage.jpg';

const DAY = 86_400_000;
const STEPS = 2000;
const CHART = 74;
/** Second of the film in which each leg ends. The ports take a day and the sea three weeks, so they do not share a clock. */
const ENDS: Record<string, number> = { transit: 4.75, port: 9.25, sea: 24.25, arrival: 27.2, inland: 30.25 };
/** The film gives five seconds to the time out of range. At the pace of the rest of the crossing it would last one. */
const HOT = [13.75, 18.75] as const;
/** Where the temperature goes in the picture, in hundredths of its width and height, at each second of the film. */
const TAG = [[0, 16, 45], [4.4, 21, 45], [4.75, 47.5, 50], [9.2, 48.5, 58], [9.25, 49.2, 55], [24.2, 49, 55], [24.25, 21.5, 42], [26.75, 22, 42], [27.5, 23, 42], [28.25, 27, 41], [29, 33.5, 40], [29.75, 43.5, 38], [30.25, 51, 37]];

/** Reads a table of points, sorted by their first column, between two of its rows. */
function between(points: readonly (readonly number[])[], value: number, from: number, to: number) {
  const next = Math.max(1, points.findIndex((p) => p[from]! >= value));
  const [a, b] = [points[next - 1]!, points[next]!];
  return a[to]! + (b[to]! - a[to]!) * Math.min(1, Math.max(0, (value - a[from]!) / (b[from]! - a[from]!)));
}
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Voyage({ id, f, Go }: { id: string; f: Formatters; Go: GoTo }) {
  const v = homeTexts[f.lang].voyage;
  const { custodian } = texts[f.lang];
  const shipment = sampleCase(id)!;
  const { legs, cargo, thresholds } = shipment.input;
  const start = legs[0]!.start;
  const total = legs.at(-1)!.end - start;
  const outing = shipment.analysis.cargoExcursions[0]!;
  const hours = metricsOf(shipment.input, shipment.analysis).outMinutes;
  const { container } = sampleFleet.find((item) => item.id === id)!;
  /** Second of the film and moment of the trip that go together. */
  const pairs = useMemo(() => [[0, start], ...legs.map((l) => [ENDS[l.id]!, l.end]), [HOT[0], outing.start], [HOT[1], outing.end]].sort((a, b) => a[0]! - b[0]!), [legs, start, outing]);

  const video = useRef<HTMLVideoElement>(null);
  const [width, setWidth] = useState(1100);
  const [second, setSecond] = useState(() => (still() ? (HOT[0] + HOT[1]) / 2 : 0));
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  const now = between(pairs, second, 0, 1);
  const at = (now - start) / total;
  const leg = legs.find((l) => now < l.end) ?? legs.at(-1)!;
  const hot = now >= outing.start && now <= outing.end;
  const ended = at >= 1;
  const reading = f.temp(cargo[Math.min(cargo.length - 1, Math.round(at * (cargo.length - 1)))]!.c);

  const play = () => { video.current!.play().catch(() => setPlaying(false)); };
  const seek = (to: number) => { video.current!.preload = 'auto'; video.current!.currentTime = to; setSecond(to); };

  // The film loads and starts when it is on screen. People who ask for less motion get a still picture.
  useEffect(() => {
    const scene = video.current!.closest('.voyage')!;
    const size = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));
    size.observe(scene);
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry!.isIntersecting) return;
      seen.disconnect();
      if (still()) seek(second);
      else play();
    }, { threshold: 0.7 });
    seen.observe(video.current!);
    return () => { size.disconnect(); seen.disconnect(); };
  }, []);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const step = () => {
      setSecond(video.current!.currentTime);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  // The chart starts and ends where the middle of the slider's handle does.
  const x = (t: number) => 8 + ((t - start) / total) * (width - 16);
  const y = (c: number) => CHART - 12 - (c - thresholds.setpointC) * 9;
  const line = useMemo(() => cargo.map((r, i) => `${i ? 'L' : 'M'}${x(r.t).toFixed(1)} ${y(r.c).toFixed(1)}`).join(''), [cargo, width]);
  const limit = y(thresholds.setpointC + thresholds.toleranceC);
  const held = legs.reduce<{ who: (typeof legs)[number]['custodian']; from: number; to: number }[]>((all, l) => {
    const last = all.at(-1);
    if (last?.who === l.custodian) last.to = l.end;
    else all.push({ who: l.custodian, from: l.start, to: l.end });
    return all;
  }, []);
  const day = v.day(f.number(Math.min(Math.floor((at * total) / DAY) + 1, Math.round(total / DAY))));
  const state = ended ? v.ended(f.hours(hours)) : hot ? v.hot : v.stages[leg.id]!;
  const place = leg.id === 'sea' ? v.ocean : legs.indexOf(leg) < 2 ? v.from : v.to;

  return (
    <section className="voyage" aria-labelledby="voyage">
      <h2 id="voyage">{v.title}</h2>
      <p>{v.help}</p>
      <div className="scene" hidden={failed}>
        <div className="film">
          <video ref={video} src={film} poster={poster} preload="none" muted playsInline aria-hidden="true" onPlay={() => setPlaying(true)} onPause={() => { setPlaying(false); setSecond(video.current!.currentTime); }} onError={() => setFailed(true)} />
          {leg.id === 'sea' && (
            <svg className={`signal${hot ? ' hot' : ''}${playing ? '' : ' paused'}`} viewBox="0 0 1280 360" aria-hidden="true">
              {hot && <rect className="cargo-hot" x="600" y="203" width="59" height="25" />}
              <path className="beam" d="M371 62L640 48" />
              <circle r="5" /><circle r="5" /><circle r="5" />
              <defs>
                <linearGradient id="foil" x2="1" y2="1"><stop stopColor="#f0d9a0" /><stop offset="0.45" stopColor="#a87c36" /><stop offset="1" stopColor="#4d3716" /></linearGradient>
                <linearGradient id="cells" x2="0" y2="1"><stop stopColor="#5d7ba3" /><stop offset="0.35" stopColor="#1d3354" /><stop offset="1" stopColor="#0c1a30" /></linearGradient>
                <pattern id="grid" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 0h5M0 0v5" stroke="#a9bdd6" strokeWidth="0.5" /></pattern>
              </defs>
              <g className="satellite" transform="translate(690 34) rotate(-16) skewX(-14)">
                <path d="M-14 0h28" stroke="#8c98a5" strokeWidth="1.6" />
                <path d="M-60 -8h45v16h-45zM15 -8h45v16h-45z" fill="url(#cells)" />
                <path d="M-60 -8h45v16h-45zM15 -8h45v16h-45z" fill="url(#grid)" />
                <path d="M-7 -11h14v21h-14z" fill="url(#foil)" />
                <path d="M7 -11l4 3v17l-4 1z" fill="#33260f" />
                <path d="M0 10v4" stroke="#8c98a5" strokeWidth="1.4" />
                <ellipse cy="16" rx="8" ry="3.2" fill="#dfe5ea" stroke="#7d8995" strokeWidth="0.8" />
              </g>
              <text x="690" y="78">{container} {reading}</text>
            </svg>
          )}
          <p className={hot ? 'reading-now hot' : 'reading-now'} style={{ left: `${between(TAG, second, 0, 1)}%`, top: `${between(TAG, second, 0, 2)}%` }} aria-hidden="true">{reading}</p>
        </div>
        <p className="port-name">{place}</p>
      </div>
      <div className="readings">
        <svg width={width} height={CHART} viewBox={`0 0 ${width} ${CHART}`} aria-hidden="true">
          <clipPath id="sailed"><rect width={x(now)} height={CHART} /></clipPath>
          <clipPath id="over"><rect width={width} height={limit} /></clipPath>
          {held.map((h) => (
            <g key={h.who}>
              <rect className={h.who === leg.custodian ? 'holder on' : 'holder'} x={x(h.from)} width={x(h.to) - x(h.from)} height={CHART} />
              {x(h.to) - x(h.from) > 200 && <text x={x(h.from) + 10} y="18">{v.custody(custodian[h.who])}</text>}
            </g>
          ))}
          <rect className="range" x="8" width={width - 16} y={limit} height={y(thresholds.setpointC - thresholds.toleranceC) - limit} />
          <path className="ahead" d={line} />
          <g clipPath="url(#sailed)">
            <path className="warm" clipPath="url(#over)" d={`${line}V${limit}H8z`} />
            <path className="trace" d={line} />
          </g>
          <path className="here" d={`M${x(now)} 0V${CHART}`} />
        </svg>
        <input type="range" min="0" max={STEPS} value={Math.round(at * STEPS)} aria-label={v.slider} aria-valuetext={`${day} ${reading}. ${state}`} onChange={(e) => { video.current!.pause(); seek(between(pairs, start + (Number(e.target.value) / STEPS) * total, 1, 0)); }} />
      </div>
      <div className="helm">
        {!failed && <button type="button" className="outline" onClick={() => { if (playing) video.current!.pause(); else { if (ended) seek(0); play(); } }}>{playing ? v.pause : ended ? v.again : second > 0 ? v.resume : v.play}</button>}
        <p><strong>{day}</strong> {state}</p>
        <Go to={id} className="link">{v.open}</Go>
      </div>
      {!failed && <p className="note">{v.note}</p>}
    </section>
  );
}
