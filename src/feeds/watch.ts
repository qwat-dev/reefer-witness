import { findExcursions } from '../engine/index.ts';
import type { CaseInput, Excursion, Reading } from '../engine/index.ts';
import { toReadings } from './messages.ts';
import type { Message, Source } from './messages.ts';
import { offlineWindow } from './simulate.ts';

export type EventKind =
  | 'handover' | 'sailed' | 'offline' | 'online' | 'delivered' | 'plannedPassed'
  | 'containerOut' | 'cargoEarly' | 'cargoConfirms' | 'cargoAlone';

export interface TripEvent {
  at: number;
  kind: EventKind;
  alert: boolean;
  /** Highest or lowest temperature known at that moment. */
  temperatureC?: number;
  count?: number;
}

const MIN = 60_000;

/** What the app would have said, and when, using only the messages received up to each moment. */
export function watchTrip(input: CaseInput, messages: Message[]): TripEvent[] {
  const { legs, thresholds: th, plannedDelivery } = input;
  const received: Record<Source, Map<number, number>> = { carrier: new Map(), pallet: new Map() };
  for (const m of messages) {
    const [r] = toReadings([m], m.source);
    if (r && !received[m.source].has(r.t)) received[m.source].set(r.t, m.receivedAt);
  }
  const cargo = toReadings(messages, 'pallet');
  const container = toReadings(messages, 'carrier');
  const containerOut = findExcursions(container, legs, th);

  /** An excursion is known when the reading that makes it long enough arrives. */
  const known = (e: Excursion, readings: Reading[], source: Source) => {
    const proof = readings.find((r) => r.t >= e.start + th.minExcursionMin * MIN)!;
    const at = received[source].get(proof.t)!;
    const seen = readings.filter((r) => r.t >= e.start && r.t <= e.end && received[source].get(r.t)! <= at).map((r) => r.c);
    return { at, temperatureC: e.kind === 'warm' ? Math.max(...seen) : Math.min(...seen) };
  };

  const carrier = legs.filter((l) => l.custodian === 'carrier');
  const handover = carrier[0]!.start;
  const delivery = carrier.at(-1)!.end;
  const events: TripEvent[] = [
    { at: handover, kind: 'handover', alert: false },
    { at: delivery, kind: 'delivered', alert: false },
  ];
  const sea = legs.find((l) => l.id === 'sea');
  if (sea) events.push({ at: sea.start, kind: 'sailed', alert: false });
  const offline = offlineWindow(input);
  if (offline) {
    const count = [...received.pallet.values()].filter((at) => at === offline.to).length;
    events.push({ at: offline.from, kind: 'offline', alert: false }, { at: offline.to, kind: 'online', alert: false, count });
  }
  if (plannedDelivery !== undefined && delivery - plannedDelivery > 24 * 60 * MIN) {
    events.push({ at: plannedDelivery, kind: 'plannedPassed', alert: true });
  }
  for (const e of containerOut) events.push({ kind: 'containerOut', alert: true, ...known(e, container, 'carrier') });
  for (const e of findExcursions(cargo, legs, th)) {
    const confirmed = containerOut.some((c) => c.kind === e.kind && c.start < e.end && e.start < c.end);
    const kind = e.end <= handover ? 'cargoEarly' : confirmed ? 'cargoConfirms' : 'cargoAlone';
    events.push({ kind, alert: true, ...known(e, cargo, 'pallet') });
  }
  return events.sort((a, b) => a.at - b.at || Number(a.alert) - Number(b.alert));
}
