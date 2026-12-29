/** The front page. The evidence it shows is the app itself, reading a sample container. */
import type { ReactNode } from 'react';
import { ALERTS } from './alerts.ts';
import { sampleFleet } from './cases.ts';
import { homeTexts } from './homeText.ts';
import { GROUPS, PRODUCT_IDS } from './products.ts';
import { OWN, SIGNUP } from './address.ts';
import { ownTexts } from './ownText.ts';
import { Proof } from './Proof.tsx';
import type { Formatters, Side } from './text.ts';
import { Voyage } from './Voyage.tsx';

/** Both sides have something to say about this one. */
const PROOF = '03-sensors-disagree';
const FINISHED = '01-failure-at-sea';
const EXAMPLES = { temperature: FINISHED, delay: '04-late-arrival', sensors: PROOF, data: sampleFleet.find((i) => i.alerts?.join() === 'data')!.id };

export type GoTo = (props: { to: string; className?: string; children: ReactNode }) => ReactNode;

export function Home({ side, onSide, f, Go }: { side: Side; onSide: (side: Side) => void; f: Formatters; Go: GoTo }) {
  const { lang } = f;
  const h = homeTexts[lang];

  return (
    <div className="home">
      <section className="hero">
        <div>
          <p className="hook">{h.hook}</p>
          <h1>{h.title}</h1>
        </div>
        <div>
          <p className="lead">{h.lead}</p>
          <div className="actions">
            <Go to={OWN} className="solid">{h.start}</Go>
            <Go to={FINISHED} className="outline">{h.see}</Go>
          </div>
          <p className="help">{h.noAccount}</p>
          <p className="formats">{h.formats}</p>
        </div>
      </section>

      <Voyage id={FINISHED} f={f} Go={Go} />

      <Proof side={side} onSide={onSide} f={f} Go={Go} id={PROOF} />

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
      <footer><p>{h.small}</p><p>{h.builtWith}</p></footer>
    </div>
  );
}
