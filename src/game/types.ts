export type Category = 'generator' | 'ministry' | 'church' | 'pastoral';

/** Continuous effects, applied per owned copy. */
export interface Effects {
  capacity?: number;
  attraction?: number;
  faithRegen?: number;
  soulsPerTap?: number;
  soulsPerSec?: number;
  cashPerSec?: number;
  incomeMult?: number;
  heatPerSec?: number;
  ledgerPerSec?: number;
  walletDrain?: number;
  upkeep?: number;
}

export interface Item {
  id: string;
  category: Category;
  name: string;
  /** The public pitch. */
  blurb: string;
  /** What it actually is. */
  truth: string;
  baseCost: number;
  growth: number;
  effects: Effects;
  /** One-time side effects when purchased. */
  onBuy?: { heat?: number; ledger?: number };
  max?: number;
}

export interface Delta {
  /** Cash as a multiple of current income-per-second (so it scales). */
  cashSeconds?: number;
  cash?: number;
  faith?: number;
  heat?: number;
  ledger?: number;
  wallet?: number;
  congregation?: number;
  souls?: number;
  loyaltyYears?: number;
}

export interface Sermon {
  id: string;
  title: string;
  line: string;
  delta: Delta;
}

export interface DilemmaOption {
  label: string;
  result: string;
  delta: Delta;
}

export interface Dilemma {
  id: string;
  title: string;
  text: string;
  options: DilemmaOption[];
}

export type EndingId = 'realdeal' | 'saint' | 'fraud' | 'televangelist' | 'mediocrity';

export interface Ending {
  id: EndingId;
  title: string;
  lines: string[];
}
