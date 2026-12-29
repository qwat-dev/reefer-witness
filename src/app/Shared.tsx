/** A sealed case opened from a link, and the panel that creates that link. */
import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { CodeField } from './Account.tsx';
import { BackendError, createShare, currentUser, openShared, recipientOf, revokeShare, sendPin, shareOf, signInWithPin, signOut } from './backend.ts';
import type { BackendProblem, Share, SharedCase, User } from './backend.ts';
import type { DemoCase } from './cases.ts';
import { claimTexts } from './claimText.ts';
import { sha256Hex } from './hash.ts';
import { buildOwnCase } from './own.ts';
import { Field } from './OwnCase.tsx';
import { ownCaseTexts, ownTexts } from './ownText.ts';
import { ShipmentView } from './ShipmentView.tsx';
import { formatters, texts } from './text.ts';
import type { Lang } from './text.ts';
import { VerifyPrint } from './VerifyPrint.tsx';

const TOKEN = /^#(?:shared=)?([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/;
/** The token travels after "#", which browsers never send to a server or to other sites. */
export const sharedToken = (): string | null => TOKEN.exec(location.hash)?.[1] ?? null;
const linkFor = (token: string) => `${location.origin}/shared#${token}`;

const problemOf = (e: unknown): BackendProblem => (e instanceof BackendError ? e.problem : 'UNKNOWN');

