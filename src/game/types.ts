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
  /** Soft ceiling for this training item (0–100); only preaching pushes all the way to 100. */
  oratoryCap?: number;
}

export interface Unlock {
  congregation?: number;
  souls?: number;
  lifetimeCash?: number;
  owned?: [string, number];
  buildingTier?: number;
}

export interface BuildingTier {
  tier: number;
  name: string;
  icon: string;
  blurb: string;
  cost: number;
  minCongregation: number;
  minOratory?: number;
  minOwned?: [string, number];
  /** Added directly to base capacity upon moving up to this venue. */
  baseCapacity: number;
  /** Fire-code seating cap until you move up to the next venue (Infinity for final tier). */
  maxCapacity: number;
  /** Word-of-mouth attraction bonus from having a real building. */
  attractionMult: number;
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
  /** Chance (0–1) the gamble pays off; on a win, total return is `gambleWin` × the stake (e.g. 3 = triples stake, net +2×). */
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
  /** Optional bonus Mini Soul Boom duration triggered when this choice resolves. */
  miniBoomSecs?: number;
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
  /** Optional condition so situational sermons appear when they actually fit your church. */
  requires?: {
    owned?: string;
    heatMin?: number;
    faithMax?: number;
    congregationMin?: number;
    temptationMin?: number;
  };
}

export interface SundayOccasion {
  id: string;
  title: string;
  /** Short hint shown on the Sunday header: flavor + mechanical stakes without raw %s. */
  note: string;
  /** Preferred tone gets a mood lift; awkward tone takes a mood hit. */
  favors?: Tone[];
  punishes?: Tone[];
  /** Multipliers applied to sermon outcomes on this Sunday. */
  cashMult?: number;
  soulsMult?: number;
  congMult?: number;
  heatMult?: number;
  ledgerMult?: number;
  variance?: number;
  requires?: {
    owned?: string;
    heatMin?: number;
    buzzMin?: number;
    congregationMin?: number;
  };
}

export type StoryArcId = 'reporter' | 'rival' | 'accountant';
export type StoryTone = 'honest' | 'spin' | 'bold';

export interface StoryArcProgress {
  /** 0 = unseen, 1 = Part 1 done, 2 = Part 2 done, 3 = Finale done */
  stage: number;
  /** Year the last beat of this arc resolved (ensures clean multi-year spacing). */
  lastYear: number;
  /** Player choices from completed parts so later beats remember you. */
  path: StoryTone[];
  /** Memorable outcome tag surfaced on Form 1040-G Exhibit A & Gatekeeper notes. */
  outcome?: string;
}

export interface DilemmaOption {
  label: string;
  result: string;
  delta: Delta;
  /** Optional story-arc classification for recurring 3-part storylines. */
  storyTone?: StoryTone;
  /** Optional memorable outcome summary recorded when an arc finale resolves. */
  arcOutcome?: string;
}

export interface Dilemma {
  id: string;
  title: string;
  text: string;
  options: DilemmaOption[];
  /** Late-life dilemmas only appear once the pastor has some years on them. */
  minYear?: number;
  /** Optional recurring storyline metadata (Part 1, 2, or 3 of a named arc). */
  arcId?: StoryArcId;
  arcPart?: 1 | 2 | 3;
}

export interface Perk {
  id: string;
  name: string;
  icon: string;
  blurb: string;
  truth: string;
  cost: number;
  /** good / evil / neutral: the shop is sorted so the sins sit at the bottom, where you have to scroll to them. */
  side: 'good' | 'evil' | 'neutral';
}

export interface Comeback {
  id: string;
  name: string;
  line: string;
  delta: Delta;
}

export type ChallengeId = 'standard' | 'speedrun' | 'poverty' | 'highroller';

export type EndingId =
  | 'realdeal'
  | 'saint'
  | 'fraud'
  | 'televangelist'
  | 'mediocrity'
  | 'patient_zero'
  | 'headliner'
  | 'comeback_kid'
  | 'mogul'
  | 'neighborhood_miracle'
  | 'no_whammies'
  | 'left_at_peak'
  | 'one_person_revival'
  | 'indicted'
  | 'foreclosed'
  | 'takeover'
  | 'abandoned'
  | 'overlord'
  | 'redeemed';

export interface RivalChurch {
  name: string;
  pastor: string;
  flock: number;
  faith: number;
  stolenTotal: number;
}

/** Concrete record of what the player actually did this life (for the dynamic Reckoning biography). */
export interface Deeds {
  toys: string[];
  community: string[];
  choices: string[];
  apologies: number;
  maxTier: number;
  maxCut: number;
}

export interface Ending {
  id: EndingId;
  title: string;
  /** Cryptic 1-line riddle clue shown on the Trophy Shelf while locked. */
  hint?: string;
  /** True for early game-over failure endings (indictment, foreclosure, takeover, empty room). */
  loss?: boolean;
  lines: string[];
}

export type PulpitEventKind = 'hotmic' | 'silence' | 'ovation' | 'feedback' | 'onair';

export interface PulpitEvent {
  kind: PulpitEventKind;
  until: number;
  duration: number;
  text: string;
  broken: boolean;
  /** For 'onair': game-second timestamp when the red cue flips to green ON AIR! */
  readyAt?: number;
  /** For 'ovation' / 'onair': bonus taps landed during the active window. */
  hits?: number;
}

export interface CrowdVibe {
  icon: string;
  label: string;
  hint: string;
  favors: Tone[];
}

export type SceneEventKind = 'donor' | 'reporter' | 'bait';

export interface SceneEvent {
  kind: SceneEventKind;
  until: number;
  duration: number;
  /** True when entering from the right side (flips travel direction). */
  reverse?: boolean;
}

export type FlyerSprite = 'dove' | 'drone' | 'cam';
export type FlyerReward = 'cash' | 'heat' | 'souls';

export interface Flyer {
  id: number;
  elite: boolean;
  sprite?: FlyerSprite;
  reward?: FlyerReward;
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  x1: number;
  y1: number;
  /** Optional full SVG path (supports cubic S-curves, dive-bombs, rising escapes, boomerangs). */
  path?: string;
  /** CSS animation timing function for mid-flight speed shifts. */
  easing?: string;
  /** Visual horizontal facing direction (1 = right, -1 = left). */
  dir?: 1 | -1;
  duration: number;
  until: number;
}

export interface InboxOption {
  label: string;
  result: string;
  delta: Delta;
  oratory?: number;
}

export interface InboxTemplate {
  id: string;
  from: string;
  subject: string;
  text: string;
  options: [InboxOption, InboxOption];
  requires?: {
    heatMin?: number;
    congregationMin?: number;
    owned?: string;
    oratoryMax?: number;
  };
}

export interface ChapterInfo {
  num: number;
  title: string;
  nextHint: string;
  toast: string;
}

export interface InboxMessage {
  uid: number;
  id: string;
  t: number;
  from: string;
  subject: string;
  text: string;
  resolved?: string;
}
