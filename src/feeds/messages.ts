import type { Reading } from '../engine/index.ts';

export type Source = 'carrier' | 'pallet';

/** One message exactly as it arrived. The body is never edited after it is received. */
export interface Message {
  source: Source;
  receivedAt: number;
  body: unknown;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function fail(source: string, reason: string): never {
  throw new Error(`${source} message rejected: ${reason}`);
}

/**
 * Pallet recorder: the default device payload that Tive documents for its webhooks.
 * https://developers.tive.com/docs/data-structures
 */
export function readTive(body: unknown): Reading & { deviceId: string } {
  if (!isRecord(body)) fail('Tive', 'not an object');
  const { EntryTimeEpoch: t, DeviceId: deviceId, Temperature: temperature } = body;
  if (typeof t !== 'number' || !Number.isFinite(t) || t <= 0) fail('Tive', 'EntryTimeEpoch is missing');
  if (typeof deviceId !== 'string' || deviceId === '') fail('Tive', 'DeviceId is missing');
  const c = isRecord(temperature) ? temperature.Celsius : undefined;
  if (typeof c !== 'number' || !Number.isFinite(c)) fail('Tive', 'Temperature.Celsius is missing');
  return { t, c, deviceId };
}

/**
 * Container unit: a neutral format of our own. Carriers do not publish their message contents,
 * so each one needs a small translation to this shape once a customer has a contract.
 */
export interface CarrierBody {
  type: 'REEFER_MEASUREMENT';
  containerNumber: string;
  measuredAt: string;
  returnAirCelsius: number;
  setpointCelsius: number;
}

export function readCarrier(body: unknown): Reading & { containerNumber: string } {
  if (!isRecord(body) || body.type !== 'REEFER_MEASUREMENT') fail('Carrier', 'unknown type');
  const { containerNumber, measuredAt, returnAirCelsius: c } = body;
  if (typeof containerNumber !== 'string' || containerNumber === '') fail('Carrier', 'containerNumber is missing');
  if (typeof measuredAt !== 'string' || !/T.*(Z|[+-]\d{2}:\d{2})$/.test(measuredAt)) fail('Carrier', 'measuredAt needs a time zone');
  const t = Date.parse(measuredAt);
  if (Number.isNaN(t)) fail('Carrier', 'measuredAt is not a date');
  if (typeof c !== 'number' || !Number.isFinite(c)) fail('Carrier', 'returnAirCelsius is missing');
  return { t, c, containerNumber };
}

/** Readings in time order. Webhooks may repeat a message, so the first copy of each moment wins. */
export function toReadings(messages: Message[], source: Source): Reading[] {
  const byTime = new Map<number, number>();
  for (const m of messages) {
    if (m.source !== source) continue;
    const { t, c } = source === 'pallet' ? readTive(m.body) : readCarrier(m.body);
    if (!byTime.has(t)) byTime.set(t, c);
  }
  return [...byTime].map(([t, c]) => ({ t, c })).sort((a, b) => a.t - b.t);
}