export function SharePanel({ caseId, lang }: { caseId: string; lang: Lang }) {
  const c = claimTexts[lang];
  const o = ownTexts[lang];
  const f = formatters(lang);
  /** Undefined until it has been looked up. */
  const [share, setShare] = useState<Share | null | undefined>(undefined);
  const [recipient, setRecipient] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<BackendProblem | null>(null);
  const [copied, setCopied] = useState<boolean | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setProblem(null);
    shareOf(caseId).then((s) => current && setShare(s), (e) => current && setProblem(problemOf(e)));
    return () => {
      current = false;
    };
  }, [caseId, attempt]);

  async function run(action: () => Promise<Share | null>) {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    setCopied(null);
    try {
      setShare(await action());
    } catch (e) {
      setProblem(problemOf(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="share">
      <h3>{c.share}</h3>
      <p className="help">{c.shareHelp}</p>
      {problem && <p className="form-error" role="alert">{o.backend[problem]}{share === undefined && <> <button type="button" className="link" onClick={() => setAttempt((n) => n + 1)}>{o.retry}</button></>}</p>}
      {share === undefined && !problem && <p className="help" role="status">{o.working}</p>}
      {share === null && (
        <form className="account-form" onSubmit={(e) => {
          e.preventDefault();
          void run(() => createShare(caseId, recipient));
        }}>
          <Field label={c.recipient}>{(id) => <input id={id} type="email" required maxLength={254} value={recipient} onChange={(e) => setRecipient(e.target.value)} />}</Field>
          <button className="outline" disabled={busy}>{busy ? o.working : c.createLink}</button>
        </form>
      )}
      {share && (
        <>
          <Field label={c.linkField}>{(id) => <input id={id} readOnly value={linkFor(share.token)} onFocus={(e) => e.target.select()} />}</Field>
          <p>{c.onlyFor(share.recipient ?? '')}</p>
          <p className="help">{c.linkUntil(f.longDay(Date.parse(share.expires_at)))}</p>
          <div className="actions">
            <button type="button" className="solid" onClick={() => navigator.clipboard.writeText(linkFor(share.token)).then(() => setCopied(true), () => setCopied(false))}>{copied ? c.copied : c.copy}</button>
            <button type="button" className="outline" disabled={busy} onClick={() => run(async () => { await revokeShare(share.id); return null; })}>{c.revoke}</button>
          </div>
          {copied === false && <p className="form-error" role="alert">{c.copyFailed}</p>}
        </>
      )}
    </div>
  );
}

interface Opened {
  row: SharedCase;
  shipment: DemoCase;
  intact: boolean;
  /** Set only when the owner opens their own link. */
  recipient: string | null;
}

async function open(token: string): Promise<Opened | null> {
  const [row, recipient] = await Promise.all([openShared(token), recipientOf(token)]);
  if (!row) return null;
  const same = async (text: string | null, print: string | null) => (text === null ? print === null : (await sha256Hex(new TextEncoder().encode(text))) === print);
  const intact = (await same(row.cargo_csv, row.cargo_sha256)) && (await same(row.container_csv, row.container_sha256));
  return { row, shipment: buildOwnCase(row.details, row.cargo_csv, row.container_csv), intact, recipient };
}

/** Asks for the address, then for the PIN sent to it. */
function PinForm({ lang, onUser }: { lang: Lang; onUser: (user: User | null) => void }) {
  const c = claimTexts[lang];
  const o = ownTexts[lang];
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<BackendProblem | null>(null);

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    await action().catch((e: unknown) => setProblem(problemOf(e)));
    setBusy(false);
  }
  const request = () => run(async () => {
    setPin('');
    await sendPin(email.trim());
    setSent(true);
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    void (sent ? run(async () => onUser(await signInWithPin(email.trim(), pin))) : request());
  }

  return (
    <form className="account-form" onSubmit={submit}>
      {sent
        ? <><p role="status">{c.pinSent(email.trim())}</p><CodeField id="pin" label={c.pin} value={pin} onChange={setPin} /></>
        : <Field label={o.email}>{(id) => <input id={id} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>}
      {problem && <p className="form-error" role="alert">{o.backend[problem]}</p>}
      <div className="actions">
        <button className="solid" disabled={busy}>{busy ? o.working : sent ? c.openCase : c.sendPin}</button>
        {sent && <button type="button" className="link" disabled={busy} onClick={request}>{o.sendAgain}</button>}
        {sent && <button type="button" className="link" onClick={() => setSent(false)}>{o.otherEmail}</button>}
      </div>
    </form>
  );
}

export function Shared({ token, lang }: { token: string; lang: Lang }) {
  const c = claimTexts[lang];
  const o = ownTexts[lang];
  const f = formatters(lang);
  /** Undefined until the session has been read. */
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [opened, setOpened] = useState<Opened | null | undefined>(undefined);
  const [problem, setProblem] = useState<BackendProblem | null>(null);
  const [checked, setChecked] = useState<{ name: string; ok: boolean } | null>(null);

  useEffect(() => {
    currentUser().then(setUser, (e) => setProblem(problemOf(e)));
  }, []);

  useEffect(() => {
    let current = true;
    setOpened(undefined);
    if (!user) return;
    setProblem(null);
    open(token).then((x) => current && setOpened(x), (e) => current && setProblem(problemOf(e)));
    return () => {
      current = false;
    };
  }, [token, user]);

  if (!opened || !user) {
    const asking = !problem && (user === null || opened === null);
    return (
      <div className="own-head">
        <h1>{c.sealedCase}</h1>
        <p role="status">{problem ? o.backend[problem] : user === null ? c.locked : opened === null ? c.sharedGone(user?.email ?? '') : c.opening}</p>
        {asking && <PinForm lang={lang} onUser={setUser} />}
        {problem && <a className="outline" href="/">{c.home}</a>}
      </div>
    );
  }

  const { row, shipment, intact, recipient } = opened;
  const prints = [row.cargo_sha256, row.container_sha256];
  async function compare(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) setChecked({ name: file.name, ok: prints.includes(await sha256Hex(await file.arrayBuffer())) });
  }
  const t = ownCaseTexts(texts[lang], lang, shipment);
  return (
    <>
      {recipient && <p className="owner-note" role="note">{c.ownLink(recipient)}</p>}
      <ShipmentView shipment={shipment} sample={false} side="exporter" onSide={() => {}} t={t} o={o} f={f} shared={{ title: c.sharedTitle(row.name), intro: c.sharedIntro }}>
        <section className="seal">
          <div>
            <h2>{c.integrity}</h2>
            <p className="help">{c.integrityHelp}</p>
            <p className="help">{c.availableUntil(f.longDay(Date.parse(row.expires_at)))}</p>
          </div>
          <div>
            <p className={intact ? 'verdict-line' : 'verdict-line broken'} role="status">{intact ? c.intact : c.changed}</p>
            <p>{o.sealedAt(f.moment(Date.parse(row.sealed_at)))}</p>
            {(['cargo', 'container'] as const).map((field, i) => prints[i] && <div key={field}><p className="help">{o.fingerprint[field]}</p><code>{prints[i]}</code></div>)}
            <p className="help">{c.compareHelp}</p>
            <div className="file-pick">
              <input id="compare" type="file" onChange={compare} />
              <label htmlFor="compare" className="outline">{c.compare}</label>
            </div>
            {checked && <p className={checked.ok ? 'verdict-line' : 'verdict-line broken'} role="status">{checked.ok ? c.matches(checked.name) : c.noMatch}</p>}
            <VerifyPrint
              lang={lang}
              match={(print) => {
                const field = (['cargo', 'container'] as const)[prints.indexOf(print)];
                return field && intact ? c.verifyFile(o.fingerprint[field]) : null;
              }}
            />
          </div>
        </section>
      </ShipmentView>
      <p className="help guest">{o.signedInAs(user.email)} <button type="button" className="link" onClick={() => signOut().then(() => setUser(null), (e) => setProblem(problemOf(e)))}>{o.signOut}</button></p>
      <footer>{t.footer} <a href="/">{c.home}</a></footer>
    </>
  );
}
