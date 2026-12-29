import { metricsOf } from './metrics.ts';
import type { DemoCase } from './cases.ts';
import type { Formatters, Texts } from './text.ts';

/** The four figures that everyone asks for first. */
export function Metrics({ shipment: { input, analysis }, t, f }: { shipment: DemoCase; t: Texts; f: Formatters }) {
  const { outMinutes, degreeHours, highest, gapMinutes } = metricsOf(input, analysis);
  const m = t.metrics;
  const figures = [
    [m.out, f.hours(outMinutes), outMinutes > 0],
    [m.degreeHours, `${f.number(degreeHours)}\u00a0°C·h`, degreeHours > 0],
    [m.highest, f.temp(highest.c), analysis.cargoExcursions.some((e) => e.kind === 'warm')],
    [m.gap, f.hours(gapMinutes), gapMinutes > 0],
  ] as const;
  return (
    <dl className="metrics" aria-label={m.title}>
      {figures.map(([name, value, notable]) => <div key={name}><dt>{name}</dt><dd className={notable ? 'notable' : undefined}>{value}</dd></div>)}
    </dl>
  );
}
