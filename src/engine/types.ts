/** Temperatures are in °C and times are epoch milliseconds (UTC) everywhere in the engine. */
export interface Reading {
  t: number;
  c: number;
}

export type Custodian = 'shipper' | 'carrier' | 'consignee';

export interface CustodyLeg {
  id: string;
  name: string;
  custodian: Custodian;
  /** Inclusive. */
  start: number;
  /** Exclusive. */
  end: number;
}

export interface Thresholds {
  setpointC: number;
  /** Allowed deviation above or below the set point. */
  toleranceC: number;
  /** Frozen cargo: only warming counts, because extra cold does it no harm. */
  frozen?: boolean;
  /** Shorter deviations are ignored, e.g. defrost cycles. */
  minExcursionMin: number;
  /** Two readings further apart than this leave a data gap. */
  maxGapMin: number;
}

export interface CaseInput {
  /** Portable recorder travelling with the cargo. */
  cargo: Reading[];
  /** Return-air readings downloaded from the container unit. */
  container: Reading[];
  legs: CustodyLeg[];
  thresholds: Thresholds;
  /** Agreed delivery time. Without it, delays are not assessed. */
  plannedDelivery?: number;
  /** What was agreed about the voyage. Without it, the departure and the transit are not assessed. */
  voyage?: Voyage;
}

export interface Voyage {
  departure: number;
  plannedDeparture?: number;
  /** Longest transit in the contract, from departure to delivery. */
  maxTransitMin?: number;
}

export interface LegShare {
  legId: string;
  minutes: number;
  degreeHours: number;
}

export interface Excursion {
  kind: 'warm' | 'cold';
  start: number;
  end: number;
  minutes: number;
  /** Most extreme reading. */
  peakC: number;
  /** Time-weighted deviation beyond the tolerance limit. */
  degreeHours: number;
  shares: LegShare[];
}

export interface Gap {
  start: number;
  end: number;
  minutes: number;
}

export type FindingCode =
  | 'NO_CARRIER_EXCURSION'
  | 'EXCURSION_BEFORE_HANDOVER'
  | 'OUT_OF_RANGE_AT_HANDOVER'
  | 'CONTAINER_CONTRADICTS_CARGO'
  | 'CONTAINER_DATA_MISSING'
  | 'CARGO_DATA_GAP'
  | 'CARGO_COVERAGE_INCOMPLETE'
  | 'CONTAINER_CONFIRMS_CARGO'
  | 'DELIVERED_LATE'
  | 'DEPARTED_LATE'
  | 'HANDED_OVER_LATE'
  | 'TRANSIT_EXCEEDED'
  | 'EXCURSION_IN_EXTRA_TIME';

export interface Finding {
  code: FindingCode;
  side: 'against' | 'supports';
  weight: 'high' | 'medium' | 'low';
  start: number;
  end: number;
  /** Values the interface needs to word the finding in any language. */
  data: Record<string, number | string>;
}

export interface Analysis {
  cargoExcursions: Excursion[];
  containerExcursions: Excursion[];
  cargoGaps: Gap[];
  /** Leg with the most cargo degree-hours, or null without excursions. */
  mainLegId: string | null;
  findings: Finding[];
}
