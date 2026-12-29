/** Addresses: "/" is the front page, "/RWSU4829157" a container, "/analyze" a person's own, "/login" and "/signup" the account, "/shared#…" a link. */
import type { FleetItem } from './finder.ts';

export const HOME = 'home';
export const OWN = 'own';
export const LOGIN = 'login';
export const SIGNUP = 'signup';
/** An address that belongs to no page. */
export const MISSING = 'missing';
const PAGES: Record<string, string> = { '/': HOME, '/analyze': OWN, '/login': LOGIN, '/signup': SIGNUP };

/** A page, or the id of a container. */
export type PageId = string;

export interface Place {
  page: PageId;
  lang: string | null;
  side: string | null;
}

/** Also understands the first addresses of the app, "/?case=…&side=…&lang=…". */
export function readPlace(pathname: string, search: string, fleet: FleetItem[]): Place {
  const q = new URLSearchParams(search);
  const path = `/${pathname.replace(/^\/+|\/+$/g, '')}`;
  const old = path === '/' ? q.get('case') : null;
  const container = fleet.find((i) => (old === null ? `/${i.container}` === path.toUpperCase() : i.id === old));
  return { page: old === OWN ? OWN : (container?.id ?? PAGES[path.toLowerCase()] ?? MISSING), lang: q.get('lang'), side: q.get('side') };
}

export function pathOf(page: PageId, fleet: FleetItem[]): string {
  const fixed = Object.keys(PAGES).find((path) => PAGES[path] === page);
  return fixed ?? `/${fleet.find((i) => i.id === page)!.container}`;
}

const REMEMBERED = 'reefer-witness:lang';
/** The browser may forbid storage; the language then follows the browser's. */
export function rememberedLang(): string | null {
  try { return localStorage.getItem(REMEMBERED); } catch { return null; }
}
export function rememberLang(lang: string): void {
  try { localStorage.setItem(REMEMBERED, lang); } catch { /* Nothing depends on it. */ }
}
