import { useEffect, useMemo, useState } from 'react';
import type { Message, Source } from '../feeds/messages.ts';
import { coveredBy, firstBroken, seal } from '../feeds/seal.ts';
import type { TripEvent } from '../feeds/watch.ts';
import type { Feed } from './feed.ts';
import { claimTexts } from './claimText.ts';
import type { Formatters, Texts } from './text.ts';
import { VerifyPrint } from './VerifyPrint.tsx';

export function eventText(e: TripEvent, t: Texts, f: Formatters): { title: string; body: string } {
  return t.events[e.kind]({ temp: f.temp(e.temperatureC ?? 0), count: f.number(e.count ?? 0) });
}

function SourceStatus({ source, feed, now, t, f }: { source: Source; feed: Feed; now: number; t: Texts; f: Formatters }) {
  const arrived = feed.arrivals.filter((a) => a.source === source && a.at <= now);
  const last = arrived.at(-1);
  const stored = source === 'pallet' && feed.offline !== null && now >= feed.offline.from && now < feed.offline.to;
  const raw = feed.messages.filter((m) => m.source === source && m.receivedAt <= now).at(-1);
  return (
    <div className="source">
      <h3 className={`key ${source === 'pallet' ? 'cargo-key' : 'container-key'}`}>{source === 'pallet' ? t.cargo : t.container}</h3>
      <p className="source-format">{t.formats[source]}</p>
      <p className={`status ${stored ? 'stored' : last ? 'on' : ''}`}>{stored ? t.stored : last ? t.receiving : t.waiting}</p>
      <dl>
        <dt>{t.lastReading}</dt>
        <dd>{last ? f.temp(last.reading.c) : '–'}</dd>
        <dt>{t.measured}</dt>
        <dd>{last ? f.moment(last.reading.t) : '–'}</dd>
        <dt>{t.messagesReceived}</dt>
        <dd>{f.number(arrived.length)}</dd>
      </dl>
      {raw && (
        <details>
          <summary>{t.showMessage}</summary>
          <pre tabIndex={0}>{JSON.stringify(raw.body, null, 2)}</pre>
        </details>
      )}
    </div>
  );
}

export function LivePanel({ feed, now, t, f }: { feed: Feed; now: number; t: Texts; f: Formatters }) {
  const events = feed.events.filter((e) => e.at <= now).reverse();
  return (
    <div className="live">
      <section>
        <h2>{t.connections}</h2>
        <p className="simulated">{t.simulated}</p>
        <div className="sources">
          <SourceStatus source="carrier" {...{ feed, now, t, f }} />
          <SourceStatus source="pallet" {...{ feed, now, t, f }} />
        </div>
      </section>
      <section>
        <h2>{t.log}</h2>
        {events.length === 0 && <p className="empty">{t.logEmpty}</p>}
        <ol className="log" aria-live="polite">
          {events.map((e) => {
            const { title, body } = eventText(e, t, f);
            return (
              <li key={`${e.kind}${e.at}`} className={e.alert ? 'alert' : ''}>
                <time dateTime={new Date(e.at).toISOString()}>{f.moment(e.at)}</time>
                <div>
                  <strong>{e.alert && <span className="alert-mark" aria-label={t.alert}>!</span>}{title}</strong>
                  <p>{body}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

/** Changes one temperature the way a dishonest edit would, to show that the seal notices. */
function tamper(messages: Message[], index: number): Message[] {
  return messages.map((m, i) =>
    i === index ? { ...m, body: { ...(m.body as object), Temperature: { Celsius: 0, Fahrenheit: 32 } } } : m,
  );
}

type Check = { state: 'sealing' | 'intact' | 'unavailable' } | { state: 'broken'; index: number };

export function Seal({ feed, t, f }: { feed: Feed; t: Texts; f: Formatters }) {
  const [chain, setChain] = useState<string[]>([]);
  /** Of the messages as they are now, edited or not: what a third party checks against. */
  const [current, setCurrent] = useState<string[]>([]);
  const [edited, setEdited] = useState(false);
  const [check, setCheck] = useState<Check>({ state: 'sealing' });
  // A pallet message near the middle of the trip.
  const target = useMemo(() => feed.messages.findIndex((m, i) => i > feed.messages.length / 2 && m.source === 'pallet'), [feed]);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const sealed = await seal(feed.messages);
        const changed = tamper(feed.messages, target);
        const broken = edited ? await firstBroken(changed, sealed) : null;
        const now = edited ? await seal(changed) : sealed;
        if (!mounted) return;
        setChain(sealed);
        setCurrent(now);
        setCheck(broken === null ? { state: 'intact' } : { state: 'broken', index: broken });
      } catch {
        // Browsers only offer cryptography on secure pages (https or localhost).
        if (mounted) setCheck({ state: 'unavailable' });
      }
    })();
    return () => {
      mounted = false;
    };
  }, [feed, edited, target]);

  return (
    <section className="seal">
      <div>
        <h2>{t.seal}</h2>
        <p className="help">{t.sealHelp}</p>
      </div>
      {check.state === 'unavailable' ? (
        <p>{t.sealUnavailable}</p>
      ) : (
        <div>
          <p className={`verdict-line ${check.state}`} role="status">
            {check.state === 'sealing' && t.sealing}
            {check.state === 'intact' && t.intact(f.number(chain.length))}
            {check.state === 'broken' && t.broken(f.number(check.index + 1), f.moment(feed.arrivals[check.index]!.reading.t))}
          </p>
          <code>{chain.at(-1) ?? ''}</code>
          <button type="button" className="outline" disabled={check.state === 'sealing'} onClick={() => setEdited((v) => !v)}>
            {edited ? t.restore : t.tamper}
          </button>
          {check.state !== 'sealing' && (
            <VerifyPrint
              lang={f.lang}
              match={(print) => {
                const n = coveredBy(print, current);
                if (n === 0) return null;
                return n === current.length ? claimTexts[f.lang].verifyMatch(f.number(n)) : claimTexts[f.lang].verifyPart(f.number(n), f.number(current.length));
              }}
            />
          )}
        </div>
      )}
    </section>
  );
}
