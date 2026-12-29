import type { Message } from './messages.ts';

const START = '0'.repeat(64);

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Chains the messages: each fingerprint covers the message and the one before it,
 * so changing, removing or reordering any message changes every fingerprint after it.
 */
export async function seal(messages: Message[]): Promise<string[]> {
  const chain: string[] = [];
  let previous = START;
  for (const { source, receivedAt, body } of messages) {
    previous = await sha256(JSON.stringify([previous, source, receivedAt, body]));
    chain.push(previous);
  }
  return chain;
}

/** Position of the first message that no longer matches its fingerprint, or null when all do. */
export async function firstBroken(messages: Message[], chain: string[]): Promise<number | null> {
  const now = await seal(messages);
  const length = Math.max(now.length, chain.length);
  for (let i = 0; i < length; i++) if (now[i] !== chain[i]) return i;
  return null;
}

/** A SHA-256 fingerprint as people paste it, or null when it is not one. */
export function readPrint(text: string): string | null {
  const print = text.toLowerCase().replace(/\s/g, '').replace(/^sha-?256:/, '');
  return /^[0-9a-f]{64}$/.test(print) ? print : null;
}

/** How many messages a fingerprint covers in this chain: all of them for the last one, 0 when it belongs to another chain. */
export const coveredBy = (print: string, chain: string[]): number => chain.indexOf(print) + 1;
