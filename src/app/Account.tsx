import { useEffect, useId, useState } from 'react';
import type { FormEvent } from 'react';
import { BackendError, deleteCase, listCases, requestReset, resetPassword, sendCode, signIn, signOut, signUp, verifyEmail } from './backend.ts';
import type { BackendProblem, ListedCase, User } from './backend.ts';
import { AlertTags, FleetFilter } from './Finder.tsx';
import { hasAlert, hasText } from './finder.ts';
import type { AlertFilter } from './finder.ts';
import { finderTexts } from './finderText.ts';
import { cargoName } from './products.ts';
import type { OwnTexts } from './ownText.ts';
import type { Formatters } from './text.ts';

const problemOf = (error: unknown): BackendProblem => (error instanceof BackendError ? error.problem : 'UNKNOWN');

type Mode = 'create' | 'verify' | 'signIn' | 'forgot' | 'sent' | 'reset';

/** From the emailed link. Read once, before the app rewrites the address without it. */
const linkToken = new URLSearchParams(location.search).get('token');
let linkUsed = false;

/** The six digits that arrive by email. */
export function CodeField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (code: string) => void }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} className="code" inputMode="numeric" autoComplete="one-time-code" autoFocus required pattern="[0-9]{6}" value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))} />
    </div>
  );
}

function SignInForm({ o, onUser, start }: { o: OwnTexts; onUser: (user: User | null) => void; start: Mode }) {
  const [mode, setMode] = useState<Mode>(() => (linkToken !== null && !linkUsed ? 'reset' : start));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<BackendProblem | null>(null);
  const [changed, setChanged] = useState(false);
  const id = useId();
  const choosing = mode === 'create' || mode === 'reset';

  function go(next: Mode) {
    setMode(next);
    setProblem(null);
    setChanged(false);
    setCode('');
  }

  /** The password stays in this form, so the person signs in as soon as the address is verified. */
  async function enter() {
    try {
      onUser(await signIn(email.trim(), password));
    } catch (error) {
      if (problemOf(error) !== 'NOT_VERIFIED') throw error;
      await sendCode(email.trim());
      go('verify');
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      if (mode === 'forgot') {
        await requestReset(email.trim(), `${location.origin}/login`);
        go('sent');
      } else if (mode === 'reset') {
        await resetPassword(linkToken!, password);
        linkUsed = true;
        setPassword('');
        go('signIn');
        setChanged(true);
      } else if (mode === 'create') {
        await signUp(email.trim(), password);
        go('verify');
      } else if (mode === 'verify') {
        await verifyEmail(email.trim(), code);
        go('signIn');
        await enter();
      } else await enter();
    } catch (error) {
      const failure = problemOf(error);
      if (failure === 'LINK_EXPIRED') {
        linkUsed = true;
        setMode('forgot');
      }
      setProblem(failure);
    } finally {
      setBusy(false);
    }
  }

  if (mode === 'sent') {
    return (
      <div className="account-form">
        <p role="status">{o.linkSent}</p>
        <button type="button" className="link" onClick={() => go('signIn')}>{o.backToSignIn}</button>
      </div>
    );
  }

  if (mode === 'verify') {
    return (
      <form className="account-form" onSubmit={submit}>
        <p role="status">{o.codeSent(email.trim())}</p>
        <CodeField id={`${id}c`} label={o.code} value={code} onChange={setCode} />
        <p className="help">{o.codeHelp}</p>
        {problem && <p className="form-error" role="alert">{o.backend[problem]}</p>}
        <div className="actions">
          <button className="solid" disabled={busy}>{busy ? o.working : o.activate}</button>
          <button type="button" className="link" disabled={busy} onClick={async () => {
            setBusy(true);
            setProblem(null);
            setCode('');
            await sendCode(email.trim()).catch((error: unknown) => setProblem(problemOf(error)));
            setBusy(false);
          }}>{o.sendAgain}</button>
          <button type="button" className="link" onClick={() => go('create')}>{o.otherEmail}</button>
        </div>
      </form>
    );
  }

  const action = { create: o.create, signIn: o.signIn, forgot: o.sendLink, reset: o.changePassword }[mode];
  return (
    <form className="account-form" onSubmit={submit}>
      {changed && <p role="status">{o.passwordChanged}</p>}
      {mode === 'reset' && <p>{o.newPasswordTitle}</p>}
      {mode !== 'reset' && (
        <div className="field">
          <label htmlFor={`${id}e`}>{o.email}</label>
          <input id={`${id}e`} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
      )}
      {mode !== 'forgot' && (
        <div className="field">
          <label htmlFor={`${id}p`}>{mode === 'reset' ? o.newPassword : o.password}</label>
          <input id={`${id}p`} type="password" autoFocus={mode === 'reset'} autoComplete={choosing ? 'new-password' : 'current-password'} required minLength={choosing ? 12 : 1} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} />
          {choosing && <p className="help">{o.passwordHelp}</p>}
        </div>
      )}
      {problem && <p className="form-error" role="alert">{o.backend[problem]}</p>}
      <div className="actions">
        <button className="solid" disabled={busy}>{busy ? o.working : action}</button>
        {mode === 'create' && <button type="button" className="link" onClick={() => go('signIn')}>{o.haveAccount}</button>}
        {mode === 'signIn' && <button type="button" className="link" onClick={() => go('create')}>{o.noAccount}</button>}
        {mode === 'forgot' && <button type="button" className="link" onClick={() => go('signIn')}>{o.backToSignIn}</button>}
      </div>
      {mode === 'signIn' && <button type="button" className="link" onClick={() => go('forgot')}>{o.forgot}</button>}
    </form>
  );
}

