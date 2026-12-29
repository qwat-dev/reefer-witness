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
import type { Cargo } from './products.ts';
import type { Analysis, CaseInput, Custodian, NoticeDeadlines, Thresholds } from '../engine/index.ts';

/** Chilean holidays in the sample season. */
const HOLIDAYS = ['2026-12-08', '2026-12-25', '2027-01-01'];

type Meta = Omit<typeof meta1, 'expected' | 'thresholds'> & { thresholds: Thresholds };

export interface DemoCase {
  id: string;
  input: CaseInput;
  analysis: Analysis;
  delivery: number;
  /** The calendar day of the delivery, where it was written. Deadlines count from it. */
  deliveryDay: string;
  deadlines: NoticeDeadlines;
  cargo: Cargo;
  route: { from: string; to: string };
  papers: Papers;
  /** What does not add up between the papers and the dates. */
  paperProblems: PaperProblem[];
}

/**
 * Invented numbers in the usual formats. RWSU had no owner in the BIC register on 2026-12-29,
 * so these containers pass the check digit without pointing at a real one.
 */
function samplePapers(numbers: { container: string; booking: string; bill: string; seal: string; vessel: string; voyage: string; dus: string }, dates: Partial<Record<DocumentKind, string>>): Papers {
  const papers = noPapers();
  const { container, booking, bill, seal, vessel, voyage, dus } = numbers;
  papers.references = { contract: 'SC-26-0418', booking, billOfLading: bill, container, seal, vessel, voyage };
  const printed: Partial<Record<DocumentKind, string>> = { bookingConfirmation: booking, billOfLading: bill, dus };
  for (const [kind, date] of Object.entries(dates) as [DocumentKind, string][]) {
    papers.documents[kind] = { number: printed[kind] ?? '', date, sha256: '', fileName: '' };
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
    deliveryDay: new Date(delivery).toISOString().slice(0, 10),
    cargo: { product: meta.product, productName: '' },
    route: { from: meta.from, to: meta.to },
    papers,
    paperProblems: [],
    deadlines: chileNoticeDeadlines(new Date(delivery).toISOString().slice(0, 10), HOLIDAYS),
  };
}

const EXPORT = { bookingConfirmation: '2026-11-10', dus: '2026-11-20', billOfLading: '2026-11-22' };

export const demoCases: DemoCase[] = [
  build(meta1, cargo1, container1, samplePapers({ container: 'RWSU4829157', booking: '261148203', bill: 'SAISHA2611482', seal: 'CL4829156', vessel: 'Austral Horizon', voyage: '647W', dus: '9418273-6' }, { ...EXPORT, loadingRecord: '2026-11-20', sanitary: '2026-11-20' })),
  build(meta2, cargo2, container2, samplePapers({ container: 'RWSU6130472', booking: '261153718', bill: 'SVEYOK2611537', seal: 'CL4830742', vessel: 'Pacific Lantern', voyage: '112N', dus: '9420651-1' }, EXPORT)),
  build(meta3, cargo3, container3, samplePapers({ container: 'RWSU2705861', booking: '261160945', bill: 'SAIRTM2611609', seal: 'CL4831398', vessel: 'Andes Meridian', voyage: '083E', dus: '9423907-K' }, { ...EXPORT, loadingRecord: '2026-11-20', survey: '2026-12-20' })),
  build(meta4, cargo4, container4, samplePapers({ container: 'RWSU9053214', booking: '261172386', bill: 'SAIPUS2611723', seal: 'CL4833061', vessel: 'Southern Compass', voyage: '209W', dus: '9426148-4' }, { ...EXPORT, arrivalNotice: '2027-01-03' })),
];

/** Lets anyone try the form without files of their own. */
export const sampleFiles = { cargo: cargo1, container: container1, meta: meta1, papers: demoCases[0]!.papers };
