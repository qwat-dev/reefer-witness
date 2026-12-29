/** How much a claim may reach under the Chilean Commercial Code. An estimate to talk about, not legal advice. */

/** Article 992, in units of account (the IMF's special drawing right, SDR). */
export const UNITS_PER_PACKAGE = 835;
export const UNITS_PER_KG = 2.5;
/** Article 993: times the freight of the delayed goods. */
export const DELAY_FREIGHTS = 2.5;

/** Reads an amount as written in Chile or abroad: "25.000", "25,000", "1.234,56". Null when it is not one. */
export function parseAmount(text: string): number | null {
  const s = text.replace(/[\s$]/g, '');
  if (/^\d+([.,]\d{1,2})?$/.test(s)) return Number(s.replace(',', '.'));
  const m = /^\d{1,3}(?:([.,])\d{3})(?:\1\d{3})*(?:([.,])\d{1,2})?$/.exec(s);
  if (!m || m[1] === m[2]) return null;
  const whole = s.replaceAll(m[1]!, '');
  return Number(whole.replace(',', '.'));
}

export interface Loss {
  /** What the cargo would have sold for. */
  expected: number;
  /** What it actually sold for. */
  obtained: number;
  /** Surveys, disposal and other costs. */
  extra: number;
}
export const lossOf = ({ expected, obtained, extra }: Loss): number => Math.max(0, expected - obtained) + extra;

export interface Limit {
  amount: number;
  basis: 'packages' | 'weight' | 'freight';
}

/** Article 992: per package or per gross kilogram of the lost or damaged goods, whichever is higher. */
export function damageLimit({ packages, grossKg, unitValue }: { packages: number; grossKg: number; unitValue: number }): Limit {
  const byPackage = UNITS_PER_PACKAGE * packages * unitValue;
  const byWeight = UNITS_PER_KG * grossKg * unitValue;
  return byPackage >= byWeight ? { amount: byPackage, basis: 'packages' } : { amount: byWeight, basis: 'weight' };
}

/** Article 993: 2.5 times the freight of the delayed goods, never above the freight of the whole contract. */
export const delayLimit = (freight: number, contractFreight: number): Limit => ({ amount: Math.min(DELAY_FREIGHTS * freight, contractFreight), basis: 'freight' });