interface Props {
  o: OwnTexts;
  f: Formatters;
  user: User | null | undefined;
  onUser: (user: User | null) => void;
  /** Without these, the person only signs in here. */
  onOpen?: (id: string) => Promise<void>;
  onDeleted?: (id: string) => void;
  /** Changes when the list must be read again. */
  listVersion?: string;
  start?: Mode;
}

export function Account({ o, f, user, onUser, onOpen, onDeleted, listVersion, start = 'create' }: Props) {
  const [cases, setCases] = useState<ListedCase[] | null>(null);
  const [text, setText] = useState('');
  const [alert, setAlert] = useState<AlertFilter>('all');
  const [asking, setAsking] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<BackendProblem | null>(null);
  const [attempt, setAttempt] = useState(0);
  const userId = user?.id;

  const fail = (error: unknown) => {
    const code = problemOf(error);
    if (code === 'SIGNED_OUT') onUser(null);
    setProblem(code);
  };

  useEffect(() => {
    setCases(null);
    setProblem(null);
    if (!userId) return;
    let current = true;
    listCases().then((list) => current && setCases(list), (error) => current && fail(error));
    return () => {
      current = false;
    };
  }, [userId, listVersion, attempt]);

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      await action();
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  }

  if (user === undefined) return <section><h2>{o.account}</h2><p className="help" role="status">{o.checking}</p></section>;
  if (user === null) {
    return (
      <section>
        <h2>{o.account}</h2>
        <p className="help">{problem ? o.backend[problem] : o.accountHelp}</p>
        <SignInForm o={o} onUser={onUser} start={start} />
      </section>
    );
  }
  const shown = cases?.filter((c) => hasText(c, text) || c.name.toLowerCase().includes(text.trim().toLowerCase())).filter((c) => hasAlert(c, alert)) ?? [];
  return (
    <section>
      <h2>{o.savedCases}</h2>
      {problem && (
        <p className="form-error" role="alert">
          {o.backend[problem]} {!cases && <button type="button" className="link" onClick={() => setAttempt((n) => n + 1)}>{o.retry}</button>}
        </p>
      )}
      {!cases && !problem && <p className="help" role="status">{o.working}</p>}
      {cases?.length === 0 && <p className="empty">{o.noSaved}</p>}
      {cases && cases.length > 0 && (
        <>
        {cases.length > 1 && <FleetFilter items={cases} text={text} alert={alert} onText={setText} onAlert={setAlert} lang={f.lang} />}
        {shown.length === 0 && <p className="empty">{finderTexts[f.lang].nothing}</p>}
        <ul className="saved">
          {shown.map((c) => (
            <li key={c.id}>
              {asking === c.id ? (
                <div>
                  <p>{o.confirmDelete(c.name)}</p>
                  <div className="actions">
                    <button type="button" className="outline" disabled={busy} onClick={() => run(async () => {
                      await deleteCase(c.id);
                      setCases((list) => list?.filter((x) => x.id !== c.id) ?? null);
                      setAsking(null);
                      onDeleted?.(c.id);
                    })}>{o.del}</button>
                    <button type="button" className="link" onClick={() => setAsking(null)}>{o.keep}</button>
                  </div>
                </div>
              ) : (
                <>
                  <button type="button" className="saved-open" aria-label={o.open(c.name)} disabled={busy} onClick={() => run(async () => onOpen?.(c.id))}>
                    <span>{c.name}</span>
                    {(c.container || c.cargo.product) && <small>{[c.container.toUpperCase(), cargoName(c.cargo, f.lang)].filter(Boolean).join(', ')}</small>}
                    <small>{o.sealedAt(f.moment(Date.parse(c.sealed_at)))}</small>
                    <AlertTags alerts={c.alerts} lang={f.lang} />
                  </button>
                  <button type="button" className="link" aria-label={`${o.del} ${c.name}`} onClick={() => setAsking(c.id)}>{o.del}</button>
                </>
              )}
            </li>
          ))}
        </ul>
        </>
      )}
      <p className="help">{o.signedInAs(user.email)}</p>
      <button type="button" className="link" disabled={busy} onClick={() => run(async () => {
        await signOut();
        onUser(null);
      })}>{o.signOut}</button>
    </section>
  );
}
