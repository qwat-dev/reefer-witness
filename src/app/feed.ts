import type { Reading } from '../engine/index.ts';
import { toReadings } from '../feeds/messages.ts';
import type { Message, Source } from '../feeds/messages.ts';
import { offlineWindow, simulateMessages } from '../feeds/simulate.ts';
import { watchTrip } from '../feeds/watch.ts';
import type { TripEvent } from '../feeds/watch.ts';
import type { DemoCase } from './cases.ts';

export interface Feed {
  messages: Message[];
  events: TripEvent[];
  offline: { from: number; to: number } | null;
  arrivals: { source: Source; at: number; reading: Reading }[];
}

const cache = new Map<string, Feed>();

export function feedOf({ id, input, papers }: DemoCase): Feed {
  let feed = cache.get(id);
  if (!feed) {
    const messages = simulateMessages(input, papers.references.container);
    feed = {
      messages,
      events: watchTrip(input, messages),
      offline: offlineWindow(input),
      arrivals: messages.map((m) => ({ source: m.source, at: m.receivedAt, reading: toReadings([m], m.source)[0]! })),
    };
    cache.set(id, feed);
  }
  return feed;
}
