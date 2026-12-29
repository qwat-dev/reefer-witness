import { useEffect, useId, useState } from 'react';
import type { FormEvent } from 'react';
import { BackendError, deleteCase, listCases, signIn, signOut, signUp } from './backend.ts';
import type { BackendProblem, SavedCase, User } from './backend.ts';
import type { OwnTexts } from './ownText.ts';
import type { Formatters } from './text.ts';

const problemOf = (error: unknown): BackendProblem => (error instanceof BackendError ? error.problem : 'UNKNOWN');

function SignInForm({ o, onUser }: { o: OwnTexts; onUser: (user: User | null) => void }) {
  const [creating, setCreating] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<BackendProblem | null>(null);
  const id = useId();

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      onUser(await (creating ? signUp : signIn)(email.trim(), password));
    } catch (error) {
      setProblem(problemOf(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="account-form" onSubmit={submit}>
      <div className="field">
        <label htmlFor={`${id}e`}>{o.email}</label>
        <input id={`${id}e`} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor={`${id}p`}>{o.password}</label>
        <input id={`${id}p`} type="password" autoComplete={creating ? 'new-password' : 'current-password'} required minLength={creating ? 8 : 1} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} />
        {creating && <p className="help">{o.passwordHelp}</p>}
      </div>
      {problem && <p className="form-error" role="alert">{o.backend[problem]}</p>}
      <div className="actions">
        <button className="solid" disabled={busy}>{busy ? o.working : creating ? o.create : o.signIn}</button>
        <button type="button" className="link" onClick={() => { setCreating((v) => !v); setProblem(null); }}>{creating ? o.haveAccount : o.noAccount}</button>
      </div>
    </form>
  );
}

interface Props {
  o: OwnTexts;
  f: Formatters;
  user: User | null | undefined;
  onUser: (user: User | null) => void;
  onOpen: (id: string) => Promise<void>;
  onDeleted: (id: string) => void;
  /** Changes when the list must be read again. */
  listVersion: string;
}

export function Account({ o, f, user, onUser, onOpen, onDeleted, listVersion }: Props) {
  const [cases, setCases] = useState<SavedCase[] | null>(null);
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
        <SignInForm o={o} onUser={onUser} />
      </section>
    );
  }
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
        <ul className="saved">
          {cases.map((c) => (
            <li key={c.id}>
              {asking === c.id ? (
                <div>
                  <p>{o.confirmDelete(c.name)}</p>
                  <div className="actions">
                    <button type="button" className="outline" disabled={busy} onClick={() => run(async () => {
                      await deleteCase(c.id);
                      setCases((list) => list?.filter((x) => x.id !== c.id) ?? null);
                      setAsking(null);
                      onDeleted(c.id);
                    })}>{o.del}</button>
                    <button type="button" className="link" onClick={() => setAsking(null)}>{o.keep}</button>
                  </div>
                </div>
              ) : (
                <>
                  <button type="button" className="saved-open" aria-label={o.open(c.name)} disabled={busy} onClick={() => run(() => onOpen(c.id))}>
                    <span>{c.name}</span>
                    <small>{o.sealedAt(f.moment(Date.parse(c.sealed_at)))}</small>
                  </button>
                  <button type="button" className="link" aria-label={`${o.del} ${c.name}`} onClick={() => setAsking(c.id)}>{o.del}</button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="help">{o.signedInAs(user.email)}</p>
      <button type="button" className="link" disabled={busy} onClick={() => run(async () => {
        await signOut();
        onUser(null);
      })}>{o.signOut}</button>
    </section>
  );
}
