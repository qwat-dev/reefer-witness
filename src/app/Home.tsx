/** The front page. The evidence it shows is the app itself, reading a sample container. */
import { useState } from 'react';
import type { ReactNode } from 'react';
import { ALERTS } from './alerts.ts';
import { AlertTags } from './Finder.tsx';
import { sampleCase, sampleFleet } from './cases.ts';
import { homeTexts } from './homeText.ts';
import { cargoName, GROUPS, PRODUCT_IDS } from './products.ts';
import { OWN, SIGNUP } from './address.ts';
import { ownTexts } from './ownText.ts';
import { SideSwitch, wording } from './ShipmentView.tsx';
import { Strip } from './Strip.tsx';
import { texts, tripTexts } from './text.ts';
import type { Formatters, Side } from './text.ts';

/** Both sides have something to say about this one. */
const PROOF = '03-sensors-disagree';
const FINISHED = '01-failure-at-sea';
const EXAMPLES = { temperature: FINISHED, delay: '04-late-arrival', sensors: PROOF, data: sampleFleet.find((i) => i.alerts?.join() === 'data')!.id };

export type GoTo = (props: { to: string; className?: string; children: ReactNode }) => ReactNode;

export function Home({ side, onSide, f, Go }: { side: Side; onSide: (side: Side) => void; f: Formatters; Go: GoTo }) {
  const { lang } = f;
  const [selected, setSelected] = useState<number | null>(null);
  const h = homeTexts[lang];
  const proof = sampleCase(PROOF)!;
  const item = sampleFleet.find((i) => i.id === PROOF)!;
  const t = tripTexts(texts[lang], lang, proof);
  const pins = proof.analysis.findings.map((finding, i) => ({ finding, number: i + 1, label: wording(finding, side, t, f).title }));
  const { legs } = proof.input;

  return (
    <div className="home">
      <section className="hero">
        <h1>{h.title}</h1>
        <div>
          <p className="lead">{h.lead}</p>
          <div className="actions">
            <Go to={OWN} className="solid">{h.start}</Go>
            <Go to={FINISHED} className="outline">{h.see}</Go>
          </div>
          <p className="help">{h.noAccount}</p>
        </div>
      </section>

      <section className="proof" aria-labelledby="proof">
        <div className="proof-head">
          <div>
            <h2 id="proof">{h.proofTitle}</h2>
            <p>{h.proofHelp}</p>
          </div>
          <SideSwitch side={side} onSide={onSide} t={t} />
        </div>
        <div className="proof-body">
          <div className="proof-chart">
            <p className="help">{ownTexts[lang].sampleContainer}</p>
            <p className="proof-id"><span className="container-number">{item.container}</span> {cargoName(item.cargo, lang)}, {item.from} – {item.to} <AlertTags alerts={item.alerts} lang={lang} /></p>
            <div className="chart-head">
              <span className="key cargo-key">{t.cargo}</span>
              <span className="key container-key">{t.container}</span>
              <span className="key allowed-key">{t.allowed}</span>
            </div>
            <Strip live={null} shipment={proof} domain={[legs[0]!.start, legs.at(-1)!.end]} pins={pins} selected={selected} onSelect={(n) => setSelected(selected === n ? null : n)} t={t} f={f} />
          </div>
          <ol className="answers" aria-live="polite">
            {pins.map(({ finding, number }) => {
              const { title, body } = wording(finding, side, t, f);
              return <li key={number} className={selected === number ? 'on' : undefined}><span className={`number ${finding.side}`}>{number}</span><div><h3>{title}</h3><p>{body}</p></div></li>;
            })}
            <li><Go to={PROOF} className="link">{h.openThis}</Go></li>
          </ol>
        </div>
      </section>

      <section className="clock">
        <div>
          <h2>{h.clockTitle}</h2>
          <p>{h.clockBody}</p>
        </div>
        <ul>
          {h.clock.map((x) => <li key={x.what}><strong>{x.when}</strong><span>{x.what}</span><small>{x.law}</small></li>)}
        </ul>
      </section>

      <section>
        <h2>{h.stepsTitle}</h2>
        <ol className="steps">
          {h.steps.map((x, i) => <li key={x.title}><span className="number" aria-hidden="true">{i + 1}</span><h3>{x.title}</h3><p>{x.body}</p></li>)}
        </ol>
      </section>

      <section className="two">
        <div>
          <h2>{h.linkTitle}</h2>
          <p>{h.linkBody}</p>
        </div>
        <div>
          <dl className="trust">
            {h.carriers.map((x) => <div key={x.name}><dt>{x.name}</dt><dd>{x.body}</dd></div>)}
          </dl>
          <p className="link-now">{h.linkNow} <Go to={FINISHED} className="link">{h.linkSee}</Go></p>
          <p className="help">{h.linkNote}</p>
        </div>
      </section>

      <section className="two">
        <div>
          <h2>{h.findTitle}</h2>
          <p>{h.findBody}</p>
        </div>
        <ul className="kinds-list">
          {ALERTS.map((a) => {
            const id = EXAMPLES[a];
            return (
              <li key={a}>
                <div><h3>{h.finds[a].title}</h3><p>{h.finds[a].body}</p></div>
                <Go to={id} className="link">{h.open(sampleFleet.find((i) => i.id === id)!.container)}</Go>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="two">
        <h2>{h.trustTitle}</h2>
        <dl className="trust">
          {h.trust.map((x) => <div key={x.title}><dt>{x.title}</dt><dd>{x.body}</dd></div>)}
        </dl>
      </section>

      <section className="two">
        <h2>{h.foodTitle}</h2>
        <div>
          <p>{h.foodBody(PRODUCT_IDS.length)}</p>
          <ul className="foods">{GROUPS.map((g) => <li key={g}>{ownTexts[lang].groups[g]}</li>)}</ul>
        </div>
      </section>

      <section className="end">
        <div>
          <h2>{h.endTitle}</h2>
          <p>{h.endBody}</p>
        </div>
        <div className="actions">
          <Go to={OWN} className="solid">{h.start}</Go>
          <Go to={SIGNUP} className="outline">{h.create}</Go>
        </div>
      </section>
      <footer>{h.small}</footer>
    </div>
  );
}
