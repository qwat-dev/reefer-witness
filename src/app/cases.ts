import cargo1 from '../../cases/01-failure-at-sea/cargo.csv?raw';
import container1 from '../../cases/01-failure-at-sea/container.csv?raw';
import meta1 from '../../cases/01-failure-at-sea/case.json';
import cargo2 from '../../cases/02-warm-before-handover/cargo.csv?raw';
import container2 from '../../cases/02-warm-before-handover/container.csv?raw';
import meta2 from '../../cases/02-warm-before-handover/case.json';
import cargo3 from '../../cases/03-sensors-disagree/cargo.csv?raw';
import container3 from '../../cases/03-sensors-disagree/container.csv?raw';
import meta3 from '../../cases/03-sensors-disagree/case.json';
import cargo4 from '../../cases/04-late-arrival/cargo.csv?raw';
import container4 from '../../cases/04-late-arrival/container.csv?raw';
import meta4 from '../../cases/04-late-arrival/case.json';
import { analyze, chileNoticeDeadlines, parseCsv } from '../engine/index.ts';
import { noPapers } from './papers.ts';
import type { DocumentKind, PaperProblem, Papers } from './papers.ts';
import type { Analysis, CaseInput, Custodian, NoticeDeadlines } from '../engine/index.ts';

/** Chilean holidays in the sample season. */
const HOLIDAYS = ['2026-12-08', '2026-12-25', '2027-01-01'];

type Meta = Omit<typeof meta1, 'expected'>;

export interface DemoCase {
  id: string;
  input: CaseInput;
  analysis: Analysis;
  delivery: number;
  deadlines: NoticeDeadlines;
  route: { from: string; to: string };
  papers: Papers;
  /** What does not add up between the papers and the dates. */
  paperProblems: PaperProblem[];
}

/** Invented. "DEMO" cannot be a real container prefix: its fourth letter would have to be U, J or Z. */
function samplePapers(n: number, dates: Partial<Record<DocumentKind, string>>): Papers {
  const papers = noPapers();
  papers.references = { contract: 'DEMO-2026', booking: `DEMO-BK-0${n}`, billOfLading: `DEMO-BL-0${n}`, container: `DEMO000000${n}`, seal: `DEMO-SEAL-0${n}`, vessel: 'Demo Vessel', voyage: `00${n}W` };
  const numbers: Partial<Record<DocumentKind, string>> = { bookingConfirmation: papers.references.booking, billOfLading: papers.references.billOfLading, dus: `DEMO-DUS-0${n}` };
  for (const [kind, date] of Object.entries(dates) as [DocumentKind, string][]) {
    papers.documents[kind] = { number: numbers[kind] ?? '', date, sha256: '', fileName: '' };
  }
  return papers;
}

function build(meta: Meta, cargoCsv: string, containerCsv: string, papers: Papers): DemoCase {
  const input: CaseInput = {
    cargo: parseCsv(cargoCsv, { timeColumn: 'timestamp', tempColumn: 'temperature_c', unit: 'C' }),
    container: parseCsv(containerCsv, { timeColumn: 'timestamp', tempColumn: 'return_air_c', unit: 'C' }),
    legs: meta.legs.map((l) => ({ ...l, custodian: l.custodian as Custodian, start: Date.parse(l.start), end: Date.parse(l.end) })),
    thresholds: meta.thresholds,
    plannedDelivery: Date.parse(meta.plannedDelivery),
  };
  const delivery = input.legs.filter((l) => l.custodian === 'carrier').at(-1)!.end;
  return {
    id: meta.id,
    input,
    analysis: analyze(input),
    delivery,
    route: { from: meta.from, to: meta.to },
    papers,
    paperProblems: [],
    deadlines: chileNoticeDeadlines(new Date(delivery).toISOString().slice(0, 10), HOLIDAYS),
  };
}

/** Lets anyone try the form without files of their own. */
export const sampleFiles = { cargo: cargo1, container: container1, meta: meta1 };

export const demoCases: DemoCase[] = [
  build(meta1, cargo1, container1, samplePapers(1, { bookingConfirmation: '2026-11-10', dus: '2026-11-20', billOfLading: '2026-11-22' })),
  build(meta2, cargo2, container2, samplePapers(2, { bookingConfirmation: '2026-11-10', dus: '2026-11-20', billOfLading: '2026-11-22' })),
  build(meta3, cargo3, container3, samplePapers(3, { bookingConfirmation: '2026-11-10', dus: '2026-11-20', billOfLading: '2026-11-22', survey: '2026-12-15' })),
  build(meta4, cargo4, container4, samplePapers(4, { bookingConfirmation: '2026-11-10', dus: '2026-11-20', billOfLading: '2026-11-22', arrivalNotice: '2026-12-27' })),
];
