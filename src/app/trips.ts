/**
 * The sample containers. No real shipment, company, vessel or person is represented.
 * Every product has ten trips without alerts and three with a problem. The index is light; the readings of a trip
 * are generated when someone opens it, and the same trip always gives the same readings.
 */
import type { Alert } from './alerts.ts';
import { noPapers } from './papers.ts';
import type { DocumentKind, Papers } from './papers.ts';
import { limitsOf, PRODUCT_IDS, PRODUCTS } from './products.ts';
import type { Group, ProductId } from './products.ts';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Hours: road from the plant 24, port 36, the sea voyage, port of destination 36, then 24 on the road to the buyer. */
const HANDOVER = 24;
const SAIL = 60;
const ARRIVAL_PORT = 36;

export const CLEAN_PER_PRODUCT = 10;
export const ALERTS_PER_PRODUCT = 3;

type Range = readonly [from: number, to: number];
interface Bump { at: Range; height: number }

export interface Trip {
  id: string;
  product: ProductId;
  from: string;
  to: string;
  /** Start of loading. */
  start: number;
  /** Planned days from departure to delivery. The sailing itself is invented. */
  days: number;
  delayDays: number;
  /** What the engine finds in the readings. A test checks it for every trip. */
  alerts: Alert[];
  papers: Papers;
  usualC: number;
  cargo?: Bump;
  container?: Bump;
  missing?: Range;
  seeds: readonly [number, number];
}

const plannedHours = (t: Trip) => SAIL + t.days * 24;
const deliveryHours = (t: Trip) => plannedHours(t) + t.delayDays * 24;
export const deliveryOf = (t: Trip): number => t.start + deliveryHours(t) * HOUR;

/**
 * The same trip, moved by whole steps of weeks so that it ended recently. Weekdays stay, and nothing else changes.
 * The road after the delivery is part of the trip: no reading may come from the future.
 */
export function recent(trip: Trip, now: number, stepWeeks: number): Trip {
  const step = stepWeeks * 7 * DAY;
  const move = Math.floor((now - deliveryOf(trip) - DAY) / step) * step;
  const documents = Object.fromEntries(Object.entries(trip.papers.documents).map(([kind, paper]) =>
    [kind, paper.date === '' ? paper : { ...paper, date: new Date(Date.parse(paper.date) + move).toISOString().slice(0, 10) }]));
  return { ...trip, start: trip.start + move, papers: { ...trip.papers, documents } };
}

/** Small repeatable generator, so the readings never change. */
function noise(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 48271) % 2147483647;
    return (s / 2147483647 - 0.5) * 0.4;
  };
}
/** Rises over 6 h, holds, and falls over 6 h. */
function rise(h: number, bump: Bump | undefined): number {
  if (!bump || h <= bump.at[0] || h >= bump.at[1]) return 0;
  return bump.height * Math.min(1, (h - bump.at[0]) / 6, (bump.at[1] - h) / 6);
}

