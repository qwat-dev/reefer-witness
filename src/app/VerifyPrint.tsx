/** Lets a third party check a fingerprint they received by another route. Nothing leaves the page. */
import { useState } from 'react';
import { readPrint } from '../feeds/seal.ts';
import { claimTexts } from './claimText.ts';
import { Field } from './OwnCase.tsx';
import type { Lang } from './text.ts';

/** `match` returns what the fingerprint covers, in words, or null when it belongs to nothing here. */
export function VerifyPrint({ match, lang }: { match: (print: string) => string | null; lang: Lang }) {
  const c = claimTexts[lang];
  const [text, setText] = useState('');
  const print = readPrint(text);
  const found = print && match(print);
  return (
    <details className="verify">
      <summary>{c.verify}</summary>
      <p className="help">{c.verifyHelp}</p>
      <Field label={c.verifyField}>{(id) => <input id={id} autoComplete="off" spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} />}</Field>
      <p role="status" className={!print ? 'help' : found ? 'verdict-line matched' : 'verdict-line broken'}>{text.trim() !== '' && (!print ? c.verifyInvalid : found ?? c.verifyNone)}</p>
    </details>
  );
}
