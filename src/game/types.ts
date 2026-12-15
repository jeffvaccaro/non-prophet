export type Category = 'generator' | 'staff' | 'ministry' | 'church' | 'pastoral';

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
  /** Automatic preaches per second. Staff do the tapping for you. */
  autoTaps?: number;
  /** Real people genuinely helped per second. The honest number. */
  livesPerSec?: number;
  /** Real people quietly bled per second (hotlines, etc). */
  harmPerSec?: number;
  /** Oratory practice per second (coaching, study). */
  oratoryPerSec?: number;
}

export interface Unlock {
  congregation?: number;
  souls?: number;
  lifetimeCash?: number;
  owned?: [string, number];
}

export interface Item {
  id: string;
  category: Category;
  name: string;
  icon: string;
  unlock?: Unlock;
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
  /** Fraction of current cash, e.g. -0.15 loses 15%. */
  cashPct?: number;
  faith?: number;
  heat?: number;
  ledger?: number;
  wallet?: number;
  congregation?: number;
  /** Fraction of current congregation. */
  congregationPct?: number;
  souls?: number;
  /** Fraction of current souls. Negative = people renounce. */
  soulsPct?: number;
  loyaltyYears?: number;
  /** Chance (0–1) the gamble pays off; on a win, gain `gambleWin` × the cash that was staked. */
  gamble?: number;
  gambleWin?: number;
  /** The Adversary's foothold. */
  temptation?: number;
  /** Real people genuinely helped by this choice. */
  lives?: number;
  /** Real people genuinely harmed by this choice. */
  harmed?: number;
  /** Fraction of the congregation harmed (grift sermons). */
  harmedPct?: number;
}

export interface RandomEvent {
  id: string;
  /** scandal: hits you. blessing: finds you. exodus: the Adversary takes souls, and you know where they went. */
  kind: 'scandal' | 'blessing' | 'exodus';
  title: string;
  text: string;
  delta: Delta;
  weight?: number;
  requires?: {
    owned?: string;
    notOwned?: string;
    heatMin?: number;
    ledgerMin?: number;
    ledgerMax?: number;
    congregationMin?: number;
    temptationMin?: number;
  };
}

export type Tone = 'grift' | 'fear' | 'show' | 'sincere' | 'wild';
export type Quality = 'flop' | 'fine' | 'hit';
export type MailKind = 'gossip' | 'news' | 'letter' | 'note';

export interface Gossip {
  quality: Quality;
  /** Restrict to a tone, or any. */
  tone?: Tone;
  from: string;
  text: string;
}

export interface Sermon {
  id: string;
  tone: Tone;
  title: string;
  /** The scripture on the slide. */
  text: string;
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
  /** Late-life dilemmas only appear once the pastor has some years on them. */
  minYear?: number;
}

export interface Perk {
  id: string;
  name: string;
  icon: string;
  blurb: string;
  truth: string;
  cost: number;
  /** good / evil / neutral — the shop is sorted so the sins sit at the bottom, where you have to scroll to them. */
  side: 'good' | 'evil' | 'neutral';
}

export interface Comeback {
  id: string;
  name: string;
  line: string;
  delta: Delta;
}

export type EndingId = 'realdeal' | 'saint' | 'fraud' | 'televangelist' | 'mediocrity';

export interface Ending {
  id: EndingId;
  title: string;
  lines: string[];
}