/** The two logs, as their devices would export them, and the dates of the trip. */
export function record(trip: Trip) {
  const at = (h: number) => new Date(trip.start + h * HOUR).toISOString();
  const delivery = deliveryHours(trip);
  const limits = limitsOf(trip.product);
  // With a single published temperature, the unit cycles around it: it never stays away from it.
  const cycles = !limits.frozen && limits.toleranceC === 0;
  const cargoNoise = noise(trip.seeds[0]);
  const containerNoise = noise(trip.seeds[1]);
  const cargo = ['timestamp,temperature_c'];
  const container = ['timestamp,supply_air_c,return_air_c'];
  // The unit blows air slightly colder than the air that returns from the cargo.
  const supplyNoise = noise(trip.seeds[1] + 5000);
  for (let h = 0; h <= delivery + 24; h += 0.5) {
    const steady = cycles && h % 1 === 0 ? 0 : 1;
    const c = trip.usualC + rise(h, trip.cargo) + cargoNoise() * steady;
    if (!(trip.missing && h > trip.missing[0] && h < trip.missing[1])) cargo.push(`${at(h)},${c.toFixed(1)}`);
    // The container unit only records from handover to delivery.
    if (h >= HANDOVER && h <= delivery) {
      const defrost = h % 12 === 0 ? 3 : 0;
      const supply = trip.usualC - 0.4 + rise(h, trip.container) + supplyNoise() / 2 + defrost / 3;
      container.push(`${at(h)},${supply.toFixed(1)},${(trip.usualC + rise(h, trip.container) + containerNoise() * steady + defrost).toFixed(1)}`);
    }
  }
  return {
    cargoCsv: `${cargo.join('\n')}\n`,
    containerCsv: `${container.join('\n')}\n`,
    plannedDelivery: at(plannedHours(trip)),
    legs: [
      { id: 'transit', name: `Road to ${trip.from}`, custodian: 'shipper' as const, start: at(0), end: at(HANDOVER) },
      { id: 'port', name: `Port of ${trip.from}`, custodian: 'carrier' as const, start: at(HANDOVER), end: at(SAIL) },
      { id: 'sea', name: 'Sea voyage', custodian: 'carrier' as const, start: at(SAIL), end: at(delivery - ARRIVAL_PORT) },
      { id: 'arrival', name: `Port of ${trip.to}`, custodian: 'carrier' as const, start: at(delivery - ARRIVAL_PORT), end: at(delivery) },
      { id: 'inland', name: 'Road to the buyer', custodian: 'consignee' as const, start: at(delivery), end: at(delivery + 24) },
    ],
    thresholds: { ...limits, minExcursionMin: 120, maxGapMin: 90 },
    milestones: [
      { id: 'gateIn' as const, t: trip.start + HANDOVER * HOUR },
      { id: 'loaded' as const, t: trip.start + SAIL * HOUR },
      { id: 'discharged' as const, t: trip.start + (delivery - ARRIVAL_PORT) * HOUR },
      { id: 'gateOut' as const, t: trip.start + delivery * HOUR },
    ],
  };
}

interface Numbers { contract: string; container: string; booking: string; bill: string; seal: string; vessel: string; voyage: string; dus: string }

/** Invented numbers in the usual formats. RWSU had no owner in the BIC register on 2026-12-29. */
function samplePapers(start: number, numbers: Numbers, extra: Partial<Record<DocumentKind, number>>): Papers {
  const papers = noPapers();
  const { contract, container, booking, bill, seal, vessel, voyage, dus } = numbers;
  papers.references = { contract, booking, billOfLading: bill, container, seal, vessel, voyage };
  const printed: Partial<Record<DocumentKind, string>> = { bookingConfirmation: booking, billOfLading: bill, dus };
  const dates: Partial<Record<DocumentKind, number>> = { bookingConfirmation: start - 10 * DAY, dus: start, billOfLading: start + SAIL * HOUR, ...extra };
  for (const [kind, date] of Object.entries(dates) as [DocumentKind, number][]) {
    papers.documents[kind] = { number: printed[kind] ?? '', date: new Date(date).toISOString().slice(0, 10), sha256: '', fileName: '' };
  }
  return papers;
}

const NOV20 = Date.parse('2026-11-20T08:00:00Z');

