/** Finds containers: a cascade of choices, free text and alerts. No interface here, so it can be tested. */
import type { Alert } from './alerts.ts';
import { cargoName, OTHER, productOf } from './products.ts';
import type { Cargo, Group } from './products.ts';

export interface FleetItem {
  id: string;
  container: string;
  booking: string;
  billOfLading: string;
  vessel: string;
  cargo: Cargo;
  from: string;
  to: string;
  /** Null when the case was saved before alerts existed. */
  alerts: readonly Alert[] | null;
  /** First legal deadline, "YYYY-MM-DD", or null. */
  noticeBy: string | null;
}

export type AlertFilter = 'all' | 'any' | 'none' | Alert;
export interface Cascade {
  group: Group | '' | typeof OTHER;
  product: string;
  to: string;
}
export const NO_CASCADE: Cascade = { group: '', product: '', to: '' };

export const groupOf = (item: FleetItem): Cascade['group'] => productOf(item.cargo.product)?.group ?? OTHER;

const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** Container numbers get typed with spaces and dashes. */
const joined = (s: string) => plain(s).replace(/[\s-]/g, '');

export function inCascade(item: FleetItem, { group, product, to }: Cascade): boolean {
  return (group === '' || groupOf(item) === group) && (product === '' || item.cargo.product === product) && (to === '' || item.to === to);
}

export function hasText(item: FleetItem, text: string): boolean {
  if (text.trim() === '') return true;
  const { container, booking, billOfLading, vessel, cargo, from, to } = item;
  if ([container, booking, billOfLading].some((s) => joined(s).includes(joined(text)))) return true;
  const all = plain([container, booking, billOfLading, vessel, cargoName(cargo, 'en'), cargoName(cargo, 'es'), from, to].join(' '));
  return plain(text).split(/\s+/).filter(Boolean).every((word) => all.includes(word));
}

export function hasAlert({ alerts }: FleetItem, filter: AlertFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'none') return alerts?.length === 0;
  return filter === 'any' ? !!alerts?.length : !!alerts?.includes(filter);
}

/** What each level offers, given the levels above it. */
export function choices(items: FleetItem[], { group, product }: Cascade) {
  const unique = <T>(values: T[]) => [...new Set(values)];
  const inGroup = items.filter((i) => inCascade(i, { group, product: '', to: '' }));
  return {
    groups: unique(items.map(groupOf)),
    products: unique(inGroup.map((i) => i.cargo.product)),
    destinations: unique(inGroup.filter((i) => product === '' || i.cargo.product === product).map((i) => i.to)).sort((a, b) => a.localeCompare(b)),
  };
}

/** Changing a level clears the ones below it. */
export function choose(cascade: Cascade, level: keyof Cascade, value: string): Cascade {
  if (level === 'group') return { group: value as Cascade['group'], product: '', to: '' };
  return level === 'product' ? { ...cascade, product: value, to: '' } : { ...cascade, to: value };
}
