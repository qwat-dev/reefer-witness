/** Plays the role of both APIs for the demo. Nothing here talks to a real carrier or device. */
import type { CaseInput } from '../engine/index.ts';
import type { CarrierBody, Message } from './messages.ts';

const HOUR = 3_600_000;

/** The pallet recorder uses mobile networks: at sea it keeps its readings and sends them near the coast. */
export function offlineWindow({ legs }: CaseInput): { from: number; to: number } | null {
  const sea = legs.find((l) => l.id === 'sea');
  return sea ? { from: sea.start + 8 * HOUR, to: sea.end - 10 * HOUR } : null;
}

export function simulateMessages(input: CaseInput, containerNumber = 'DEMO0000001'): Message[] {
  const offline = offlineWindow(input);
  const pallet = input.cargo.map(({ t, c }): Message => ({
    source: 'pallet',
    receivedAt: offline && t >= offline.from && t < offline.to ? offline.to : t + 60_000,
    body: {
      EntityName: 'DEMO-0001',
      EntryTimeEpoch: t,
      EntryTimeUtc: new Date(t).toISOString(),
      DeviceId: 'DEMO-0001',
      Temperature: { Celsius: c, Fahrenheit: Math.round((c * 9) / 5 * 10 + 320) / 10 },
    },
  }));
  const carrier = input.container
    .filter(({ t }) => t % HOUR === 0)
    .map(({ t, c }): Message => {
      const body: CarrierBody = {
        type: 'REEFER_MEASUREMENT',
        containerNumber,
        measuredAt: new Date(t).toISOString(),
        returnAirCelsius: c,
        setpointCelsius: input.thresholds.setpointC,
      };
      return { source: 'carrier', receivedAt: t + 5 * 60_000, body };
    });
  return [...pallet, ...carrier].sort((a, b) => a.receivedAt - b.receivedAt);
}