/** Four trips told step by step in the user guide. Their files are in `cases/`. */
export const featured: Trip[] = [
  {
    id: '01-failure-at-sea', product: 'cherries', from: 'San Antonio', to: 'Shanghai', start: NOV20, days: 23, delayDays: 0,
    alerts: ['temperature'], usualC: -0.5, seeds: [1000, 2000],
    cargo: { at: [260, 300], height: 5 }, container: { at: [257, 297], height: 6 },
    papers: samplePapers(NOV20, { contract: 'SC-26-0418', container: 'RWSU4829157', booking: '261148203', bill: 'SAISHA2611482', seal: 'CL4829156', vessel: 'Austral Horizon', voyage: '647W', dus: '9418273-6' }, { loadingRecord: NOV20, sanitary: NOV20 }),
  },
  {
    id: '02-warm-before-handover', product: 'frozenSalmon', from: 'San Vicente', to: 'Yokohama', start: NOV20, days: 32, delayDays: 0,
    alerts: ['temperature'], usualC: -20.5, seeds: [1001, 2001],
    cargo: { at: [-6, 20], height: 6 },
    papers: samplePapers(NOV20, { contract: 'SC-26-0418', container: 'RWSU6130472', booking: '261153718', bill: 'SVEYOK2611537', seal: 'CL4830742', vessel: 'Pacific Lantern', voyage: '112N', dus: '9420651-1' }, {}),
  },
  {
    id: '03-sensors-disagree', product: 'lemons', from: 'San Antonio', to: 'Rotterdam', start: NOV20, days: 28, delayDays: 0,
    alerts: ['temperature', 'sensors', 'data'], usualC: 10, seeds: [1002, 2002],
    cargo: { at: [30, 54], height: 6 }, missing: [210, 222],
    papers: samplePapers(NOV20, { contract: 'SC-26-0418', container: 'RWSU2705861', booking: '261160945', bill: 'SAIRTM2611609', seal: 'CL4831398', vessel: 'Andes Meridian', voyage: '083E', dus: '9423907-K' }, { loadingRecord: NOV20, survey: NOV20 + 30 * DAY }),
  },
  {
    id: '04-late-arrival', product: 'pork', from: 'San Antonio', to: 'Busan', start: NOV20, days: 30, delayDays: 12,
    alerts: ['delay'], usualC: limitsOf('pork').setpointC, seeds: [1003, 2003],
    papers: samplePapers(NOV20, { contract: 'SC-26-0418', container: 'RWSU9053214', booking: '261172386', bill: 'SAIPUS2611723', seal: 'CL4833061', vessel: 'Southern Compass', voyage: '209W', dus: '9426148-4' }, { arrivalNotice: NOV20 + 44 * DAY }),
  },
];

const PORTS: Record<string, string> = {
  'San Antonio': 'SAI', Valparaíso: 'VAP', 'San Vicente': 'SVE', 'Punta Arenas': 'PUQ',
  Shanghai: 'SHA', 'Hong Kong': 'HKG', Yokohama: 'YOK', Busan: 'PUS', Rotterdam: 'RTM', Philadelphia: 'PHL', Veracruz: 'VER', Callao: 'CLL', Balboa: 'BLB', Buenaventura: 'BUN',
};
/** Days from departure to delivery. Shanghai, Hong Kong, Rotterdam and Philadelphia follow published transits; the rest are estimates. See docs/rules-and-sources.md. */
const DAYS: Record<string, number> = { Shanghai: 24, 'Hong Kong': 23, Yokohama: 28, Busan: 30, Rotterdam: 28, Philadelphia: 18, Veracruz: 15, Callao: 5, Balboa: 8, Buenaventura: 7 };
const ROUTES: Record<Group, { from: string[]; to: string[] }> = {
  fruit: { from: ['San Antonio', 'Valparaíso'], to: ['Shanghai', 'Rotterdam', 'Philadelphia', 'Hong Kong'] },
  vegetables: { from: ['San Antonio', 'Valparaíso'], to: ['Rotterdam', 'Veracruz', 'Philadelphia'] },
  meat: { from: ['San Antonio', 'San Vicente'], to: ['Shanghai', 'Busan', 'Yokohama', 'Rotterdam'] },
  // Fresh fish and seafood does not last a long voyage.
  seafood: { from: ['San Vicente', 'San Antonio'], to: ['Callao', 'Buenaventura', 'Balboa'] },
  dairy: { from: ['San Antonio', 'San Vicente'], to: ['Veracruz', 'Callao', 'Balboa'] },
  frozen: { from: ['San Vicente', 'San Antonio'], to: ['Yokohama', 'Busan', 'Rotterdam', 'Philadelphia'] },
};
/** Around when each harvest travels. The rest ships all year. */
const SEASON: Partial<Record<ProductId, string>> = {
  cherries: '2026-11-08', grapes: '2026-02-02', blueberries: '2026-01-05', apples: '2026-03-16', pears: '2026-02-16', kiwifruit: '2026-04-20',
  plums: '2026-01-26', peaches: '2026-01-12', avocados: '2026-09-07', mandarins: '2026-06-15', oranges: '2026-07-06', lemons: '2026-10-05',
  asparagus: '2026-10-05', onions: '2026-02-09', garlic: '2026-01-19',
};
const VESSELS = ['Austral Horizon', 'Pacific Lantern', 'Andes Meridian', 'Southern Compass', 'Loa Current', 'Quillay Dawn'];

