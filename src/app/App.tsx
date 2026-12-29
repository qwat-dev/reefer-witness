import { useEffect, useMemo, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { Account } from './Account.tsx';
import { HOME, LOGIN, MISSING, OWN, SIGNUP, pathOf, readPlace, rememberedLang, rememberLang } from './address.ts';
import type { PageId } from './address.ts';
import { currentUser, hasBackend } from './backend.ts';
import type { User } from './backend.ts';
import { sampleCase, sampleFleet } from './cases.ts';
import { Finder } from './Finder.tsx';
import { Home } from './Home.tsx';
import { homeTexts } from './homeText.ts';
import { Logo } from './Logo.tsx';
import { OwnCase } from './OwnCase.tsx';
import { ownTexts } from './ownText.ts';
import { Shared, sharedToken } from './Shared.tsx';
import { ShipmentView } from './ShipmentView.tsx';
import { formatters, texts, tripTexts } from './text.ts';
import type { Lang, Side } from './text.ts';

const place = () => readPlace(location.pathname, location.search, sampleFleet);

function initial() {
  const { page, lang: asked, side } = place();
  const lang = asked ?? rememberedLang() ?? navigator.language.toLowerCase();
  return { page, side: (side === 'carrier' ? 'carrier' : 'exporter') as Side, lang: (lang.startsWith('es') ? 'es' : 'en') as Lang };
}

export function App() {
  const [{ page, side, lang }, setView] = useState(initial);
  const [token, setToken] = useState(sharedToken);
  /** Undefined until the session has been checked. */
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const t = texts[lang];
  const h = homeTexts[lang];
  const f = useMemo(() => formatters(lang), [lang]);
  const shipment = useMemo(() => sampleCase(page), [page]);
  const onSide = (next: Side) => setView((v) => ({ ...v, side: next }));
  const entering = page === LOGIN || page === SIGNUP;
  const account = page === OWN || entering;

  /** Every page has its own address, so the browser's Back button works. */
  function go(next: PageId) {
    if (next === page && !token) return scrollTo({ top: 0 });
    history.pushState(null, '', pathOf(next, sampleFleet));
    setToken(null);
    setView((v) => ({ ...v, page: next }));
    scrollTo({ top: 0 });
  }

  useEffect(() => {
    const follow = () => {
      setToken(sharedToken());
      setView((v) => ({ ...v, page: place().page }));
    };
    addEventListener('popstate', follow);
    addEventListener('hashchange', follow);
    return () => {
      removeEventListener('popstate', follow);
      removeEventListener('hashchange', follow);
    };
  }, []);

  useEffect(() => {
    // Old addresses become the short ones. A section such as "#notice" stays.
    // An unknown one stays too, so the person can correct it.
    if (page === MISSING && !token) return;
    history.replaceState(null, '', token ? `/shared#${token}` : `${pathOf(page, sampleFleet)}${location.hash}`);
  }, [page, token]);

  useEffect(() => {
    document.documentElement.lang = lang;
    rememberLang(lang);
  }, [lang]);
  useEffect(() => {
    document.documentElement.dataset.side = token || entering ? 'exporter' : side;
  }, [side, token, entering]);
  useEffect(() => {
    const name = shipment ? shipment.papers.references.container : page === OWN ? h.nav.analyze : page === MISSING ? h.missing.title : entering ? h.nav.login : '';
    document.title = name && !token ? `${name} – Reefer Witness` : 'Reefer Witness';
  }, [shipment, page, token, h]);

  useEffect(() => {
    if (!account || !hasBackend || user !== undefined) return;
    let current = true;
    currentUser().then((u) => current && setUser(u), () => current && setUser(null));
    return () => {
      current = false;
    };
  }, [account, user]);
  useEffect(() => {
    if (entering && user) go(OWN);
  }, [entering, user]);

  const Go = ({ to, className, current, children }: { to: PageId; className?: string; current?: boolean; children: ReactNode }) => (
    <a
      href={pathOf(to, sampleFleet)}
      className={className}
      aria-current={current ? 'page' : undefined}
      onClick={(e: MouseEvent) => {
        // New tabs and windows are the browser's business.
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        go(to);
      }}
    >{children}</a>
  );

  return (
    <div className="page">
      <header>
        <Go to={HOME} className="brand"><Logo />Reefer Witness</Go>
        <nav aria-label={h.nav.menu}>
          <Go to={sampleFleet[0]!.id} current={shipment !== null && !token}>{h.nav.samples}</Go>
          <Go to={OWN} current={page === OWN && !token}>{user ? h.nav.mine : h.nav.analyze}</Go>
          {hasBackend && !user && <Go to={LOGIN} current={entering && !token}>{h.nav.login}</Go>}
        </nav>
        <div className="langs" role="group" aria-label={t.language}>
          {(['en', 'es'] as const).map((l) => (
            <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => setView((v) => ({ ...v, lang: l }))}>
              {l === 'en' ? 'English' : 'Español'}
            </button>
          ))}
        </div>
      </header>

      {token ? <main><Shared token={token} lang={lang} /></main> : <>
      {page === HOME && <main><Home side={side} onSide={onSide} f={f} Go={Go} /></main>}
      {page === MISSING && (
        <main>
          <div className="own-head">
            <h1>{h.missing.title}</h1>
            <p>{h.missing.body}</p>
            <div className="actions">
              <Go to={sampleFleet[0]!.id} className="solid">{h.missing.samples}</Go>
              <Go to={HOME} className="outline">{h.missing.home}</Go>
            </div>
          </div>
        </main>
      )}
      {entering && (
        <main className="login">
          <div>
            <h1>{h.loginTitle}</h1>
            <p className="lead">{page === SIGNUP ? h.signupBody : h.loginBody}</p>
          </div>
          {hasBackend && !user && <Account key={page} o={ownTexts[lang]} f={f} user={user} onUser={setUser} start={page === SIGNUP ? 'create' : 'signIn'} />}
        </main>
      )}
      {shipment && (
        <main>
          <Finder items={sampleFleet} current={shipment.id} onOpen={go} f={f} />
          <ShipmentView key={shipment.id} shipment={shipment} sample side={side} onSide={onSide} t={tripTexts(t, lang, shipment)} o={ownTexts[lang]} f={f} />
          <footer>{t.footer}</footer>
        </main>
      )}
      {/* Stays mounted, so looking at a sample does not lose the person's files. */}
      <main hidden={page !== OWN}>
        <OwnCase lang={lang} side={side} onSide={onSide} user={user} onUser={setUser} />
      </main>
      </>}
    </div>
  );
}
