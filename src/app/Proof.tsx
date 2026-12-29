/** The worked example on the front page: one container, and what each role checks in it. */
import { useState } from 'react';
import { AuditChecks, Check } from './Audit.tsx';
import type { PanelProps } from './Audit.tsx';
import { sampleCase, sampleFleet } from './cases.ts';
import { AlertTags } from './Finder.tsx';
import type { GoTo } from './Home.tsx';
import { homeTexts } from './homeText.ts';
import { metricsOf } from './metrics.ts';
import { Metrics } from './KeyFigures.tsx';
import { ownTexts } from './ownText.ts';
import { cargoName } from './products.ts';
import { SideSwitch, wording } from './ShipmentView.tsx';
import { Legend, Strip } from './Strip.tsx';
import { texts, tripTexts } from './text.ts';
import type { Formatters, Side } from './text.ts';
import { Voyage } from './Voyage.tsx';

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
      <Voyage shipment={shipment} from={item.from} to={item.to} f={f}>
        <Strip live={null} shipment={shipment} domain={[legs[0]!.start, legs.at(-1)!.end]} pins={pins} selected={selected} onSelect={(n) => setSelected(selected === n ? null : n)} t={t} f={f} />
      </Voyage>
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
        <div>{side === 'exporter' ? <Severity {...panel} /> : <><h3>{h.proof.audit}</h3><AuditChecks shipment={shipment} p={h.proof} f={f} /></>}</div>
      </div>
    </section>
  );
}