/** ISO 6346: the check digit for four letters and six digits. */
export function withCheckDigit(first10: string): string {
  const value = (ch: string) => {
    if (ch <= '9') return Number(ch);
    const n = ch.charCodeAt(0) - 55;
    return n + Math.floor((n - 1) / 10);
  };
  const sum = [...first10].reduce((total, ch, i) => total + value(ch) * 2 ** i, 0);
  return `${first10}${(sum % 11) % 10}`;
}

type Problem = Pick<Trip, 'alerts' | 'cargo' | 'container' | 'missing'> & { delayDays?: number };

/** Six ways a trip goes wrong. Each product gets three different ones. */
function problems(height: number, days: number): Problem[] {
  const sea = SAIL + Math.round(days * 24 * 0.35);
  const failure = { cargo: { at: [sea + 3, sea + 43], height }, container: { at: [sea, sea + 40], height: height + 1 } } as const;
  return [
    { alerts: ['temperature'], ...failure },
    { alerts: ['delay'], delayDays: 6 },
    { alerts: ['temperature', 'sensors'], cargo: { at: [30, 54], height } },
    { alerts: ['data'], missing: [sea, sea + 14] },
    { alerts: ['temperature'], cargo: { at: [-6, 20], height } },
    { alerts: ['temperature', 'delay'], ...failure, delayDays: 4 },
  ];
}

function tripsOf(product: ProductId, p: number): Trip[] {
  const { group } = PRODUCTS[product];
  const limits = limitsOf(product);
  const { from: origins, to: destinations } = ROUTES[group];
  const usualC = limits.frozen ? -20.5 : limits.setpointC;
  const told = featured.filter((t) => t.product === product);
  const kinds = [0, 1, 3].map((k) => (p + k) % 6).slice(told.length);
  const first = Date.parse(`${SEASON[product] ?? `2026-0${1 + (p % 9)}-10`}T08:00:00Z`);

  const made = Array.from({ length: CLEAN_PER_PRODUCT + kinds.length }, (_, i): Trip => {
    const n = p * 20 + i;
    const from = product === 'lamb' ? 'Punta Arenas' : origins[i % origins.length]!;
    const to = destinations[(i + p) % destinations.length]!;
    const days = DAYS[to]!;
    const start = first + i * 4 * DAY;
    // Spread among the clean ones, as they would be in a real season.
    const slot = [2, 6, 9].slice(0, kinds.length).indexOf(i);
    const problem: Problem = slot < 0 ? { alerts: [] } : problems(limits.frozen ? 6 : limits.toleranceC + 4, days)[kinds[slot]!]!;
    const { delayDays = 0, ...rest } = problem;
    const serial = String(104729 + n * 1571).padStart(6, '0');
    const booking = String(260100000 + n * 1723);
    const delivery = start + (SAIL + (days + delayDays) * 24) * HOUR;
    return {
      id: `${product}-${String(i + 1).padStart(2, '0')}`, product, from, to, start, days, delayDays, usualC, seeds: [3000 + n, 7000 + n], ...rest,
      papers: samplePapers(start, {
        contract: `SC-26-${String(100 + p * 7).padStart(4, '0')}`, container: withCheckDigit(`RWSU${serial}`), booking, bill: `${PORTS[from]}${PORTS[to]}${booking.slice(0, 7)}`,
        seal: `CL${5100000 + n * 137}`, vessel: VESSELS[(i + p) % VESSELS.length]!, voyage: `${String(101 + ((n * 37) % 800))}${'NSEW'[n % 4]}`, dus: `${8100000 + n * 911}-${n % 10}`,
      }, { loadingRecord: start, sanitary: start, ...(slot < 0 && { arrivalNotice: delivery }) }),
    };
  });
  return [...told, ...made];
}

export const trips: Trip[] = [...featured, ...PRODUCT_IDS.flatMap(tripsOf).filter((t) => !featured.includes(t))];
