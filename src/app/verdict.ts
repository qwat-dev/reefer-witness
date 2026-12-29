import type { Analysis } from '../engine/index.ts';

/** How the evidence reads as a claim against the carrier. A reading aid, not a prediction of the outcome. */
export type Verdict = 'holds' | 'contested' | 'weak' | 'clean';

export function verdictOf({ findings, cargoExcursions }: Analysis): Verdict {
  if (cargoExcursions.length === 0) return 'clean';
  const against = findings.filter((f) => f.side === 'against');
  if (against.some((f) => f.weight === 'high')) return 'weak';
  if (against.length > 0) return 'contested';
  return 'holds';
}
