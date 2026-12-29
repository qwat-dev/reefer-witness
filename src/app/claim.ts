/** How much a claim may reach under the Chilean Commercial Code. An estimate to talk about, not legal advice. */
import type { Analysis, CaseInput } from '../engine/index.ts';

/** Article 992, in units of account (the IMF's special drawing right, SDR). */
export const UNITS_PER_PACKAGE = 835;
export const UNITS_PER_KG = 2.5;
/** The IMF's own table with the last five working days. Its "Currency units per SDR" part has the figure to copy. */
export const SDR_URL = 'https://www.imf.org/external/np/fin/data/rms_five.aspx';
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

export interface PulpCheck {
  /** The recorder's most extreme reading: the highest, or the lowest when the cargo got too cold. */
  peakC: number;
  /** What the recorder showed at delivery, if it was still recording. */
  atDeliveryC: number | null;
  /** Degrees beyond the allowed range; negative when it was too cold, 0 in range. */
  beyondC: number;
  /** Whether the recorder also left the range on that side. */
  agrees: boolean;
}

/** Compares the pulp temperature measured at destination with the cargo recorder. */
export function checkPulp(pulpC: number, { cargo, thresholds: th }: Pick<CaseInput, 'cargo' | 'thresholds'>, { cargoExcursions }: Pick<Analysis, 'cargoExcursions'>, delivery: number): PulpCheck {
  const main = [...cargoExcursions].sort((a, b) => b.degreeHours - a.degreeHours)[0];
  const cold = main?.kind === 'cold';
  const peakC = cargo.reduce((c, r) => (cold ? Math.min(c, r.c) : Math.max(c, r.c)), cargo[0]!.c);
  const last = cargo.findLast((r) => r.t <= delivery);
  const high = th.setpointC + th.toleranceC;
  const low = th.frozen ? -Infinity : th.setpointC - th.toleranceC;
  const beyondC = pulpC > high ? pulpC - high : pulpC < low ? pulpC - low : 0;
  return {
    peakC,
    atDeliveryC: last && delivery - last.t <= th.maxGapMin * 60_000 ? last.c : null,
    beyondC,
    agrees: beyondC === 0 ? cargoExcursions.length === 0 : cargoExcursions.some((e) => e.kind === (beyondC > 0 ? 'warm' : 'cold')),
  };
}

/** A temperature as typed: "4,7", "-0.5", "−18 °C". Null when it is not one. */
export function parseTemperature(text: string): number | null {
  const m = /^([-+]?\d{1,2}(?:\.\d{1,2})?)(?:°?c)?$/.exec(text.toLowerCase().replace(/\s/g, '').replace(/[−–]/, '-').replace(',', '.'));
  return m ? Number(m[1]) : null;
}
