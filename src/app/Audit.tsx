/** What a technical review of the unit and the recorder looks at. Everything comes from the readings. */
import { useMemo } from 'react';
import type { ReactNode } from 'react';
import type { DemoCase } from './cases.ts';
import type { ProofTexts } from './homeText.ts';
import { homeTexts } from './homeText.ts';
import { auditOf } from './metrics.ts';
import type { Formatters, Texts } from './text.ts';

/** A change this small is within the noise of two ordinary sensors. */
const DRIFT_C = 0.3;

export interface PanelProps { shipment: DemoCase; p: ProofTexts; t: Texts; f: Formatters }

export function Check({ title, result, children }: { title: string; result: string; children?: ReactNode }) {
  return <li><span className="check-title">{title}</span><strong>{result}</strong>{children && <p>{children}</p>}</li>;
}

export function AuditChecks({ shipment, p, f }: Omit<PanelProps, 't'>) {
  const { input, analysis, supply } = shipment;
  const { defrost, received, gap, driftC, air } = useMemo(() => auditOf(input, analysis, supply), [input, analysis, supply]);
  const airText = ({ supplyC, returnC }: { supplyC: number | null; returnC: number }) => p.air.result(supplyC === null ? null : f.temp(supplyC), f.temp(returnC));
  return (
    <ul className="checks">
      <Check title={p.air.outside} result={air ? airText(air.outside) : p.air.none}>
        {air ? `${p.air.outsideBody(f.temp(input.thresholds.setpointC))} ${air.unmatched > 0 ? p.air.unmatched(f.number(air.unmatched)) : p.air.steady}` : p.air.noneBody}
      </Check>
      {air?.during && <Check title={p.air.during} result={airText(air.during)}>{p.air.duringBody}</Check>}
      {received && <Check title={p.received.title} result={p.received.result(f.temp(received.reading.c))}>{received.inRange ? p.received.inRange : p.received.outOfRange} {p.received.ask}</Check>}
      {air && (
        <Check title={p.defrost.title} result={defrost ? p.defrost.result(f.number(defrost.count), f.hours(defrost.everyMinutes)) : p.defrost.none}>
          {defrost && p.defrost.body(f.hours(defrost.longestMinutes))}
        </Check>
      )}
      <Check title={p.gap.title} result={gap ? p.gap.result(f.hours(gap.minutes)) : p.gap.none}>{gap && (gap.covered ? p.gap.covered : p.gap.open)(f.moment(gap.start))}</Check>
      <Check title={p.drift.title} result={driftC === null ? p.drift.none : Math.abs(driftC) < DRIFT_C ? p.drift.stable : p.drift.possible}>{driftC !== null && p.drift.body(f.temp(driftC))}</Check>
    </ul>
  );
}

/** The carrier's counterpart to the notice and the amount. */
export function TechnicalAudit({ shipment, f }: { shipment: DemoCase; f: Formatters }) {
  const p = homeTexts[f.lang].proof;
  return (
    <section className="audit" id="audit">
      <h2>{p.audit}</h2>
      <p className="help">{p.auditHelp}</p>
      <AuditChecks shipment={shipment} p={p} f={f} />
    </section>
  );
}
