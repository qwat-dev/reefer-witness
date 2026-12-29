/** The worked example on the front page: one container, and what each role checks in it. */
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { sampleCase, sampleFleet } from './cases.ts';
import type { DemoCase } from './cases.ts';
import { AlertTags } from './Finder.tsx';
import type { GoTo } from './Home.tsx';
import { homeTexts } from './homeText.ts';
import type { ProofTexts } from './homeText.ts';
import { auditOf, metricsOf } from './metrics.ts';
import { Metrics } from './KeyFigures.tsx';
import { ownTexts } from './ownText.ts';
import { cargoName } from './products.ts';
import { SideSwitch, wording } from './ShipmentView.tsx';
import { Legend, Strip } from './Strip.tsx';
import { texts, tripTexts } from './text.ts';
import type { Formatters, Side, Texts } from './text.ts';

/** A change this small is within the noise of two ordinary sensors. */
const DRIFT_C = 0.3;

interface PanelProps { shipment: DemoCase; p: ProofTexts; t: Texts; f: Formatters }

function Check({ title, result, children }: { title: string; result: string; children?: ReactNode }) {
  return <li><h4>{title}</h4><strong>{result}</strong>{children && <p>{children}</p>}</li>;
}

function Severity({ shipment, p, t, f }: PanelProps) {
  const { input, analysis, papers } = shipment;
  const { outMinutes, degreeHours, highest } = metricsOf(input, analysis);
  const trip = (input.cargo.at(-1)!.t - input.cargo[0]!.t) / 60_000;
  const leg = input.legs.find((l) => l.id === analysis.mainLegId);
  const d = p.documents;
  const documents = [[d.bill, papers.documents.billOfLading], [d.calibration, undefined], [d.survey, papers.documents.survey], [d.pulp, undefined]] as const;
  return (
    <>
      <h3>{p.severity}</h3>
      <ul className="checks">
        <Check title={p.total} result={f.hours(outMinutes)}>{p.ofTrip(f.percent(outMinutes / trip))}</Check>
        <Check title={t.metrics.degreeHours} result={`${f.number(degreeHours)}\u00a0°C·h`}>{outMinutes > 0 && p.overLimit(f.temp(degreeHours / (outMinutes / 60)))}</Check>
        <Check title={p.when} result={f.temp(highest.c)}>{f.moment(highest.t)} UTC</Check>
        {leg && <Check title={p.stage} result={t.legs[leg.id] ?? leg.name}>{t.custodian[leg.custodian]}</Check>}
      </ul>
      <h3>{p.support}</h3>
      <p className="help">{p.supportHelp}</p>
      <ul className="supports-list">
        {documents.map(([name, paper]) => <li key={name}><span>{name}</span><span className={paper ? 'tag none' : 'tag'}>{paper ? d.have : d.missing}</span></li>)}
      </ul>
    </>
  );
}

function TechnicalAudit({ shipment, p, f }: PanelProps) {
  const { defrost, received, gap, driftC } = useMemo(() => auditOf(shipment.input, shipment.analysis), [shipment]);
  return (
    <>
      <h3>{p.audit}</h3>
      <ul className="checks">
        <Check title={p.defrost.title} result={defrost ? p.defrost.result(f.number(defrost.count), f.hours(defrost.everyMinutes)) : p.defrost.none}>
          {defrost && p.defrost.body(f.hours(defrost.longestMinutes))}
        </Check>
        {received && <Check title={p.received.title} result={p.received.result(f.temp(received.reading.c))}>{received.inRange ? p.received.inRange : p.received.outOfRange} {p.received.ask}</Check>}
        <Check title={p.gap.title} result={gap ? p.gap.result(f.hours(gap.minutes)) : p.gap.none}>{gap && (gap.covered ? p.gap.covered : p.gap.open)(f.moment(gap.start))}</Check>
        <Check title={p.drift.title} result={driftC === null ? p.drift.none : Math.abs(driftC) < DRIFT_C ? p.drift.stable : p.drift.possible}>{driftC !== null && p.drift.body(f.temp(driftC))}</Check>
      </ul>
    </>
  );
}

export function Proof({ side, onSide, f, Go, id }: { side: Side; onSide: (side: Side) => void; f: Formatters; Go: GoTo; id: string }) {
  const { lang } = f;
  const [selected, setSelected] = useState<number | null>(null);
  const h = homeTexts[lang];
  const shipment = sampleCase(id)!;
  const item = sampleFleet.find((i) => i.id === id)!;
  const t = tripTexts(texts[lang], lang, shipment);
  const pins = shipment.analysis.findings.map((finding, i) => ({ finding, number: i + 1, label: wording(finding, side, t, f).title }));
  const { legs } = shipment.input;
  const panel = { shipment, p: h.proof, t, f };

  return (
    <section className="proof" aria-labelledby="proof">
      <div className="proof-head">
        <div>
          <h2 id="proof">{h.proofTitle}</h2>
          <p>{h.proofHelp}</p>
        </div>
        <SideSwitch side={side} onSide={onSide} t={t} />
      </div>
      <p className="help">{ownTexts[lang].sampleContainer}</p>
      <p className="proof-id"><span className="container-number">{item.container}</span> {cargoName(item.cargo, lang)}, {item.from} – {item.to} <AlertTags alerts={item.alerts} lang={lang} /></p>
      <Metrics shipment={shipment} t={t} f={f} />
      <div className="chart-head"><Legend shipment={shipment} t={t} f={f} /></div>
      <Strip live={null} shipment={shipment} domain={[legs[0]!.start, legs.at(-1)!.end]} pins={pins} selected={selected} onSelect={(n) => setSelected(selected === n ? null : n)} t={t} f={f} />
      <div className="proof-body" aria-live="polite">
        <div>
          <h3>{h.proof.findings}</h3>
          <ol className="answers">
            {pins.map(({ finding, number }) => {
              const { title, body } = wording(finding, side, t, f);
              return <li key={number} className={selected === number ? 'on' : undefined}><span className={`number ${finding.side}`}>{number}</span><div><h4>{title}</h4><p>{body}</p></div></li>;
            })}
          </ol>
          <Go to={id} className="outline">{h.openThis}</Go>
        </div>
        <div>{side === 'exporter' ? <Severity {...panel} /> : <TechnicalAudit {...panel} />}</div>
      </div>
    </section>
  );
}
