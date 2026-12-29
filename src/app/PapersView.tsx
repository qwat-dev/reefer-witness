import { useState } from 'react';
import type { ChangeEvent } from 'react';
import type { FindingCode } from '../engine/index.ts';
import { Field } from './OwnCase.tsx';
import type { OwnTexts } from './ownText.ts';
import { DOCUMENTS, neededDocuments, REFERENCES } from './papers.ts';
import type { DocumentKind, Paper, PaperProblem, Papers } from './papers.ts';
import type { Formatters } from './text.ts';

async function sha256(file: File): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const blank: Paper = { number: '', date: '', sha256: '', fileName: '' };

export function PapersForm({ papers, onChange, o }: { papers: Papers; onChange: (papers: Papers) => void; o: OwnTexts }) {
  const [failed, setFailed] = useState<DocumentKind | null>(null);
  const setDocument = (kind: DocumentKind, paper: Paper | undefined) => {
    const documents = { ...papers.documents };
    if (paper) documents[kind] = paper;
    else delete documents[kind];
    onChange({ ...papers, documents });
  };
  async function choose(kind: DocumentKind, paper: Paper, e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setDocument(kind, { ...paper, sha256: await sha256(file), fileName: file.name.slice(0, 120) });
      setFailed(null);
    } catch {
      setFailed(kind);
    }
  }
  return (
    <fieldset>
      <legend>{o.papers}</legend>
      <p className="help">{o.papersHelp}</p>
      <div className="fields three">
        {REFERENCES.map((key) => (
          <Field key={key} label={o.reference[key]}>
            {(id) => <input id={id} maxLength={60} autoComplete="off" value={papers.references[key]} onChange={(e) => onChange({ ...papers, references: { ...papers.references, [key]: e.target.value } })} />}
          </Field>
        ))}
      </div>
      <ul className="papers">
        {DOCUMENTS.map((kind) => {
          const paper = papers.documents[kind];
          return (
            <li key={kind}>
              <label className="check">
                <input type="checkbox" checked={paper !== undefined} onChange={(e) => setDocument(kind, e.target.checked ? blank : undefined)} />
                <span>{o.document[kind].name}</span>
              </label>
              {paper && (
                <div className="fields three">
                  <Field label={o.docNumber}>{(id) => <input id={id} maxLength={60} value={paper.number} onChange={(e) => setDocument(kind, { ...paper, number: e.target.value })} />}</Field>
                  <Field label={o.docDate}>{(id) => <input id={id} type="date" value={paper.date} onChange={(e) => setDocument(kind, { ...paper, date: e.target.value })} />}</Field>
                  <Field label={o.docFile} note={o.optional}>
                    {(id) => (
                      <div className="file-pick">
                        <input id={`${id}f`} type="file" onChange={(e) => choose(kind, paper, e)} />
                        <label htmlFor={`${id}f`} id={id} className="outline">{paper.fileName || o.addFile}</label>
                      </div>
                    )}
                  </Field>
                </div>
              )}
              {failed === kind && <p className="form-error" role="alert">{o.hashFailed}</p>}
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

/** Says which container the chart belongs to, and how complete its papers are. */
export function Identity({ papers, cargo, route, codes, sample, o }: {
  papers: Papers; cargo: string; route: { from: string; to: string }; codes: FindingCode[]; sample: boolean; o: OwnTexts;
}) {
  const { container, vessel, voyage, ...rest } = papers.references;
  const needed = neededDocuments(codes);
  const have = needed.filter((d) => papers.documents[d]).length;
  const facts: [string, string][] = [
    [o.product, cargo],
    [o.route, [route.from, route.to].filter(Boolean).join(' – ')],
    [o.vesselVoyage, [vessel, voyage].filter((s) => s.trim()).join(' / ')],
    [o.short.booking, rest.booking],
    [o.short.billOfLading, rest.billOfLading],
    [o.short.seal, rest.seal],
  ];
  const known = facts.filter(([, value]) => value.trim() !== '');
  return (
    <div className="identity">
      <div className="identity-main">
        <p>{sample ? o.sampleContainer : o.short.container}</p>
        <p className={container.trim() ? 'container-number' : 'container-number none'}>{container.trim().toUpperCase() || o.noContainer}</p>
      </div>
      <a href="#documents" className="outline">{o.documentCount(have, needed.length)}</a>
      {known.length > 0 && <dl>{known.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
    </div>
  );
}

export function PapersReport({ papers, codes, problems, o, f }: {
  papers: Papers; codes: FindingCode[]; problems: PaperProblem[]; o: OwnTexts; f: Formatters;
}) {
  const needed = neededDocuments(codes);
  const shown = DOCUMENTS.filter((d) => needed.includes(d) || papers.documents[d]);
  const references = REFERENCES.filter((r) => papers.references[r].trim() !== '');
  return (
    <section className="seal papers-report" id="documents">
      <div>
        <h2>{o.toCollect}</h2>
        <p className="help">{o.toCollectHelp}</p>
        {references.length > 0 && (
          <dl>
            {references.map((r) => [<dt key={r}>{o.reference[r]}</dt>, <dd key={`${r}v`}>{papers.references[r]}</dd>])}
          </dl>
        )}
      </div>
      <div>
        {problems.length > 0 && (
          <div className="form-error">
            <p>{o.mismatch}</p>
            <ul>{problems.map((p) => <li key={p}>{o.paperProblem[p]}</li>)}</ul>
          </div>
        )}
        <ul className="papers">
          {shown.map((kind) => {
            const paper = papers.documents[kind];
            return (
              <li key={kind}>
                <p className="paper-name"><span>{o.document[kind].name}</span><span className={`holder ${paper ? 'carrier' : ''}`}>{paper ? o.have : o.missing}</span></p>
                <p className="help">{o.document[kind].proves}</p>
                {paper && (paper.number || paper.date) && <p>{[paper.number, paper.date && f.longDay(Date.parse(paper.date))].filter(Boolean).join(', ')}</p>}
                {paper?.sha256 && <code>{paper.sha256}</code>}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
