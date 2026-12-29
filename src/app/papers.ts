/** The paper trail of a shipment: its identifiers, its documents, and what does not add up between them. */
import type { FindingCode } from '../engine/index.ts';

export const REFERENCES = ['contract', 'booking', 'billOfLading', 'container', 'seal', 'vessel', 'voyage'] as const;
export type Reference = (typeof REFERENCES)[number];

export const DOCUMENTS = ['bookingConfirmation', 'loadingRecord', 'sanitary', 'dus', 'billOfLading', 'delayNotice', 'arrivalNotice', 'maintenance', 'survey'] as const;
export type DocumentKind = (typeof DOCUMENTS)[number];

export interface Paper {
  /** Number printed on the document. */
  number: string;
  /** Date printed on it, "YYYY-MM-DD", or empty. */
  date: string;
  /** Computed in the browser: the document itself is never uploaded. */
  sha256: string;
  fileName: string;
}
export interface Papers {
  references: Record<Reference, string>;
  documents: Partial<Record<DocumentKind, Paper>>;
}

export const noPapers = (): Papers => ({
  references: { contract: '', booking: '', billOfLading: '', container: '', seal: '', vessel: '', voyage: '' },
  documents: {},
});

/** ISO 6346: four letters, six digits and a check digit that catches typing errors. */
export function validContainerNumber(raw: string): boolean {
  const id = raw.toUpperCase().replace(/[\s-]/g, '');
  if (!/^[A-Z]{3}[UJZ]\d{7}$/.test(id)) return false;
  // Letters count from 10 and skip the multiples of 11.
  const value = (ch: string) => {
    if (ch <= '9') return Number(ch);
    const n = ch.charCodeAt(0) - 55;
    return n + Math.floor((n - 1) / 10);
  };
  const sum = [...id.slice(0, 10)].reduce((total, ch, i) => total + value(ch) * 2 ** i, 0);
  return (sum % 11) % 10 === Number(id[10]);
}

export type PaperProblem = 'CONTAINER_NUMBER' | 'BILL_DATE' | 'BILL_NUMBER' | 'BOOKING_NUMBER' | 'DUS_LATE';

/** Inconsistencies the carrier would find first. Dates are local days, as printed. */
export function paperProblems({ references, documents }: Papers, dates: { sailed: string; plannedSailing: string }): PaperProblem[] {
  const found: PaperProblem[] = [];
  const same = (a: string, b: string) => a.replace(/[\s-]/g, '').toUpperCase() === b.replace(/[\s-]/g, '').toUpperCase();
  const { billOfLading: bill, bookingConfirmation: booking, dus } = documents;
  if (references.container.trim() !== '' && !validContainerNumber(references.container)) found.push('CONTAINER_NUMBER');
  if (bill?.date && bill.date !== dates.sailed.slice(0, 10)) found.push('BILL_DATE');
  if (bill?.number.trim() && references.billOfLading.trim() && !same(bill.number, references.billOfLading)) found.push('BILL_NUMBER');
  if (booking?.number.trim() && references.booking.trim() && !same(booking.number, references.booking)) found.push('BOOKING_NUMBER');
  if (dus?.date && dates.plannedSailing && dus.date > dates.plannedSailing.slice(0, 10)) found.push('DUS_LATE');
  return found;
}

const COLD: DocumentKind[] = ['loadingRecord', 'sanitary', 'maintenance', 'survey'];
const NEEDS: Partial<Record<FindingCode, DocumentKind[]>> = {
  // What the cargo was like when it left the exporter's hands.
  EXCURSION_BEFORE_HANDOVER: ['loadingRecord'],
  OUT_OF_RANGE_AT_HANDOVER: ['loadingRecord'],
  DEPARTED_LATE: ['bookingConfirmation', 'dus', 'billOfLading', 'delayNotice'],
  HANDED_OVER_LATE: ['bookingConfirmation', 'dus', 'delayNotice'],
  TRANSIT_EXCEEDED: ['bookingConfirmation', 'billOfLading', 'arrivalNotice'],
  DELIVERED_LATE: ['bookingConfirmation', 'delayNotice', 'arrivalNotice'],
  CONTAINER_CONFIRMS_CARGO: COLD,
  CONTAINER_CONTRADICTS_CARGO: COLD,
  CONTAINER_DATA_MISSING: COLD,
  EXCURSION_IN_EXTRA_TIME: [...COLD, 'arrivalNotice'],
};

/** Documents that back this claim. The bill of lading always counts: it names the parties and the terms. */
export function neededDocuments(codes: FindingCode[]): DocumentKind[] {
  const needed = new Set<DocumentKind>(['billOfLading', ...codes.flatMap((c) => NEEDS[c] ?? [])]);
  return DOCUMENTS.filter((d) => needed.has(d));
}
