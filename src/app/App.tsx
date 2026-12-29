import { useEffect, useMemo, useState } from 'react';
import type { Reading } from '../engine/index.ts';
import { demoCases } from './cases.ts';
import { Logo } from './Logo.tsx';
import { OwnCase } from './OwnCase.tsx';
import { ownTexts } from './ownText.ts';
import { Shared, sharedToken } from './Shared.tsx';
import { ShipmentView } from './ShipmentView.tsx';
import { linePath } from './Strip.tsx';
import { formatters, texts, tripTexts } from './text.ts';
import type { Lang, Side } from './text.ts';

const OWN = 'own';

function initial() {
  const q = new URLSearchParams(location.search);
  const lang = q.get('lang') ?? (navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en');
  return {
    caseId: q.get('case') === OWN ? OWN : (demoCases.find((c) => c.id === q.get('case'))?.id ?? demoCases[0]!.id),
    side: (q.get('side') === 'carrier' ? 'carrier' : 'exporter') as Side,
    lang: (lang === 'es' ? 'es' : 'en') as Lang,
  };
}

function Spark({ readings, maxGapMin }: { readings: Reading[]; maxGapMin: number }) {
  const first = readings[0]!.t;
  const last = readings.at(-1)!.t;
  // Each food has its own scale: the usual reading sits near the bottom.
  const usual = readings.map((r) => r.c).sort((a, b) => a - b)[readings.length >> 1]!;
  const d = linePath(readings, (t) => ((t - first) / (last - first)) * 96, (c) => 23 - (c - usual) * 3.2, maxGapMin * 60_000);
  return (
    <svg className="spark" viewBox="0 0 96 28" preserveAspectRatio="none" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export function App() {
  const [{ caseId, side, lang }, setView] = useState(initial);
  const [token, setToken] = useState(sharedToken);
  const t = texts[lang];
  const f = useMemo(() => formatters(lang), [lang]);
  const shipment = demoCases.find((c) => c.id === caseId);
  const onSide = (next: Side) => setView((v) => ({ ...v, side: next }));

  useEffect(() => {
    const follow = () => sharedToken() && setToken(sharedToken());
    addEventListener('hashchange', follow);
    return () => removeEventListener('hashchange', follow);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.side = token ? 'exporter' : side;
    history.replaceState(null, '', token ? `?lang=${lang}#shared=${token}` : `?${new URLSearchParams({ case: caseId, side, lang })}`);
  }, [caseId, side, lang, token]);

  return (
    <div className="page">
      <header>
        <span className="brand">
          <Logo />
          Reefer Witness
        </span>
        <div className="langs" role="group" aria-label={t.language}>
          {(['en', 'es'] as const).map((l) => (
            <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => setView((v) => ({ ...v, lang: l }))}>
              {l === 'en' ? 'English' : 'Español'}
            </button>
          ))}
        </div>
      </header>

      {token ? <main><Shared token={token} lang={lang} /></main> : <>
      <nav className="cases" aria-label={t.chooseCase}>
        {demoCases.map((c) => (
          <button key={c.id} type="button" aria-pressed={c.id === caseId} onClick={() => setView((v) => ({ ...v, caseId: c.id }))}>
            <Spark readings={c.input.cargo} maxGapMin={c.input.thresholds.maxGapMin} />
            <span>{t.caseTitles[c.id]}</span>
          </button>
        ))}
        <button type="button" className="own-tab" aria-pressed={caseId === OWN} onClick={() => setView((v) => ({ ...v, caseId: OWN }))}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v12M2 8h12" /></svg>
          <span>{ownTexts[lang].tab}</span>
        </button>
      </nav>

      {shipment && (
        <main>
          <ShipmentView key={shipment.id} shipment={shipment} sample side={side} onSide={onSide} t={tripTexts(t, lang, shipment)} o={ownTexts[lang]} f={f} />
          <footer>{t.footer}</footer>
        </main>
      )}
      {/* Stays mounted, so looking at a sample does not lose the person's files. */}
      <main hidden={caseId !== OWN}>
        <OwnCase lang={lang} side={side} onSide={onSide} active={caseId === OWN} />
      </main>
      </>}
    </div>
  );
}
