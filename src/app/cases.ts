import cargo1 from '../../cases/01-failure-at-sea/cargo.csv?raw';
import container1 from '../../cases/01-failure-at-sea/container.csv?raw';
import meta1 from '../../cases/01-failure-at-sea/case.json';
import cargo2 from '../../cases/02-warm-before-handover/cargo.csv?raw';
import container2 from '../../cases/02-warm-before-handover/container.csv?raw';
import meta2 from '../../cases/02-warm-before-handover/case.json';
import cargo3 from '../../cases/03-sensors-disagree/cargo.csv?raw';
import container3 from '../../cases/03-sensors-disagree/container.csv?raw';
import meta3 from '../../cases/03-sensors-disagree/case.json';
import { analyze, chileNoticeDeadlines, parseCsv } from '../engine/index.ts';
import type { Analysis, CaseInput, Custodian, NoticeDeadlines } from '../engine/index.ts';

export interface DemoCase {
  id: string;
  input: CaseInput;
  analysis: Analysis;
  delivery: number;
  deadlines: NoticeDeadlines;
}

function build(meta: typeof meta1, cargoCsv: string, containerCsv: string): DemoCase {
  const input: CaseInput = {
    cargo: parseCsv(cargoCsv, { timeColumn: 'timestamp', tempColumn: 'temperature_c', unit: 'C' }),
    container: parseCsv(containerCsv, { timeColumn: 'timestamp', tempColumn: 'return_air_c', unit: 'C' }),
    legs: meta.legs.map((l) => ({ ...l, custodian: l.custodian as Custodian, start: Date.parse(l.start), end: Date.parse(l.end) })),
    thresholds: meta.thresholds,
  };
  const delivery = input.legs.filter((l) => l.custodian === 'carrier').at(-1)!.end;
  return {
    id: meta.id,
    input,
    analysis: analyze(input),
    delivery,
    deadlines: chileNoticeDeadlines(new Date(delivery).toISOString().slice(0, 10)),
  };
}

export const demoCases: DemoCase[] = [
  build(meta1, cargo1, container1),
  build(meta2, cargo2, container2),
  build(meta3, cargo3, container3),
];
