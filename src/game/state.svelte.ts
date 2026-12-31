import {
  AGING,
  APOLOGIES,
  BOOM_MULT,
  BOOM_SECONDS,
  BOOMS,
  BUILDING_TIERS,
  CHAPTERS,
  CHURCH_NAMES,
  COMEBACKS,
  composeReckoningLines,
  DILEMMAS,
  ENDINGS,
  EVENTS,
  FLOPS,
  GOSSIP,
  FEEDBACKS,
  HOT_MICS,
  INBOX_TEMPLATES,
  ONAIRS,
  OVATIONS,
  ITEMS,
  LEAKS,
  NEIGHBOR_CHURCHES,
  OTHER_SIDE_NAMES,
  POACH_MOVES,
  type PoachMove,
  PERKS,
  REACTIONS,
  RETIRE_YEAR,
  SECONDS_PER_YEAR,
  SERMON_IDLE_SECONDS,
  SERMONS,
  SILENCES,
  SOUL_MILESTONES,
  SUNDAY_OCCASIONS,
  TAPS_PER_SERMON,
} from './content';
import { sound } from './sound';
import { native } from './native';
import { cosmetics } from './cosmetics.svelte';
import { handleBillingReturnUrl, isNativePlatform, isNativeStoreConfigured } from './billing';
import { initNativeBilling } from './nativeBilling.svelte';
import { getRoomCode, setRoomCode, submitBoomRecord, submitScore } from './leaderboard';
import { ui, type FocusTarget } from './ui.svelte';
import { getTrackGoal, type BoardGoal, type GoalSnapshot } from './goals';
import { STORY_ARC_DILEMMAS, STORY_ARCS } from './storyArcs';
import { CHALLENGE_BY_ID } from './challenges';
import type { BuildingTier, ChallengeId, ChapterInfo, Comeback, CrowdVibe, Deeds, Delta, Dilemma, Ending, EndingId, Flyer, InboxMessage, Item, MailKind, Perk, PulpitEvent, Quality, RandomEvent, RivalChurch, SceneEvent, Sermon, StoryArcId, StoryArcProgress, SundayOccasion, Tone } from './types';

function storageGet(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function storageSet(key: string, val: string): boolean {
  try { localStorage.setItem(key, val); return true; } catch { return false; }
}
function storageRemove(key: string) {
  try { localStorage.removeItem(key); } catch { /* ignore */ }
}

export const SAVE_KEY = 'non-prophet-save';
const SAVE_VERSION = 4;
const RICH_THRESHOLD = 50_000_000;
const SKIM_THRESHOLD = 500_000;
const LEDGER_GOOD = 500;
const LEDGER_REAL_DEAL = 2000;
const LEDGER_BAD = -200;
const BASE_CAPACITY = 12;
const BASE_ATTRACTION = 0.05;
const BASE_FAITH_REGEN = 0.6;
const HEAT_DECAY = 0.05;
const TITHE_PER_MEMBER = 0.2;
export const GRACE_BONUS = 0.25;
const REMNANT_PER_GRACE = 10;
/** Below this faith, people quietly stop believing you. */
const BACKSLIDE_FAITH = 30;
const BOOM_CHANCE_PER_YEAR = 0.08;
/** How long the collection plate is catchable. */
export const PLATE_SECONDS = 9;
/** Max share of net income the pastor can quietly route to a personal account. */
export const MAX_CUT = 0.5;
export const MAX_FORCED_STRIKES = 3;
export const FORECLOSURE_SECONDS = 45;
export const TAKEOVER_SECONDS = 30;
export const EMPTY_ROOM_SECONDS = 30;

export type BoardSlotKind = 'flop' | 'fine' | 'hit' | 'whammy' | 'miracle';
export type BonusPrizeId = 'double_pot' | 'mega_boom' | 'charisma_boost' | 'redeem_wave' | 'crowd_surge';
export const MIRACLE_BONUS_SLOTS: BonusPrizeId[] = ['double_pot', 'mega_boom', 'charisma_boost', 'redeem_wave', 'crowd_surge'];

export type Modal =
  | { kind: 'welcome' }
  | { kind: 'sermon'; ids: string[]; tell: string; offcuff: boolean; occasion?: string; vibe?: CrowdVibe }
  | {
      kind: 'reveal';
      sermonId: string;
      tone: Tone;
      title: string;
      text: string;
      sub: string;
      quality: Quality;
      miracle?: boolean;
      stolen: boolean;
      slots: BoardSlotKind[];
      landedIdx: number;
      spinSeq: number;
      encoreCount: number;
      maxEncores: number;
      encoreMult: number;
      whammyBusted?: boolean;
      bankedCash: number;
      bankedSouls: number;
      bankedMembers: number;
      reclaimedSouls?: number;
      lostBefore?: number;
      lostAfter?: number;
      pendingReclaim?: { pct: number; minRescue: number; label: string };
      miracleBonusPhase?: 'none' | 'ready' | 'spinning' | 'won';
      bonusSlots?: BonusPrizeId[];
      bonusLandedIdx?: number;
      miracleBonusText?: string;
      easterEgg?: 'tribute' | 'patientzero';
    }
  | { kind: 'dilemma'; id: string }
  | { kind: 'result'; title: string; text: string; sub?: string }
  | { kind: 'news'; id: string; title: string; text: string; scandal: boolean; summary: string }
  | { kind: 'forgive'; forced: boolean }
  | { kind: 'apology'; text: string; grace: number; oldName: string; newName: string }
  | { kind: 'comeback' }
  | { kind: 'farewell'; reason: 'retire' | 'reckoning' }
  | { kind: 'reckoning' }
  | { kind: 'plate_pitch' }
  | { kind: 'confirm'; action: 'retire' | 'reset' | 'challenge'; title: string; text: string; confirmLabel: string; danger?: boolean; challenge?: ChallengeId }
  | {
      kind: 'offline';
      cash: number;
      members: number;
      souls: number;
      letters: number;
      seconds: number;
      capHours: number;
      boosted: boolean;
      digest: string;
      gambleState?: 'idle' | 'won' | 'lost';
      bonusBoom: boolean;
    };

export interface Mail {
  t: number;
  text: string;
  kind: MailKind;
  from?: string;
  toast?: boolean;
  action?: FocusTarget;
  autoFocus?: boolean;
}

export interface HallEntry {
  name: string;
  church: string;
  ending: EndingId;
  souls: number;
  soulsLost: number;
  lives: number;
  harmed: number;
  personal: number;
  years: number;
  scandals: number;
  at: number;
  otherSide?: boolean;
  blessed?: boolean;
  challenge?: ChallengeId;
}

export const HALL_KEY = 'non-prophet-hall';
const OTHER_SIDE_KEY = 'non-prophet-other-side';

export function isOtherSideUnlocked(): boolean {
  try {
    if (localStorage.getItem(OTHER_SIDE_KEY) === '1') return true;
    return loadHall().some((h) => h.ending === 'fraud' || h.ending === 'indicted' || h.ending === 'takeover' || h.otherSide);
  } catch {
    return false;
  }
}

export function loadHall(): HallEntry[] {
  try {
    return JSON.parse(localStorage.getItem(HALL_KEY) ?? '[]');
  } catch {
    return [];
  }
}

export interface State {
  version: number;
  title: string;
  pastorName: string;
  churchName: string;
  pastNames: string[];
  ageSeconds: number;
  reckoningYear: number;
  souls: number;
  soulsLost: number;
  /** The honest numbers. Real people. Not on the Jumbotron. */
  lives: number;
  harmed: number;
  cash: number;
  lifetimeCash: number;
  congregation: number;
  peakCongregation: number;
  faith: number;
  wallet: number;
  heat: number;
  grace: number;
  graceEarned: number;
  repentNotified: boolean;
  /** Spiritual Gifts bought with Grace. Survive every church and every life. */
  perks: string[];
  ledger: number;
  scandals: number;
  /** Forced Heat-100 collapses this life. At 3 strikes, federal indictment ends the run. */
  forcedCollapses: number;
  /** Seconds spent insolvent (cash $0 with negative net/s), approaching foreclosure. */
  bankruptSecs: number;
  /** Seconds spent at 100% Temptation, approaching hostile takeover. */
  takeoverSecs: number;
  /** Seconds spent with Faith 0% and an empty room (after early game). */
  emptySecs: number;
  /** Pastor's personal account: the cut, plus the resale value of the toys. */
  personal: number;
  cut: number;
  /** The Adversary's foothold, 0–100. Drains souls. */
  temptation: number;
  /** Preaching skill, 0–100. Practice raises it; letting staff do the work lets it rust. */
  oratory: number;
  lastQuality: Quality | null;
  /** Rolling memory of recent Sundays, −3 (rough patch) to +3 (electric). The gossip feed is its readout. */
  buzz: number;
  lastSundayAt: number;
  owned: Record<string, number>;
  /** Earned physical venue tier (0 Strip Mall .. 4 Global Campus). */
  buildingTier: number;
  unlocked: string[];
  taps: number;
  autoPreaches: number;
  tapsSinceSermon: number;
  lastSermonAt: number;
  nextDilemmaAt: number;
  usedDilemmas: string[];
  nextEventAt: number;
  recentEvents: string[];
  recentSermons: string[];
  recentTones: Tone[];
  recentOccasions: string[];
  boomUntil: number;
  boomText: string;
  boomsHit: number[];
  boomTaps: number;
  boomSouls: number;
  bestBoomTaps: number;
  bestBoomSouls: number;
  bestCps: number;
  pulpitEvent: PulpitEvent | null;
  nextPulpitEventAt: number;
  telethon: { until: number; duration: number; goal: number; taps: number } | null;
  nextTelethonAt: number;
  sceneEvent: SceneEvent | null;
  nextSceneEventAt: number;
  inbox: InboxMessage[];
  nextInboxAt: number;
  recentInbox: string[];
  inboxSeq: number;
  loyaltyUntil: number;
  agingSent: number[];
  cooldowns: Record<string, number>;
  plateUntil: number;
  flyer: Flyer | null;
  flyerSeq: number;
  nextPlateAt: number;
  platesCaught: number;
  sermonHits: number;
  pulpitWins: number;
  inboxAnswered: number;
  peakHypeMult: number;
  hype3Hits: number;
  hype4Hits: number;
  hype5Hits: number;
  encoreWins: number;
  tributeHits: number;
  goalIdx: number;
  goalTracks: [number, number, number];
  goalBaselines: [number | null, number | null, number | null];
  goalsClaimed: number;
  mail: Mail[];
  /** Monotonic counters for the unread badge. */
  mailTotal: number;
  mailSeen: number;
  nextLeakAt: number;
  modal: Modal | null;
  ended: boolean;
  ending: EndingId | null;
  ngPlus: boolean;
  challenge?: ChallengeId;
  showLedger: boolean;
  otherSide: boolean;
  rival: RivalChurch | null;
  /** Story chapter (1..5): progressively introduces systems without cutting depth. */
  chapter: number;
  deeds: Deeds;
  storyArcs: Partial<Record<StoryArcId, StoryArcProgress>>;
  lastSaved: number;
}

export interface Stats {
  capacity: number;
  rawCapacity: number;
  capacityCapped: boolean;
  buildingTier: number;
  attraction: number;
  faithRegen: number;
  soulsPerTap: number;
  soulsPerSec: number;
  flatCash: number;
  incomeMult: number;
  heatPerSec: number;
  ledgerPerSec: number;
  walletDrain: number;
  upkeep: number;
  autoTaps: number;
  tithes: number;
  gross: number;
  net: number;
  churn: number;
  growth: number;
  year: number;
  graceMult: number;
  pastoralCount: number;
  ministryCount: number;
  booming: boolean;
  boomLeft: number;
  plateLeft: number;
  pulpitEventLeft: number;
  telethonLeft: number;
  sceneEventLeft: number;
  /** Where Temptation is heading: positive = the Adversary is gaining. */
  temptationDrift: number;
  /** Souls/s the Adversary is currently claiming. */
  soulDrain: number;
  /** Souls/s backsliding because Faith dropped below 30%. */
  backslidePerSec: number;
  /** Cash/s routed to the pastor's own account. */
  cutPerSec: number;
  livesPerSec: number;
  harmPerSec: number;
  heatDecay: number;
  oratoryPerSec: number;
  oratoryRust: number;
  /** 0.6 (mumbling) to 1.4 (silver tongue). Scales sermon outcomes and word of mouth. */
  oratoryMult: number;
}

const rand = (n: number) => Math.floor(Math.random() * n);
const pick = <T>(arr: T[]): T => arr[rand(arr.length)];
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const jitter = (n: number) => n * (0.65 + Math.random() * 0.7);
const has = (s: State, perk: string) => s.perks.includes(perk);

function fresh(ngPlus = false, showLedger = false, challenge: ChallengeId = 'standard'): State {
  return {
    version: SAVE_VERSION,
    title: 'Pastor',
    pastorName: '',
    churchName: pick(CHURCH_NAMES),
    pastNames: [],
    ageSeconds: 0,
    reckoningYear: challenge === 'speedrun' ? 20 : 50 + rand(16),
    souls: 0,
    soulsLost: 0,
    lives: 0,
    harmed: 0,
    cash: 0,
    lifetimeCash: 0,
    congregation: BASE_CAPACITY,
    peakCongregation: BASE_CAPACITY,
    faith: 50,
    wallet: 1,
    heat: 0,
    grace: 0,
    graceEarned: 0,
    repentNotified: false,
    perks: [],
    ledger: 0,
    scandals: 0,
    forcedCollapses: 0,
    bankruptSecs: 0,
    takeoverSecs: 0,
    emptySecs: 0,
    personal: 0,
    cut: 0,
    temptation: 0,
    oratory: 25,
    lastQuality: null,
    buzz: 0,
    lastSundayAt: -100,
    owned: {},
    buildingTier: 0,
    unlocked: [],
    taps: 0,
    autoPreaches: 0,
    tapsSinceSermon: 0,
    lastSermonAt: 0,
    nextDilemmaAt: 3 * SECONDS_PER_YEAR,
    usedDilemmas: [],
    nextEventAt: 4.5 * SECONDS_PER_YEAR,
    recentEvents: [],
    recentSermons: [],
    recentTones: [],
    recentOccasions: [],
    boomUntil: 0,
    boomText: '',
    boomsHit: [],
    boomTaps: 0,
    boomSouls: 0,
    bestBoomTaps: 0,
    bestBoomSouls: 0,
    bestCps: 0,
    pulpitEvent: null,
    nextPulpitEventAt: 95,
    telethon: null,
    nextTelethonAt: 660,
    sceneEvent: null,
    nextSceneEventAt: 85,
    inbox: [],
    nextInboxAt: 75,
    recentInbox: [],
    inboxSeq: 1,
    loyaltyUntil: 0,
    agingSent: [],
    cooldowns: {},
    plateUntil: 0,
    flyer: null,
    flyerSeq: 1,
    nextPlateAt: 32,
    platesCaught: 0,
    sermonHits: 0,
    pulpitWins: 0,
    inboxAnswered: 0,
    peakHypeMult: 1,
    hype3Hits: 0,
    hype4Hits: 0,
    hype5Hits: 0,
    encoreWins: 0,
    tributeHits: 0,
    goalIdx: 0,
    goalTracks: [0, 0, 0],
    goalBaselines: [null, null, null],
    goalsClaimed: 0,
    mail: [],
    mailTotal: 0,
    mailSeen: 0,
    nextLeakAt: 80,
    modal: { kind: 'welcome' },
    ended: false,
    ending: null,
    ngPlus,
    challenge,
    showLedger,
    otherSide: false,
    rival: null,
    chapter: ngPlus ? 5 : 1,
    deeds: { toys: [], community: [], choices: [], apologies: 0, maxTier: 0, maxCut: 0 },
    storyArcs: {},
    lastSaved: Date.now(),
  };
}

export function milestoneMult(n: number): number {
  let m = 1;
  for (const t of [10, 25, 50, 100, 200]) if (n >= t) m *= 2;
  return m;
}

export function computeStats(s: State): Stats {
  const tierIdx = Math.max(0, Math.min(BUILDING_TIERS.length - 1, s.buildingTier ?? 0));
  const bt = BUILDING_TIERS[tierIdx];
  const st: Stats = {
    capacity: BASE_CAPACITY + bt.baseCapacity,
    rawCapacity: BASE_CAPACITY + bt.baseCapacity,
    capacityCapped: false,
    buildingTier: tierIdx,
    attraction: BASE_ATTRACTION,
    faithRegen: BASE_FAITH_REGEN,
    soulsPerTap: 1,
    soulsPerSec: 0,
    flatCash: 0,
    incomeMult: 1,
    heatPerSec: 0,
    ledgerPerSec: 0,
    walletDrain: 0,
    upkeep: 0,
    autoTaps: 0,
    tithes: 0,
    gross: 0,
    net: 0,
    churn: 0,
    growth: 0,
    year: 1 + s.ageSeconds / SECONDS_PER_YEAR,
    graceMult: 1 + Math.max(s.graceEarned, s.grace) * GRACE_BONUS,
    pastoralCount: 0,
    ministryCount: 0,
    booming: s.ageSeconds < s.boomUntil,
    boomLeft: Math.max(0, s.boomUntil - s.ageSeconds),
    plateLeft: Math.max(0, s.plateUntil - s.ageSeconds),
    pulpitEventLeft: s.pulpitEvent ? Math.max(0, s.pulpitEvent.until - s.ageSeconds) : 0,
    telethonLeft: s.telethon ? Math.max(0, s.telethon.until - s.ageSeconds) : 0,
    sceneEventLeft: s.sceneEvent ? Math.max(0, s.sceneEvent.until - s.ageSeconds) : 0,
    temptationDrift: 0,
    soulDrain: 0,
    backslidePerSec: 0,
    cutPerSec: 0,
    livesPerSec: 0,
    harmPerSec: 0,
    heatDecay: HEAT_DECAY * (has(s, 'teflon') ? 2 : 1),
    oratoryPerSec: 0,
    oratoryRust: 0,
    oratoryMult: 0.6 + (s.oratory / 100) * 0.8,
  };
  const upkeepMult = has(s, 'calling') ? 0.75 : 1;
  for (const item of ITEMS) {
    const n = s.owned[item.id] ?? 0;
    if (!n) continue;
    const e = item.effects;
    // Benefits scale with milestones; costs and side effects stay linear.
    const b = n * milestoneMult(n);
    st.capacity += (e.capacity ?? 0) * b;
    st.attraction += (e.attraction ?? 0) * b;
    st.faithRegen += (e.faithRegen ?? 0) * n;
    const sb = n * Math.sqrt(milestoneMult(n));
    st.soulsPerTap += (e.soulsPerTap ?? 0) * sb;
    st.soulsPerSec += (e.soulsPerSec ?? 0) * sb;
    st.flatCash += (e.cashPerSec ?? 0) * b;
    st.autoTaps += (e.autoTaps ?? 0) * b;
    st.heatPerSec += (e.heatPerSec ?? 0) * n;
    st.ledgerPerSec += (e.ledgerPerSec ?? 0) * n;
    st.walletDrain += (e.walletDrain ?? 0) * n;
    st.upkeep += (e.upkeep ?? 0) * n * (item.category === 'ministry' ? upkeepMult : 1);
    st.livesPerSec += (e.livesPerSec ?? 0) * n;
    st.harmPerSec += (e.harmPerSec ?? 0) * n;
    if (e.oratoryPerSec && (!e.oratoryCap || s.oratory < e.oratoryCap)) st.oratoryPerSec += e.oratoryPerSec * n;
    if (e.incomeMult) st.incomeMult *= Math.pow(e.incomeMult, n);
    if (item.category === 'pastoral') st.pastoralCount += n;
    if (item.category === 'ministry') st.ministryCount += n;
  }
  if (has(s, 'claimit')) {
    st.incomeMult *= 1.5;
    st.ledgerPerSec -= 0.02;
  }
  const ch = s.challenge ?? 'standard';
  if (ch === 'highroller') {
    st.incomeMult *= 2;
    st.heatPerSec *= 2;
  } else if (ch === 'poverty') {
    st.heatDecay *= 1.35;
    st.livesPerSec *= 1.5;
    if (st.ledgerPerSec > 0) st.ledgerPerSec *= 1.5;
  }
  st.rawCapacity = st.capacity;
  st.capacityCapped = Number.isFinite(bt.maxCapacity) && st.rawCapacity > bt.maxCapacity;
  if (Number.isFinite(bt.maxCapacity)) st.capacity = Math.min(st.capacity, bt.maxCapacity);
  const f = s.faith / 100;
  const mult = st.incomeMult * st.graceMult;
  st.tithes = s.congregation * f * s.wallet * TITHE_PER_MEMBER * mult;
  st.gross = st.tithes + st.flatCash * mult;
  st.cutPerSec = Math.max(0, st.gross - st.upkeep) * s.cut;
  st.net = st.gross - st.upkeep - st.cutPerSec;
  // The pastor's cut is the quietest sin in the game: slow heat, slow ledger.
  st.heatPerSec += s.cut * 0.06;
  st.ledgerPerSec -= s.cut * 0.08;
  const loyal = s.ageSeconds < s.loyaltyUntil;
  // Word of mouth: a bad preacher bleeds people even at high faith; a great one is a draw in itself.
  // A rough patch (buzz ≤ −2) makes people drift; an electric room pulls them in.
  st.churn = s.congregation * ((1 - f) * 0.003 + Math.max(0, 0.2 - s.oratory / 100) * 0.004) * (loyal ? 0.5 : 1) * (s.buzz <= -2 ? 1.4 : 1);
  const soulsBonus = 1 + Math.log10(1 + s.souls) * 0.15;
  st.growth =
    s.congregation < st.capacity ? st.attraction * bt.attractionMult * (s.otherSide ? 1 + s.temptation * 0.004 : 1) * (ch === 'speedrun' ? 1.8 : 1) * (0.5 + f) * soulsBonus * st.graceMult * st.oratoryMult * (1 + s.buzz * 0.06) : 0;

  // Temptation: fed by greed, heat and a bad ledger; starved by faith and ministry. Units: points/s.
  const greed = st.pastoralCount * 0.01 + s.cut * 0.08 + (has(s, 'lowplaces') ? 0.01 : 0);
  const sin = Math.max(0, -s.ledger) / 4000 + s.heat / 2000;
  const virtue = f * 0.03 + Math.min(st.ministryCount, 30) * 0.003 + Math.max(0, s.ledger) / 8000;
  st.temptationDrift = (s.chapter ?? 5) < 5 ? 0 : 0.007 + greed + sin - virtue;
  if (has(s, 'shepherd') && st.temptationDrift > 0) st.temptationDrift *= 0.5;
  // Passive drain is a trickle; the real losses arrive as exodus events with a story attached.
  st.soulDrain = s.otherSide ? 0 : s.souls * (s.temptation / 100) * 0.0004;
  st.backslidePerSec = s.faith < BACKSLIDE_FAITH ? s.souls * ((BACKSLIDE_FAITH - s.faith) / 100) * 0.004 : 0;
  // Higher skill rusts faster, especially when you let staff do all the talking.
  const staffFactor = 1 + Math.min(2, Math.log10(1 + st.autoTaps));
  st.oratoryRust = s.oratory > 15 ? ((s.oratory - 15) / 85) * 0.026 * staffFactor : 0;
  return st;
}

export function computeChapter(s: State): number {
  if (s.ngPlus || s.graceEarned > 0 || s.otherSide || s.buildingTier >= 2 || s.peakCongregation >= 120 || s.heat >= 25 || s.temptation >= 10) return 5;
  if (s.buildingTier >= 1 || s.peakCongregation >= 40) return 4;
  if (s.peakCongregation >= 28 || (s.owned.chairs ?? 0) >= 4 || s.taps >= 75) return 3;
  if (s.peakCongregation >= 16 || (s.owned.chairs ?? 0) >= 2) return 2;
  return 1;
}

export function itemCost(item: Item, owned: number): number {
  return Math.ceil(item.baseCost * Math.pow(item.growth, owned));
}

export function unlockHint(item: Item): string {
  const u = item.unlock;
  if (!u) return '';
  const parts: string[] = [];
  if (u.buildingTier) parts.push(`Move up to ${BUILDING_TIERS[u.buildingTier]?.name ?? 'next church'}`);
  if (u.congregation) parts.push(`${u.congregation.toLocaleString()} congregation`);
  if (u.souls) parts.push(`${u.souls.toLocaleString()} souls`);
  if (u.lifetimeCash) parts.push(`$${u.lifetimeCash.toLocaleString()} lifetime`);
  if (u.owned) {
    const dep = ITEMS.find((i) => i.id === u.owned![0]);
    parts.push(`${u.owned[1]} × ${dep?.name ?? u.owned[0]}`);
  }
  return parts.join(' · ');
}

class Game {
  s = $state<State>(fresh());
  stats = $derived(computeStats(this.s));
  speed = $state(1);
  private speedListeners: ((ratio: number) => void)[] = [];
  onSpeedChange(fn: (ratio: number) => void) {
    this.speedListeners.push(fn);
  }
  toggleFastSpeed() {
    if (!cosmetics.has('keepsake-thankyou')) return;
    const prev = this.speed;
    const next = prev === 2 ? 1 : 2;
    this.speed = next;
    const ratio = next / prev;
    const s = this.s;
    if (s.flyer && s.flyer.until > s.ageSeconds) {
      s.flyer.until = s.ageSeconds + (s.flyer.until - s.ageSeconds) * ratio;
      s.plateUntil = s.flyer.until;
    }
    if (s.sceneEvent && s.sceneEvent.until > s.ageSeconds) {
      s.sceneEvent.until = s.ageSeconds + (s.sceneEvent.until - s.ageSeconds) * ratio;
    }
    if (s.pulpitEvent && s.pulpitEvent.until > s.ageSeconds) {
      s.pulpitEvent.until = s.ageSeconds + (s.pulpitEvent.until - s.ageSeconds) * ratio;
      if (s.pulpitEvent.readyAt !== undefined && s.pulpitEvent.readyAt > s.ageSeconds) {
        s.pulpitEvent.readyAt = s.ageSeconds + (s.pulpitEvent.readyAt - s.ageSeconds) * ratio;
      }
    }
    for (const fn of this.speedListeners) fn(ratio);
  }
  private sermonNotified = false;
  get boomDuration(): number {
    return BOOM_SECONDS + (cosmetics.has('halo-crown') ? 5 : 0);
  }
  boomBeatPb = $state(false);
  /** Previous Soul Boom click record going into the current Boom so the live scoreboard shows what you're chasing! */
  boomPrevRecord = $state(0);
  /** Live Fervor / Hype meter (0..100) from active tapping -> ×1 / ×1.5 / ×2 / ×3 / ×4 / ×5 tap bonus. */
  hype = $state(0);
  private lastTapPerf = 0;
  private botStreakSecs = 0;
  private onAirCued = false;
  private wasBooming = false;
  private boomActiveDuration = BOOM_SECONDS;
  private recentTapTimes: number[] = [];
  /** Breathing-room timestamp (ageSeconds) after closing a modal so unprompted popups never stack back-to-back. */
  private quietUntil = 0;

  get hypeMult(): number {
    if (this.hype >= 94) return 5;
    if (this.hype >= 80) return 4;
    if (this.hype >= 62) return 3;
    if (this.hype >= 40) return 2;
    if (this.hype >= 20) return 1.5;
    return 1;
  }
  private warnedBankrupt = false;
  private warnedTakeover = false;
  private warnedEmpty = false;

  private timer: ReturnType<typeof setInterval> | null = null;
  private lastTick = 0;
  private sinceSave = 0;
  private tapAccum = 0;

  // ---------- lifecycle ----------

  private lifecycleBound = false;

  start() {
    if (this.timer) return;
    if (import.meta.env.DEV) {
      const sp = Number(new URLSearchParams(location.search).get('speed'));
      if (Number.isFinite(sp) && sp >= 1 && sp <= 4) this.speed = sp;
    }
    const inviteRoom = new URLSearchParams(location.search).get('room');
    if (inviteRoom) {
      const code = setRoomCode(inviteRoom);
      if (code) setTimeout(() => this.post(`👥 Joined Private Group Leaderboard: ${code}. Open Pastor → Board to see your group!`, 'note', undefined, true, 'board'), 500);
    }
    this.load();
    void initNativeBilling(this.displayName);
    const billingToast = handleBillingReturnUrl(this.displayName);
    if (billingToast) setTimeout(() => this.post(billingToast), 450);
    this.lastTick = performance.now();
    this.timer = setInterval(() => this.frame(), 100);
    if (!this.lifecycleBound) {
      this.lifecycleBound = true;
      document.addEventListener('visibilitychange', () => document.hidden && this.save());
      window.addEventListener('pagehide', () => this.save());
      window.addEventListener('beforeunload', () => this.save());
      native.init({
        onBackground: () => {
          this.save();
          return {
            churchName: this.s.churchName,
            capHours: cosmetics.has('halo-prism') ? 12 : 8,
            active: !this.s.ended && !this.s.modal && this.s.chapter >= 2,
          };
        },
        onForeground: () => {
          this.lastTick = performance.now();
        },
      });
    }
  }

  private frame() {
    const now = performance.now();
    const real = (now - this.lastTick) / 1000;
    this.lastTick = now;
    if (!Number.isFinite(real) || real <= 0) return;
    if (real > 30) {
      this.offline(real);
      return;
    }
    // Substep stalled frames (<= 0.5s game-dt per step) so mobile tab throttling never causes Euler blowup.
    let rem = real * this.speed;
    while (rem > 0.0001) {
      const step = Math.min(rem, 0.5);
      this.tick(step);
      rem -= step;
      if (this.s.ended || this.s.modal || ui.devilActive || ui.paused) break;
    }
    this.sinceSave += real;
    if (this.sinceSave > 5) {
      this.sinceSave = 0;
      this.save();
    }
  }

  save() {
    this.s.lastSaved = Date.now();
    storageSet(SAVE_KEY, JSON.stringify(this.s));
  }

  /** Export full profile (Pastor save, Hall of Pastors, Blessings, Group Code) as a portable backup string. */
  exportSaveCode(): string {
    this.save();
    const payload = {
      v: 1,
      save: this.s,
      hall: loadHall(),
      cosmetics: storageGet('non-prophet-cosmetics'),
      otherSide: storageGet(OTHER_SIDE_KEY),
      room: getRoomCode(),
    };
    const bytes = new TextEncoder().encode(JSON.stringify(payload));
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return 'NP1:' + btoa(bin);
  }

  /** Restore a previously exported NP1 backup string safely without a full WebView reload. */
  importSaveCode(raw: string): { ok: boolean; msg: string } {
    try {
      const trimmed = raw.trim();
      if (!trimmed.startsWith('NP1:')) return { ok: false, msg: 'Invalid code (must start with NP1:).' };
      const bin = atob(trimmed.slice(4));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const parsed = JSON.parse(new TextDecoder().decode(bytes)) as {
        v?: number;
        save?: Partial<State>;
        hall?: HallEntry[];
        cosmetics?: string | null;
        otherSide?: string | null;
        room?: string;
      };
      const ver = parsed.save?.version;
      if (!parsed.save || typeof ver !== 'number' || !Number.isInteger(ver) || ver < 1 || ver > SAVE_VERSION) {
        return { ok: false, msg: 'Backup code has an incompatible or missing save version.' };
      }
      if (typeof parsed.cosmetics === 'string') {
        // Validate JSON before persisting
        JSON.parse(parsed.cosmetics);
        storageSet('non-prophet-cosmetics', parsed.cosmetics);
        cosmetics.reload();
      }
      storageSet(SAVE_KEY, JSON.stringify(parsed.save));
      if (Array.isArray(parsed.hall)) storageSet(HALL_KEY, JSON.stringify(parsed.hall.slice(0, 20)));
      if (parsed.otherSide === '1') storageSet(OTHER_SIDE_KEY, '1');
      if (typeof parsed.room === 'string' && parsed.room) setRoomCode(parsed.room);
      this.load();
      this.save();
      return { ok: true, msg: 'Save restored!' };
    } catch {
      return { ok: false, msg: 'Could not read that backup code.' };
    }
  }

  private resetRuntimeFlags() {
    this.warnedBankrupt = false;
    this.warnedTakeover = false;
    this.warnedEmpty = false;
    this.sermonNotified = false;
    this.wasBooming = false;
    this.boomBeatPb = false;
    this.tapAccum = 0;
    this.recentTapTimes = [];
    this.hype = 0;
    this.botStreakSecs = 0;
  }

  private load() {
    const raw = storageGet(SAVE_KEY);
    if (!raw) return;
    try {
      const data = JSON.parse(raw) as Partial<State>;
      if (!data || typeof data !== 'object' || typeof data.version !== 'number' || data.version < 1 || data.version > SAVE_VERSION) return;
      const base = fresh();
      const merged: State = { ...base, ...data, version: SAVE_VERSION };
      // Sanitize critical numeric & collection fields so a corrupt save never poisons math with NaN or crashes load()
      const numOr = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
      merged.cash = Math.max(0, numOr(merged.cash, 0));
      merged.lifetimeCash = Math.max(0, numOr(merged.lifetimeCash, 0));
      merged.souls = Math.max(0, numOr(merged.souls, 0));
      merged.soulsLost = Math.max(0, numOr(merged.soulsLost, 0));
      merged.congregation = Math.max(1, numOr(merged.congregation, BASE_CAPACITY));
      merged.peakCongregation = Math.max(merged.congregation, numOr(merged.peakCongregation, BASE_CAPACITY));
      merged.faith = clamp(numOr(merged.faith, 50), 0, 100);
      merged.heat = clamp(numOr(merged.heat, 0), 0, 100);
      merged.oratory = clamp(numOr(merged.oratory, 25), 0, 100);
      merged.temptation = clamp(numOr(merged.temptation, 0), 0, 100);
      merged.ageSeconds = Math.max(0, numOr(merged.ageSeconds, 0));
      merged.sermonHits = Math.max(0, numOr(merged.sermonHits, 0));
      merged.pulpitWins = Math.max(0, numOr(merged.pulpitWins, 0));
      merged.inboxAnswered = Math.max(0, numOr(merged.inboxAnswered, 0));
      merged.peakHypeMult = Math.max(1, numOr(merged.peakHypeMult, 1));
      merged.hype3Hits = Math.max(0, Math.floor(numOr(merged.hype3Hits, 0)));
      merged.hype4Hits = Math.max(0, Math.floor(numOr(merged.hype4Hits, 0)));
      merged.hype5Hits = Math.max(0, Math.floor(numOr(merged.hype5Hits, 0)));
      merged.encoreWins = Math.max(0, numOr(merged.encoreWins, 0));
      merged.tributeHits = Math.max(0, numOr(merged.tributeHits, 0));
      if (!merged.storyArcs || typeof merged.storyArcs !== 'object') merged.storyArcs = {};
      merged.telethon = null;
      merged.nextTelethonAt = Math.max(merged.ageSeconds + 180, numOr(merged.nextTelethonAt, 660));
      merged.goalIdx = Math.max(0, Math.floor(numOr(merged.goalIdx, 0)));
      const hadBaselines = Array.isArray(data.goalBaselines) && data.goalBaselines.length === 3;
      if (!Array.isArray(merged.goalTracks) || merged.goalTracks.length !== 3) {
        const legacy = Math.floor(merged.goalIdx / 3);
        merged.goalTracks = [legacy, legacy, legacy];
      } else {
        merged.goalTracks = [
          Math.max(0, Math.floor(numOr(merged.goalTracks[0], 0))),
          Math.max(0, Math.floor(numOr(merged.goalTracks[1], 0))),
          Math.max(0, Math.floor(numOr(merged.goalTracks[2], 0))),
        ];
      }
      if (hadBaselines) {
        const b = data.goalBaselines as (number | null)[];
        merged.goalBaselines = [
          typeof b[0] === 'number' && Number.isFinite(b[0]) ? b[0] : null,
          typeof b[1] === 'number' && Number.isFinite(b[1]) ? b[1] : null,
          typeof b[2] === 'number' && Number.isFinite(b[2]) ? b[2] : null,
        ];
      } else {
        merged.goalBaselines = [null, null, null];
      }
      merged.goalsClaimed = Math.max(merged.goalIdx, Math.floor(numOr(merged.goalsClaimed, 0)));
      merged.lastSaved = numOr(merged.lastSaved, Date.now());
      merged.owned = merged.owned && typeof merged.owned === 'object' ? merged.owned : {};
      merged.perks = Array.isArray(merged.perks) ? merged.perks : [];
      merged.unlocked = Array.isArray(merged.unlocked) ? merged.unlocked : [];
      merged.pastNames = Array.isArray(merged.pastNames) ? merged.pastNames : [];
      merged.mail = Array.isArray(merged.mail) ? merged.mail : [];
      merged.inbox = Array.isArray(merged.inbox) ? merged.inbox : [];
      Object.assign(this.s, merged);

      if (this.s.grace > this.s.graceEarned) this.s.graceEarned = this.s.grace;
      if (data.buildingTier === undefined) {
        const itemCap = computeStats({ ...this.s, buildingTier: 0 }).rawCapacity;
        this.s.buildingTier = Math.min(BUILDING_TIERS.length - 1, Math.floor(Math.log10(Math.max(itemCap, 12) / 12) * 1.6));
        // Repair legacy v1 saves accidentally bumped past their congregation during initial buildingTier migration.
        while (this.s.buildingTier > 0) {
          const req = BUILDING_TIERS[this.s.buildingTier];
          if (!req || this.s.peakCongregation < req.minCongregation) this.s.buildingTier--;
          else break;
        }
      } else {
        this.s.buildingTier = clamp(Math.floor(numOr(this.s.buildingTier, 0)), 0, BUILDING_TIERS.length - 1);
      }
      if (!this.s.deeds || typeof this.s.deeds !== 'object') {
        this.s.deeds = { toys: [], community: [], choices: [], apologies: this.s.pastNames.length, maxTier: this.s.buildingTier, maxCut: Math.round(this.s.cut * 100) };
      }
      if (!Array.isArray(this.s.deeds.toys)) this.s.deeds.toys = [];
      if (!Array.isArray(this.s.deeds.community)) this.s.deeds.community = [];
      if (!Array.isArray(this.s.deeds.choices)) this.s.deeds.choices = [];
      for (const it of ITEMS) {
        if ((this.s.owned[it.id] ?? 0) > 0) {
          if (it.category === 'pastoral' && !this.s.deeds.toys.includes(it.id)) this.s.deeds.toys.push(it.id);
          if (it.category === 'ministry' && !this.s.deeds.community.includes(it.id)) this.s.deeds.community.push(it.id);
        }
      }
      this.s.deeds.maxTier = Math.max(numOr(this.s.deeds.maxTier, 0), this.s.buildingTier);
      this.s.deeds.maxCut = Math.max(numOr(this.s.deeds.maxCut, 0), Math.round(this.s.cut * 100));
      if (data.chapter === undefined) {
        this.s.chapter = Math.max(computeChapter(this.s), this.s.ageSeconds >= 240 ? 4 : 1);
      } else {
        this.s.chapter = Math.max(1, Math.min(5, Math.max(numOr(data.chapter, 1), computeChapter(this.s))));
      }
      if ((this.s.chapter ?? 1) >= 5) this.ensureGoalBaselines();
      this.resetRuntimeFlags();
      const away = (Date.now() - this.s.lastSaved) / 1000;
      if (Number.isFinite(away) && away > 30) this.offline(away);
    } catch {
      storageRemove(SAVE_KEY);
    }
  }

  private static readonly OFFLINE_DIGESTS: string[] = [
    'Josh accidentally ordered 400 fog machines on the church card. Somehow attendance went up.',
    'Mrs. Alvarez reorganized the entire lobby coffee bar. Productivity tripled.',
    'The associate pastor tried an interpretive mime sermon. Everyone donated just to make it end.',
    'A stray beagle wandered onto the stage during rehearsals and got a standing ovation.',
    'The livestream accidentally stayed on the empty parking lot for three hours. 14,000 views.',
    'Someone replaced the offering baskets with tap-to-pay tablets. Zero complaints.',
    'The youth band covered an 80s power ballad at 112 decibels. Three windows rattled, two families joined.',
    'Brother Dale fixed the sound board with duct tape and a prayer. It actually sounds warmer now.',
    'A local food blogger reviewed the fellowship hall donuts. Four stars, "surprisingly transcendent."',
    'The sanctuary thermostat broke at 64°F. Nobody fell asleep during announcements.',
    'Ruth quietly paid off three families’ electric bills from the hospitality jar and didn’t put it on the Jumbotron.',
    'Your voicemail hit 99 messages. Eighty of them are asking what hair product you use.',
  ];

  private offline(seconds: number) {
    const s = this.s;
    if (s.ended || s.modal || ui.devilActive || !Number.isFinite(seconds) || seconds <= 0) return;
    const boosted = cosmetics.has('halo-prism');
    const capHours = boosted ? 12 : 8;
    const eff = boosted ? 0.8 : 0.5;
    const capped = Math.min(seconds, capHours * 3600);
    const st = this.stats;
    const cash = Math.max(0, st.net) * capped * eff;

    let members = 0;
    const netGrowth = st.growth - st.churn;
    if (netGrowth > 0 && s.congregation < st.capacity) {
      members = Math.min(st.capacity - s.congregation, netGrowth * capped * eff * 0.45);
      s.congregation += members;
      s.peakCongregation = Math.max(s.peakCongregation, s.congregation);
    }

    let souls = 0;
    if (s.faith >= BACKSLIDE_FAITH) {
      souls = (s.congregation * (s.faith / 100) * 0.02 + st.soulsPerSec) * capped * eff * 0.65;
      s.souls += souls;
    }

    let letters = 0;
    if (this.mailUnlocked && capped >= 600) {
      const want = capped >= 7200 ? 2 : 1;
      for (let i = 0; i < want; i++) {
        if (this.spawnInbox(true)) letters++;
      }
    }

    this.checkUnlocks();
    this.checkChapter();
    if (capped >= 60 && (cash >= 1 || members >= 1 || souls >= 5 || letters > 0) && !s.modal) {
      s.modal = {
        kind: 'offline',
        cash,
        members,
        souls,
        letters,
        seconds: capped,
        capHours,
        boosted,
        digest: pick(Game.OFFLINE_DIGESTS),
        gambleState: 'idle',
        bonusBoom: capped >= 900,
      };
    } else {
      s.cash += cash;
      s.lifetimeCash += cash;
      if (st.cutPerSec > 0) s.personal += st.cutPerSec * capped * eff;
    }
  }

  /** Collect (or Press Your Luck 2× gamble) the pending offline collection plate! */
  collectOffline(gamble = false) {
    const s = this.s;
    const m = s.modal;
    if (!m || m.kind !== 'offline') return;

    if (gamble && m.gambleState === 'idle' && m.cash >= 1) {
      const won = Math.random() < 0.72;
      if (won) {
        sound.miracle(s.buildingTier);
        native.boom();
        s.modal = {
          ...m,
          cash: m.cash * 2,
          gambleState: 'won',
          digest: 'NO WHAMMIES! A mysterious back-row donor matched the entire offline collection dollar-for-dollar!',
        };
      } else {
        sound.whammy();
        native.warning();
        s.modal = {
          ...m,
          cash: m.cash * 0.65,
          gambleState: 'lost',
          digest: 'The church accountant spotted a "miscellaneous catering" receipt and trimmed 35% off the plate. Still a solid haul!',
        };
      }
      return;
    }

    const eff = m.boosted ? 0.8 : 0.5;
    s.cash += m.cash;
    s.lifetimeCash += m.cash;
    if (this.stats.cutPerSec > 0) {
      const mult = m.gambleState === 'won' ? 2 : m.gambleState === 'lost' ? 0.65 : 1;
      s.personal += this.stats.cutPerSec * m.seconds * eff * mult;
    }
    const grantBoom = m.bonusBoom;
    s.modal = null;
    sound.buy();
    if (grantBoom) {
      this.triggerMiniBoom(10);
      s.boomText = 'WELCOME BACK! The room erupted when you walked in! 10s Soul Boom!';
      sound.boom(s.buildingTier);
      native.boom();
      ui.jumpTo('pulpit');
    }
    this.save();
  }

  wipe() {
    storageRemove(SAVE_KEY);
    Object.assign(this.s, fresh());
    this.resetRuntimeFlags();
    ui.tab = 'build';
    ui.build = 'church';
  }

  // ---------- simulation ----------

  private tick(dt: number) {
    const s = this.s;
    // The world waits while you decide or pause. Otherwise a sermon left open overnight ages you a century.
    if (s.ended || s.modal || ui.devilActive || ui.paused) return;
    const st = this.stats;
    const readingMail = ui.tab === 'mail';

    s.ageSeconds += dt;
    if (this.hype > 0 && performance.now() - this.lastTapPerf > 2600) {
      const decayRate = readingMail ? 4 : 14;
      this.hype = Math.max(0, this.hype - decayRate * (dt / Math.max(1, this.speed)));
    }
    if (this.botStreakSecs > 0 && performance.now() - this.lastTapPerf > 1000) {
      this.botStreakSecs = 0;
    }

    const income = st.net * dt;
    s.cash = Math.max(0, s.cash + income);
    if (income > 0) s.lifetimeCash += income;
    s.personal += st.cutPerSec * dt;

    // Quadratic decay: each extra point of faith costs more to hold, so regen has diminishing returns.
    const f01 = s.faith / 100;
    s.faith = clamp(s.faith + (st.faithRegen - f01 * f01 * 4 * (cosmetics.has('theme-stained') ? 0.85 : 1)) * dt, 0, 100);
    s.wallet = clamp(s.wallet + ((1 - s.wallet) * 0.01 - st.walletDrain) * dt, 0.1, 1.5);
    s.heat = clamp(s.heat + (st.heatPerSec - st.heatDecay) * dt, 0, 100);
    s.lives += st.livesPerSec * dt;
    // Skill rusts slowly toward 10 unless you practise (taps, Sundays) or train (items).
    s.oratory = clamp(s.oratory + (st.oratoryPerSec - st.oratoryRust) * dt, 0, 100);
    s.harmed += st.harmPerSec * dt;
    s.ledger += st.ledgerPerSec * dt;

    const grown = s.congregation + st.growth * dt;
    const next = (grown > st.capacity ? Math.max(s.congregation, st.capacity) : grown) - st.churn * dt;
    s.congregation = Math.max(1, next);
    s.peakCongregation = Math.max(s.peakCongregation, s.congregation);

    s.souls += (s.congregation * f01 * 0.02 + st.soulsPerSec) * dt;
    if (s.faith < BACKSLIDE_FAITH) {
      const lost = Math.min(s.souls, st.backslidePerSec * dt);
      s.souls -= lost;
      s.soulsLost += lost;
    }

    s.temptation = clamp(s.temptation + st.temptationDrift * dt, 0, 100);
    if (st.soulDrain > 0) {
      const taken = Math.min(s.souls, st.soulDrain * dt);
      s.souls -= taken;
      s.soulsLost += taken;
    }

    if (st.autoTaps > 0) {
      // Staff preach on a fixed cadence; the accumulator carries fractional preaches across frames.
      this.tapAccum = Math.min(this.tapAccum + st.autoTaps * dt, 50);
      let n = 0;
      while (this.tapAccum >= 1 && n < 50) {
        this.tapAccum -= 1;
        this.tapEffect(false);
        n++;
      }
      if (n) s.autoPreaches += n;
    }

    this.checkUnlocks();
    this.checkChapter();
    this.checkBoom(dt);
    this.tickLiveEvents();
    if (!readingMail && this.swoopersUnlocked && s.ageSeconds >= s.nextPlateAt && s.ageSeconds >= s.plateUntil && !s.sceneEvent) this.spawnPlate();
    if (this.mailUnlocked && s.ageSeconds >= s.nextInboxAt) this.spawnInbox();

    if (st.year >= s.reckoningYear) {
      s.modal = { kind: 'farewell', reason: 'reckoning' };
      return;
    }
    if (s.heat >= 100) {
      if (s.forcedCollapses >= MAX_FORCED_STRIKES - 1) {
        s.forcedCollapses++;
        s.scandals++;
        return this.lose('indicted');
      }
      sound.warning();
      s.modal = { kind: 'forgive', forced: true };
      return;
    }
    // Early lose conditions with live countdowns so a paying-attention player can recover.
    if (s.cash <= 0.01 && st.net < -0.01) {
      s.bankruptSecs += dt;
      if (s.bankruptSecs >= 2 && !this.warnedBankrupt) {
        this.warnedBankrupt = true;
        sound.warning();
        this.post('🚨 Foreclosure notice! Cash is $0 and upkeep exceeds income. Preach or cut expenses!', 'news', 'First National Bank', true, 'pulpit', true);
      }
      if (s.bankruptSecs >= FORECLOSURE_SECONDS) return this.lose('foreclosed');
    } else {
      s.bankruptSecs = Math.max(0, s.bankruptSecs - dt * 2.5);
      if (s.bankruptSecs <= 0.1) this.warnedBankrupt = false;
    }

    if (!s.otherSide && s.temptation >= 99.9) {
      s.takeoverSecs += dt;
      if (s.takeoverSecs >= 1.5 && !this.warnedTakeover) {
        this.warnedTakeover = true;
        sound.warning();
        this.post('🔱 The man in the very good suit is walking up the steps with a deed. Rebuke him in the scene!', 'news', 'the ushers', true, 'stage', true);
      }
      if (s.takeoverSecs >= TAKEOVER_SECONDS) return this.lose('takeover');
    } else {
      s.takeoverSecs = Math.max(0, s.takeoverSecs - dt * 2);
      if (s.takeoverSecs <= 0.1) this.warnedTakeover = false;
    }

    if (s.peakCongregation >= 20 && st.year >= 2 && s.faith <= 0.5 && s.congregation <= 2.5) {
      s.emptySecs += dt;
      if (s.emptySecs >= 1.5 && !this.warnedEmpty) {
        this.warnedEmpty = true;
        sound.warning();
        this.post('🚪 The pews are empty and Faith is gone. Preach before the landlord changes the locks!', 'news', 'the landlord', true, 'pulpit', true);
      }
      if (s.emptySecs >= EMPTY_ROOM_SECONDS) return this.lose('abandoned');
    } else {
      s.emptySecs = Math.max(0, s.emptySecs - dt * 2);
      if (s.emptySecs <= 0.1) this.warnedEmpty = false;
    }

    // Rival neighbor church grows across the highway in "The Other Side" mode.
    if (s.otherSide && s.rival) {
      const grow = (0.06 + Math.log10(1 + s.rival.flock) * 0.14) * dt;
      s.rival.flock = Math.min(25_000, s.rival.flock + grow);
      s.rival.faith = clamp(s.rival.faith + (74 - s.rival.faith) * 0.005 * dt, 15, 95);
    }

    // Satirical Year-10 "Collection Plate" one-time preview prompt (only when store billing or web preview is active and player hasn't bought a Blessing yet).
    if (st.year >= 10 && !cosmetics.s.plateShown && !cosmetics.hasPaidBlessing && !s.modal && (!isNativePlatform() || isNativeStoreConfigured())) {
      s.modal = { kind: 'plate_pitch' };
      return;
    }

    for (const [yr, text] of AGING) {
      if (st.year >= yr && !s.agingSent.includes(yr)) {
        s.agingSent.push(yr);
        this.post(text, 'letter', 'a quiet moment', false);
      }
    }
    const canPopup = !readingMail && s.ageSeconds >= this.quietUntil;
    if (canPopup && s.ageSeconds >= s.nextDilemmaAt) return this.openDilemma();
    if (canPopup && s.ageSeconds >= s.nextEventAt && !st.booming) return this.fireEvent();
    if (this.sermonReady && !this.sermonNotified) {
      this.sermonNotified = true;
      sound.inbox();
    }
    if (this.mailUnlocked && s.ageSeconds >= s.nextLeakAt) this.leak();
  }

  private checkUnlocks() {
    const s = this.s;
    if (!s.repentNotified && s.peakCongregation >= 50) {
      s.repentNotified = true;
      if (s.graceEarned === 0) {
        this.post('✦ Unlocked: Ask forgiveness (Pastor tab). Close this venue, claim Grace, and reopen stronger.', 'note', undefined, true, 'pastor');
      }
    }
    for (const item of ITEMS) {
      if (!item.unlock || s.unlocked.includes(item.id)) continue;
      const u = item.unlock;
      const ok =
        (u.congregation === undefined || s.peakCongregation >= u.congregation) &&
        (u.souls === undefined || s.souls >= u.souls) &&
        (u.lifetimeCash === undefined || s.lifetimeCash >= u.lifetimeCash) &&
        (u.owned === undefined || (s.owned[u.owned[0]] ?? 0) >= u.owned[1]) &&
        (u.buildingTier === undefined || s.buildingTier >= u.buildingTier);
      if (ok) {
        s.unlocked.push(item.id);
        this.post(`Unlocked: ${item.icon} ${item.name}. ${item.truth}`);
      }
    }
  }

  isUnlocked(item: Item): boolean {
    if (!item.unlock) return true;
    if (item.unlock.buildingTier && this.s.buildingTier < item.unlock.buildingTier) return false;
    return this.s.unlocked.includes(item.id);
  }

  get currentBuilding(): BuildingTier {
    return BUILDING_TIERS[Math.max(0, Math.min(BUILDING_TIERS.length - 1, this.s.buildingTier))];
  }

  get nextBuilding(): BuildingTier | null {
    return BUILDING_TIERS[this.s.buildingTier + 1] ?? null;
  }

  buildingCost(tier: BuildingTier): number {
    const prevBest = this.s.deeds?.maxTier ?? 0;
    return tier.tier <= prevBest ? Math.round(tier.cost * 0.75) : tier.cost;
  }

  canUpgradeBuilding(): boolean {
    const next = this.nextBuilding;
    if (!next || this.s.ended) return false;
    if (this.s.congregation < next.minCongregation) return false;
    if (next.minOratory && this.s.oratory < next.minOratory) return false;
    if (next.minOwned && (this.s.owned[next.minOwned[0]] ?? 0) < next.minOwned[1]) return false;
    return this.s.cash >= this.buildingCost(next);
  }

  upgradeBuilding() {
    const next = this.nextBuilding;
    if (!next || !this.canUpgradeBuilding()) return;
    this.s.cash -= this.buildingCost(next);
    this.s.buildingTier = next.tier;
    this.s.deeds.maxTier = Math.max(this.s.deeds.maxTier, next.tier);
    this.checkUnlocks();
    this.checkChapter();
    sound.buy();
    sound.ribbonCut(this.s.buildingTier);
    native.success();
    ui.triggerGrandOpening(next.tier, next.name, next.icon);
    this.post(`🏛️ Ribbon cutting! ${this.s.churchName} moved up to ${next.name}. ${next.blurb}`);
  }

  get sermonProgress(): number {
    if (!this.sermonsUnlocked) return 0;
    const speedrun = this.s.challenge === 'speedrun';
    const tapTarget = speedrun ? Math.round(TAPS_PER_SERMON * 0.67) : TAPS_PER_SERMON;
    const idleTarget = speedrun ? Math.round(SERMON_IDLE_SECONDS * 0.67) : SERMON_IDLE_SECONDS;
    const tapPct = (this.s.tapsSinceSermon / tapTarget) * 100;
    const timePct = ((this.s.ageSeconds - this.s.lastSermonAt) / idleTarget) * 100;
    return Math.max(0, Math.min(100, Math.max(tapPct, timePct)));
  }

  get sermonReady(): boolean {
    return this.sermonsUnlocked && !this.s.ended && !this.s.modal && this.sermonProgress >= 100;
  }

  deliverSermon() {
    if (!this.sermonReady) return;
    this.sermonNotified = false;
    this.openSermon();
  }

  private checkChapter() {
    const target = computeChapter(this.s);
    if (target > (this.s.chapter ?? 1)) {
      const prev = this.s.chapter ?? 1;
      this.s.chapter = target;
      for (let c = prev + 1; c <= target; c++) {
        const info = CHAPTERS[c - 1];
        if (info) this.post(info.toast);
      }
      sound.blessing();
      native.success();
      if (target >= 2) void native.requestNotificationsOnce();
      if (target >= 5) this.ensureGoalBaselines();
    }
  }

  get chapter(): number {
    return this.s.chapter ?? 5;
  }

  get chapterInfo(): ChapterInfo {
    return CHAPTERS[Math.min(CHAPTERS.length - 1, Math.max(0, this.chapter - 1))];
  }

  get outreachUnlocked(): boolean {
    return this.chapter >= 2;
  }

  get sermonsUnlocked(): boolean {
    return this.chapter >= 2;
  }

  get heatUnlocked(): boolean {
    return this.chapter >= 2;
  }

  get oratoryUnlocked(): boolean {
    return this.chapter >= 3;
  }

  get mailUnlocked(): boolean {
    return this.chapter >= 3;
  }

  get staffUnlocked(): boolean {
    return this.chapter >= 3 || this.s.unlocked.includes('homiletics') || this.s.unlocked.includes('associate');
  }

  get spendUnlocked(): boolean {
    return this.chapter >= 4;
  }

  get pastorTabUnlocked(): boolean {
    return this.chapter >= 4;
  }

  get swoopersUnlocked(): boolean {
    return this.chapter >= 4;
  }

  get spotlightUnlocked(): boolean {
    return this.chapter >= 5;
  }

  private checkBoom(dt: number) {
    const s = this.s;
    if (this.stats.booming) return;
    // Enforce a real breather (~75s) after any Soul Boom ends so booms never fire back-to-back!
    if (s.boomUntil > 0 && s.ageSeconds - s.boomUntil < 75 * this.speed) return;
    const newlyCrossed = SOUL_MILESTONES.filter((m) => s.souls >= m && !s.boomsHit.includes(m));
    if (newlyCrossed.length > 0) {
      for (const m of newlyCrossed) s.boomsHit.push(m);
      const highest = newlyCrossed[newlyCrossed.length - 1];
      return this.startBoom(`${highest.toLocaleString()} SOULS! ` + pick(BOOMS));
    }
    // An electric room is where revivals start (never back-to-back).
    const boomChance = BOOM_CHANCE_PER_YEAR * (s.buzz >= 3 ? 2 : s.buzz >= 2 ? 1.4 : 1);
    if (s.ageSeconds > SECONDS_PER_YEAR && Math.random() < (boomChance / SECONDS_PER_YEAR) * dt) {
      this.startBoom(pick(BOOMS));
    }
  }

  private startBoom(text: string) {
    const s = this.s;
    s.boomUntil = s.ageSeconds + this.boomDuration;
    s.boomText = text;
    s.boomTaps = 0;
    s.boomSouls = 0;
    s.pulpitEvent = null;
    this.boomBeatPb = false;
    this.boomPrevRecord = s.bestBoomTaps;
    this.wasBooming = true;
    this.boomActiveDuration = this.boomDuration;
    sound.boom(s.buildingTier);
    native.boom();
    this.post(text + ` Every preach counts ${BOOM_MULT}× for the next ${this.boomDuration} seconds.`, 'note', undefined, true, 'pulpit', true);
  }

  private tickLiveEvents() {
    const s = this.s;
    const st = this.stats;

    // Celebrate & submit to live Boom Clicks Leaderboard when a Soul Boom ends!
    if (this.wasBooming && !st.booming) {
      this.wasBooming = false;
      const dur = Math.max(1, Math.round(this.boomActiveDuration || this.boomDuration));
      if (s.boomTaps > 0 && this.boomBeatPb) {
        void submitBoomRecord({
          name: this.displayName,
          church: s.churchName,
          clicks: s.boomTaps,
          durationSecs: dur,
          soulsGained: s.boomSouls,
          blessed: cosmetics.s.supporter || cosmetics.has('halo-crown'),
        });
        this.post(
          `🏆 New Soul Boom Record! ${s.boomTaps} clicks (${(s.boomTaps / dur).toFixed(1)}/s) · +${Math.round(s.boomSouls).toLocaleString()} souls · posted to the ⚡ Boom Clicks Board!`,
          'note',
          undefined,
          true,
          'booms'
        );
      } else if (s.boomTaps >= 35) {
        void submitBoomRecord({
          name: this.displayName,
          church: s.churchName,
          clicks: s.boomTaps,
          durationSecs: dur,
          soulsGained: s.boomSouls,
          blessed: cosmetics.s.supporter || cosmetics.has('halo-crown'),
        });
      }
    }

    // Live Broadcast Cue: chime the exact instant the tally light turns green!
    if (s.pulpitEvent?.kind === 'onair' && !this.onAirCued && s.pulpitEvent.readyAt && s.ageSeconds >= s.pulpitEvent.readyAt) {
      this.onAirCued = true;
      sound.onAirCue(true);
    }

    // Pulpit Moments (5 varied events: Hot Mic, Silence, Standing Ovation, Mic Feedback, Live Broadcast Cue)
    if (s.pulpitEvent && s.ageSeconds >= s.pulpitEvent.until) {
      const ev = s.pulpitEvent;
      s.pulpitEvent = null;
      if (ev.kind === 'hotmic' && !ev.broken) {
        s.pulpitWins++;
        this.apply({ heat: -4, faith: 4 });
        sound.silenceReward();
        this.post('🎙️ Hot mic cut before anything aired. Clean composure! (−4 heat · +4 faith)');
      } else if (ev.kind === 'silence' && !ev.broken) {
        s.pulpitWins++;
        this.apply({ faith: 8, ledger: 5 });
        s.oratory = clamp(s.oratory + 1.1 * Math.max(0.2, 1 - s.oratory / 115), 0, 100);
        sound.silenceReward();
        this.post('🕊️ A rare quiet moment. The room felt it. (+8 faith · +Charisma)');
      } else if (ev.kind === 'ovation') {
        const hits = ev.hits ?? 0;
        if (hits >= 5) {
          s.pulpitWins++;
          s.oratory = clamp(s.oratory + 1.2 * Math.max(0.2, 1 - s.oratory / 115), 0, 100);
          sound.ovationCheer(s.buildingTier);
          this.post(`🔥 Electric standing ovation! ${hits} preaches rode the wave (+Charisma).`);
        }
      } else if (ev.kind === 'feedback' && !ev.broken) {
        this.apply({ faith: -4 });
        this.post('🎸 The feedback screeched until the tech killed the breaker. (−4 faith)');
      } else if (ev.kind === 'onair' && !ev.broken) {
        const hits = ev.hits ?? 0;
        if (hits >= 3) {
          s.pulpitWins++;
          const bonus = Math.max(st.gross * 40, 120);
          this.apply({ cash: bonus, faith: 7 });
          s.oratory = clamp(s.oratory + 1.4 * Math.max(0.2, 1 - s.oratory / 115), 0, 100);
          sound.blessing();
          native.success();
          this.post(`🟢 Nailed the live broadcast cue! +${Math.round(bonus).toLocaleString()} · +7 faith · +Charisma!`);
        }
      }
    } else if (ui.tab !== 'mail' && this.spotlightUnlocked && !s.pulpitEvent && !s.telethon && !st.booming && s.ageSeconds >= s.nextPulpitEventAt) {
      this.spawnPulpitEvent();
    }

    // Late-Game "📺 LIVE TELETHON!" Burst Event (keeps Years 12-50 electric!)
    if (s.telethon && s.ageSeconds >= s.telethon.until) {
      const tel = s.telethon;
      s.telethon = null;
      const pctDone = Math.round((tel.taps / Math.max(1, tel.goal)) * 100);
      if (tel.taps > 0) {
        const partial = Math.max(st.gross * 25 * (tel.taps / Math.max(1, tel.goal)), 200);
        this.apply({ cash: partial });
        this.post(`📺 Telethon wrapped at ${pctDone}% of goal (${tel.taps}/${tel.goal} pledges) · +$${Math.round(partial).toLocaleString()} collected.`);
      }
    } else if (
      this.chapter >= 5 &&
      s.buildingTier >= 2 &&
      !s.telethon &&
      !s.pulpitEvent &&
      !st.booming &&
      s.ageSeconds >= s.nextTelethonAt
    ) {
      this.spawnTelethon();
    }

    if (s.flyer && s.ageSeconds >= s.flyer.until) {
      s.flyer = null;
      s.plateUntil = 0;
    }

    // Scene passing events: Big Donor, Ambush Reporter, Visitor's Bait Envelope
    if (s.sceneEvent && s.ageSeconds >= s.sceneEvent.until) {
      const sev = s.sceneEvent;
      s.sceneEvent = null;
      if (sev.kind === 'reporter') {
        this.apply({ heat: 8, faith: -3 });
        sound.scandal();
        this.post('🔥 Ambush photo made the morning paper. (+8 heat · −3 faith)', 'news', 'the local paper');
      } else if (sev.kind === 'bait') {
        this.apply({ temptation: -3, ledger: 4 });
        sound.blessing();
        this.post('✨ You let the mysterious envelope drift past untouched.');
      }
    } else if (ui.tab !== 'mail' && this.spotlightUnlocked && !s.sceneEvent && st.plateLeft <= 0 && s.ageSeconds >= s.nextSceneEventAt) {
      this.spawnSceneEvent();
    }
  }

  private spawnPulpitEvent(forcedTrap = false) {
    const s = this.s;
    const kind: PulpitEvent['kind'] = forcedTrap
      ? (Math.random() < 0.55 ? 'hotmic' : 'silence')
      : pick(['hotmic', 'silence', 'ovation', 'feedback', 'onair']);
    const spd = this.speed;
    if (kind === 'hotmic') {
      const duration = 4.6;
      s.pulpitEvent = { kind, until: s.ageSeconds + duration * spd, duration, text: pick(HOT_MICS), broken: false };
    } else if (kind === 'silence') {
      const duration = 4.8;
      s.pulpitEvent = { kind, until: s.ageSeconds + duration * spd, duration, text: pick(SILENCES), broken: false };
    } else if (kind === 'ovation') {
      const duration = 5.5;
      s.pulpitEvent = { kind, until: s.ageSeconds + duration * spd, duration, text: pick(OVATIONS), broken: false, hits: 0 };
      if (!s.modal) ui.jumpTo('pulpit');
      sound.ovationCheer(s.buildingTier);
    } else if (kind === 'feedback') {
      const duration = 5.0;
      s.pulpitEvent = { kind, until: s.ageSeconds + duration * spd, duration, text: pick(FEEDBACKS), broken: false };
      sound.micFeedbackStart();
      if (!s.modal) ui.jumpTo('pulpit');
    } else {
      // Live Broadcast Cue: 2.2s red wait, then 3.5s green ON AIR smash window!
      const waitSec = 2.2;
      const liveSec = 3.5;
      const duration = waitSec + liveSec;
      s.pulpitEvent = {
        kind: 'onair',
        readyAt: s.ageSeconds + waitSec * spd,
        until: s.ageSeconds + duration * spd,
        duration,
        text: pick(ONAIRS),
        broken: false,
        hits: 0,
      };
      this.onAirCued = false;
      sound.onAirCue(false);
      if (!s.modal) ui.jumpTo('pulpit');
    }
    // Wide, truly unpredictable spacing (145 to 310 game-seconds) so moments stay surprising without feeling noisy.
    s.nextPulpitEventAt = s.ageSeconds + 145 + Math.random() * 165;
  }

  private spawnTelethon() {
    const s = this.s;
    const duration = 15;
    const goal = Math.min(70, Math.max(36, 38 + s.buildingTier * 7));
    s.telethon = {
      until: s.ageSeconds + duration * this.speed,
      duration,
      goal,
      taps: 0,
    };
    s.nextTelethonAt = s.ageSeconds + 300 + Math.random() * 180;
    sound.onAirCue(true);
    native.boom();
    this.post(
      `📺 LIVE TELETHON ON AIR! Smash Preach ${goal} times in ${duration}s to hit the Pledge Match (+Huge Cash · −18 Heat · 12s Boom)!`,
      'note',
      undefined,
      true,
      'pulpit',
      false
    );
  }

  private spawnSceneEvent() {
    const s = this.s;
    s.nextSceneEventAt = s.ageSeconds + 115 + Math.random() * 90;
    const pool: SceneEvent['kind'][] = [];
    if (s.congregation >= 18) pool.push('donor');
    if (s.heat >= 25) pool.push('reporter', 'reporter');
    if (s.temptation >= 15) pool.push('bait', 'bait');
    if (!pool.length) return;
    const kind = pick(pool);
    const duration = kind === 'reporter' ? 7 + Math.random() * 2.5 : kind === 'bait' ? 6.5 + Math.random() * 4.5 : 7.5 + Math.random() * 3;
    const reverse = Math.random() < 0.5;
    s.sceneEvent = { kind, until: s.ageSeconds + duration * this.speed, duration, reverse };
    if (kind === 'donor') this.post('🚘 A blacked-out luxury SUV just pulled up to the curb. Tap it in the scene!', 'note', undefined, true, 'stage', false);
    else if (kind === 'reporter') this.post('🔥 Ambush reporter on the steps! Tap them in the scene before they get the shot.', 'note', undefined, true, 'stage', false);
  }

  private spawnInbox(silent = false): boolean {
    const s = this.s;
    s.nextInboxAt = s.ageSeconds + 150 + Math.random() * 100;
    // Keep at most 3 unanswered letters waiting at once so the inbox feels readable and uncluttered.
    if (this.inboxPending >= 3) return false;
    const eligible = INBOX_TEMPLATES.filter((t) => {
      if (s.recentInbox.includes(t.id)) return false;
      if (s.inbox.some((m) => m.id === t.id && !m.resolved)) return false;
      const r = t.requires;
      if (!r) return true;
      if (r.heatMin !== undefined && s.heat < r.heatMin) return false;
      if (r.congregationMin !== undefined && s.congregation < r.congregationMin) return false;
      if (r.owned && !(s.owned[r.owned] > 0)) return false;
      if (r.oratoryMax !== undefined && s.oratory > r.oratoryMax) return false;
      return true;
    });
    if (!eligible.length) {
      s.recentInbox = [];
      return false;
    }
    const tpl = pick(eligible);
    s.recentInbox.push(tpl.id);
    if (s.recentInbox.length > 8) s.recentInbox.shift();
    s.inbox.unshift({
      uid: s.inboxSeq++,
      id: tpl.id,
      t: s.ageSeconds,
      from: tpl.from,
      subject: tpl.subject,
      text: tpl.text,
    });
    if (s.inbox.length > 12) s.inbox.length = 12;
    if (!silent) sound.inbox();
    return true;
  }

  private eligibleSermon(sm: Sermon): boolean {
    const r = sm.requires;
    if (!r) return true;
    const s = this.s;
    if (r.owned && !(s.owned[r.owned] > 0)) return false;
    if (r.heatMin !== undefined && s.heat < r.heatMin) return false;
    if (r.faithMax !== undefined && s.faith > r.faithMax) return false;
    if (r.congregationMin !== undefined && s.congregation < r.congregationMin) return false;
    if (r.temptationMin !== undefined && s.temptation < r.temptationMin) return false;
    return true;
  }

  private pickOccasion(): SundayOccasion | undefined {
    if (Math.random() > 0.45) return undefined;
    const s = this.s;
    const pool = SUNDAY_OCCASIONS.filter((o) => {
      if (s.recentOccasions.includes(o.id)) return false;
      const r = o.requires;
      if (!r) return true;
      if (r.owned && !(s.owned[r.owned] > 0)) return false;
      if (r.heatMin !== undefined && s.heat < r.heatMin) return false;
      if (r.buzzMin !== undefined && s.buzz < r.buzzMin) return false;
      if (r.congregationMin !== undefined && s.congregation < r.congregationMin) return false;
      return true;
    });
    if (!pool.length) return undefined;
    const occ = pick(pool);
    s.recentOccasions.push(occ.id);
    if (s.recentOccasions.length > 4) s.recentOccasions.shift();
    return occ;
  }

  private openSermon() {
    const s = this.s;
    s.tapsSinceSermon = 0;
    s.lastSermonAt = s.ageSeconds;
    const eligible = SERMONS.filter((sm) => this.eligibleSermon(sm));
    // Prefer sermons not seen recently, and surface situational sermons first when they fit.
    const freshPool = eligible.filter((sm) => !s.recentSermons.includes(sm.id));
    const ordered = [
      ...freshPool.filter((sm) => sm.id === 'tribute' || sm.id === 'patientzero').sort(() => Math.random() - 0.5),
      ...freshPool.filter((sm) => sm.requires && sm.id !== 'patientzero').sort(() => Math.random() - 0.5),
      ...freshPool.filter((sm) => !sm.requires).sort(() => Math.random() - 0.5),
      ...eligible.filter((sm) => s.recentSermons.includes(sm.id)).sort(() => Math.random() - 0.5),
    ];
    const picked: Sermon[] = [];
    for (const sm of ordered) {
      if (picked.length === 3) break;
      if (!picked.some((p) => p.tone === sm.tone)) picked.push(sm);
    }
    for (const sm of picked) s.recentSermons.push(sm.id);
    while (s.recentSermons.length > 18) s.recentSermons.shift();
    const occ = this.pickOccasion();
    // Rarely, a face-down card: speak off the cuff. Veterans swing at it; rookies shouldn't.
    const offcuff = Math.random() < (s.oratory >= 50 ? 0.35 : 0.22);
    const vibe = this.computeCrowdVibe();
    s.modal = { kind: 'sermon', ids: picked.map((x) => x.id), tell: this.tell(), offcuff, occasion: occ?.id, vibe };
  }

  /** The one soft read on the room, straight from the grapevine. Flavor, never a percent. */
  private tell(): string {
    const s = this.s;
    const lines: string[] = [];
    if (s.buzz >= 3) lines.push('The room is electric. People came in already smiling.', 'Strangers in the back row. Word has gotten around.');
    else if (s.buzz >= 1) lines.push('The room is warm. Mrs. Alvarez brought a friend.', 'People are leaning forward before you start.');
    else if (s.buzz <= -3) lines.push('A rough patch. Half the back row is on their phones already.', 'The room is thin and polite. Someone brought a crossword.');
    else if (s.buzz <= -1) lines.push('The room is cool. Arms are folded.', 'A few people checked the clock on the way in.');
    else lines.push('An ordinary Sunday. Coffee hour smells ready.', 'The usual faces, the usual seats.');
    if (s.heat >= 40) lines.push('There is a reporter in the fourth row, taking notes.');
    if (s.faith < 40) lines.push('People look like they need something today.');
    if (s.temptation >= 30) lines.push('Someone in a very good suit is standing at the back. He nods at you.');
    if (s.recentTones.length >= 2 && s.recentTones[0] === s.recentTones[1]) {
      lines.push(
        'Someone in the third row brought a bingo card for your usual catchphrases.',
        'People already think they know which sermon you are about to preach.'
      );
    }
    return pick(lines);
  }

  private computeCrowdVibe(): CrowdVibe {
    const s = this.s;
    if (s.heat >= 35) {
      return { icon: '😒', label: 'Skeptical', hint: 'Cameras in the room: sincerity or fire lands better than flash.', favors: ['sincere', 'fear'] };
    }
    if (s.faith < 48) {
      return { icon: '💛', label: 'Seeking Comfort', hint: 'People had a rough week; heartfelt or urgent words hit home.', favors: ['sincere', 'fear'] };
    }
    if (s.temptation >= 28) {
      return { icon: '💸', label: 'Hungry for Spectacle', hint: 'The room is buzzing for big asks and bigger promises.', favors: ['grift', 'show'] };
    }
    if (s.buzz >= 2) {
      return { icon: '🔥', label: 'Fired Up', hint: 'Energy is sky-high: showmanship and bold wildcards shine.', favors: ['show', 'wild'] };
    }
    if (s.wallet >= 0.95 && s.faith >= 65) {
      return { icon: '✨', label: 'Open-Handed', hint: 'Spirits and wallets are warm, so almost any bold pitch lands well.', favors: ['show', 'grift', 'sincere'] };
    }
    return { icon: '⚡', label: 'Restless', hint: 'Keep it fresh: a wildcard or heartfelt curveball wakes the back row.', favors: ['wild', 'sincere'] };
  }

  /** How the room's appetite meets the tone. Small nudges; the player feels them before they can name them. */
  private moodBonus(tone: Sermon['tone']): number {
    const s = this.s;
    switch (tone) {
      case 'fear': return s.faith < 50 ? 0.12 : s.faith > 80 ? -0.1 : -0.02;
      case 'sincere': return s.faith < 50 ? 0.1 : 0.03;
      case 'show': return s.heat > 35 ? -0.16 : s.heat > 15 ? -0.06 : 0.06;
      case 'grift': return s.temptation > 25 ? 0.12 : s.wallet < 0.65 ? -0.12 : -0.04;
      default: return 0;
    }
  }

  chooseOffCuff() {
    const eligible = SERMONS.filter((sm) => this.eligibleSermon(sm));
    const sermon = pick(eligible.length ? eligible : SERMONS);
    const s = this.s;
    // High variance; skill decides whether that's a gift or a dare.
    this.chooseSermon(sermon, 0.85, s.oratory >= 60 ? 0.1 : -0.08);
  }

  // ---------- actions ----------

  preach(): { souls: number; cash: number; penalty?: string } | undefined {
    const s = this.s;
    if (s.ended || s.modal || ui.devilActive) return;
    if (ui.paused) ui.paused = false;
    const now = performance.now();
    this.recentTapTimes.push(now);
    while (this.recentTapTimes.length && now - this.recentTapTimes[0] > 1000) this.recentTapTimes.shift();
    if (this.recentTapTimes.length > s.bestCps) s.bestCps = this.recentTapTimes.length;

    this.lastTapPerf = now;
    // Only flag truly robotic autoclickers (>= 28 taps/s sustained for 3s), never 4-finger human strumming!
    if (this.recentTapTimes.length >= 28) {
      this.botStreakSecs += 0.05;
      if (this.spotlightUnlocked && this.botStreakSecs >= 3 && !this.stats.booming && !s.pulpitEvent) {
        this.botStreakSecs = 0;
        this.spawnPulpitEvent(true);
      }
    } else {
      this.botStreakSecs = Math.max(0, this.botStreakSecs - 0.02);
    }

    let eventBonusMult = 1;
    if (s.pulpitEvent && s.ageSeconds < s.pulpitEvent.until) {
      const ev = s.pulpitEvent;
      if (ev.kind === 'hotmic') {
        ev.broken = true;
        sound.hotmic();
        native.warning();
        this.apply({ heat: 4, faith: -2, ledger: -3 });
        return { souls: 0, cash: 0, penalty: pick(['that aired!', 'camera 2 heard that', 'mute it!', '+4 heat!']) };
      } else if (ev.kind === 'silence') {
        s.pulpitEvent = null;
        this.apply({ faith: -5, ledger: -4 });
        sound.silenceBroken();
        native.warning();
        this.post('You talked right over the moment of silence. (−5 faith)');
        return { souls: 0, cash: 0, penalty: 'shhh! −5 faith' };
      } else if (ev.kind === 'feedback') {
        s.pulpitEvent = null;
        s.pulpitWins++;
        const tip = Math.max(this.stats.gross * 22, 60);
        this.apply({ faith: 8, cash: tip });
        s.oratory = clamp(s.oratory + 1.4 * Math.max(0.2, 1 - s.oratory / 115), 0, 100);
        sound.micSmack();
        native.success();
        this.post(`🎸 Smooth recovery! The room laughed and cheered (+8 faith · +${Math.round(tip).toLocaleString()}).`);
        return { souls: this.stats.soulsPerTap * 12, cash: tip };
      } else if (ev.kind === 'onair') {
        if (ev.readyAt && s.ageSeconds < ev.readyAt) {
          ev.broken = true;
          s.pulpitEvent = null;
          sound.hotmic();
          native.warning();
          this.apply({ heat: 3, faith: -3 });
          this.post('🔴 Jumped the gun before the green tally light! (−3 faith · +3 heat)');
          return { souls: 0, cash: 0, penalty: 'too early!' };
        }
        ev.hits = (ev.hits ?? 0) + 1;
        eventBonusMult = 4;
      } else if (ev.kind === 'ovation') {
        ev.hits = (ev.hits ?? 0) + 1;
        eventBonusMult = 3;
      }
    }

    const prevHypeMult = this.hypeMult;
    this.hype = clamp(this.hype + 3.8, 0, 100);

    // Live Telethon Pledge Thermometer progress!
    if (s.telethon && s.ageSeconds < s.telethon.until) {
      s.telethon.taps++;
      eventBonusMult = Math.max(eventBonusMult, 2.5);
      if (s.telethon.taps >= s.telethon.goal) {
        const goalHit = s.telethon.goal;
        s.telethon = null;
        s.pulpitWins++;
        const payout = Math.max(this.stats.gross * 95, 3500);
        this.apply({ cash: payout, heat: -18, faith: 10 });
        s.oratory = clamp(s.oratory + 2 * Math.max(0.2, 1 - s.oratory / 115), 0, 100);
        this.triggerMiniBoom(12);
        s.boomText = `📺 TELETHON MATCH SMASHED (${goalHit} pledges)! 12s Revival Boom!`;
        sound.miracle(s.buildingTier);
        native.boom();
        this.post(
          `📺 TELETHON GOAL SMASHED! ${goalHit}/${goalHit} pledges matched! +$${Math.round(payout).toLocaleString()} · −18 Heat · +10 Faith · 12s Soul Boom!`
        );
      }
    }
    if (this.hypeMult > prevHypeMult) sound.fervorUp(this.hypeMult);
    if (prevHypeMult < 3 && this.hypeMult >= 3) s.hype3Hits = (s.hype3Hits ?? 0) + 1;
    if (prevHypeMult < 4 && this.hypeMult >= 4) s.hype4Hits = (s.hype4Hits ?? 0) + 1;
    if (prevHypeMult < 5 && this.hypeMult >= 5) s.hype5Hits = (s.hype5Hits ?? 0) + 1;
    if (this.hypeMult > s.peakHypeMult) s.peakHypeMult = this.hypeMult;

    s.taps++;
    if (this.sermonsUnlocked) s.tapsSinceSermon++;
    const r = this.tapEffect(true, this.hypeMult * eventBonusMult);
    sound.tap(this.stats.booming);
    native.tap();
    if (this.stats.booming) {
      s.boomTaps++;
      s.boomSouls += r.souls;
      if (s.boomTaps > s.bestBoomTaps) {
        const firstBeat = !this.boomBeatPb && s.bestBoomTaps > 0;
        s.bestBoomTaps = s.boomTaps;
        this.boomBeatPb = true;
        if (firstBeat) { sound.newPb(); native.boom(); }
      }
      if (s.boomSouls > s.bestBoomSouls) s.bestBoomSouls = s.boomSouls;
    }
    if (this.sermonReady && !this.sermonNotified) {
      this.sermonNotified = true;
      sound.inbox();
    }
    return r;
  }

  /** One preach. Passive church upgrades carry the main cash economy; preaching boosts Faith, Charisma, Souls, and Sermon charge. */
  private tapEffect(manual: boolean, extraMult = 1) {
    const s = this.s;
    const st = this.stats;
    let k = manual ? (has(s, 'tongue') ? 2 : 1) * extraMult : 0.35;
    if (st.booming) k *= manual ? BOOM_MULT : 2;
    const souls = st.soulsPerTap * (1 + Math.sqrt(s.congregation) * 0.25) * k * (manual ? 1 : 0.45);
    s.souls += souls;
    // Rebalanced so passive Church/Outreach/Staff upgrades drive ~80% of real cash flow while clicking stays a crisp boost.
    const cashMult = manual
      ? (has(s, 'tongue') ? 1.45 : 1) * Math.sqrt(extraMult) * (st.booming ? 1.75 : 1)
      : 0.35 * (st.booming ? 1.5 : 1);
    const cash = (st.gross * (manual ? 0.045 : 0.06) + 0.35) * cashMult;
    s.cash += cash;
    s.lifetimeCash += cash;
    s.faith = clamp(s.faith + (manual ? 1.5 : 0.08), 0, 100);
    const graceCharisma = Math.min(2.5, 1 + (st.graceMult - 1) * 0.5);
    if (manual) s.oratory = clamp(s.oratory + 0.008 * graceCharisma * (cosmetics.has('theme-stained') ? 1.15 : 1) * Math.max(0.12, Math.pow(1 - s.oratory / 105, 1.4)), 0, 100);
    return { souls, cash };
  }

  canBuy(item: Item): boolean {
    if (this.s.challenge === 'poverty' && item.category === 'pastoral') return false;
    const n = this.s.owned[item.id] ?? 0;
    if (item.max && n >= item.max) return false;
    if (!this.isUnlocked(item)) return false;
    return this.s.cash >= itemCost(item, n);
  }

  buy(item: Item) {
    if (this.s.ended || !this.canBuy(item)) return;
    const n = this.s.owned[item.id] ?? 0;
    this.s.cash -= itemCost(item, n);
    this.s.owned[item.id] = n + 1;
    if (item.category === 'pastoral' && !this.s.deeds.toys.includes(item.id)) this.s.deeds.toys.push(item.id);
    if (item.category === 'ministry' && !this.s.deeds.community.includes(item.id)) this.s.deeds.community.push(item.id);
    sound.buy();
    native.strike();
    const heatMult = item.category === 'pastoral' && has(this.s, 'lowplaces') ? 0.5 : 1;
    if (item.onBuy) this.apply({ heat: (item.onBuy.heat ?? 0) * heatMult, ledger: item.onBuy.ledger });
    this.checkChapter();
  }

  chooseSermon(sermon: Sermon, variance?: number, bonus = 0) {
    const s = this.s;
    const st = this.stats;
    const occ = s.modal?.kind === 'sermon' && s.modal.occasion ? occasionById(s.modal.occasion) : undefined;
    const vibe = s.modal?.kind === 'sermon' ? s.modal.vibe : undefined;
    const occBonus =
      (occ ? (occ.favors?.includes(sermon.tone) ? 0.1 : 0) + (occ.punishes?.includes(sermon.tone) ? -0.12 : 0) : 0) +
      (vibe ? (vibe.favors.includes(sermon.tone) ? 0.14 : -0.05) : 0);
    // Preaching the exact same tone three Sundays in a row dulls the room.
    const fatigued = s.recentTones.length >= 2 && s.recentTones.every((t) => t === sermon.tone);
    const effVariance = variance ?? occ?.variance ?? 0.6;
    // How it lands: skill, momentum, the room's appetite, occasion, freshness, and nerves.
    const base = 0.24 + (s.oratory / 100) * 0.5;
    const roll = base + s.buzz * 0.045 + this.moodBonus(sermon.tone) + occBonus + (fatigued ? -0.1 : 0) + bonus + (Math.random() - 0.5) * effVariance;
    const miracle = roll > 0.94;
    const quality: Quality = roll < 0.25 ? 'flop' : roll > 0.74 ? 'hit' : 'fine';
    const scale = quality === 'flop' ? 0.5 : miracle ? 2.1 : quality === 'hit' ? 1.5 : 1;

    // Same sermon, different Sunday: outcomes wobble ±35%, then scale with delivery and occasion.
    // Costs (negative cash, harm) don't shrink on a flop; only the upside does.
    const d: Delta = {};
    for (const [k, v] of Object.entries(sermon.delta)) {
      if (typeof v !== 'number') continue;
      const j = jitter(v);
      const isCost = (k === 'cashSeconds' && v < 0) || k === 'harmed' || k === 'harmedPct' || (k === 'heat' && v > 0);
      let val = isCost ? j : j * scale;
      if (occ) {
        if ((k === 'cash' || k === 'cashSeconds') && occ.cashMult) val *= occ.cashMult;
        if (k === 'souls' && occ.soulsMult) val *= occ.soulsMult;
        if ((k === 'congregation' || k === 'congregationPct') && occ.congMult) val *= occ.congMult;
        if (k === 'heat' && occ.heatMult) val *= occ.heatMult;
        if (k === 'ledger' && occ.ledgerMult) val *= occ.ledgerMult;
      }
      (d as any)[k] = val;
    }
    const congMult = occ?.congMult ?? 1;
    const soulsMult = occ?.soulsMult ?? 1;
    if (quality === 'flop') {
      d.congregation = (d.congregation ?? 0) - Math.max(1, Math.round(s.congregation * 0.02 * congMult));
      d.faith = (d.faith ?? 0) - 4;
    } else if (quality === 'hit') {
      s.sermonHits++;
      d.congregation = (d.congregation ?? 0) + Math.max(2, Math.round(s.congregation * (miracle ? 0.05 : 0.03) * congMult));
      d.souls = (d.souls ?? 0) + st.soulsPerTap * (1 + Math.sqrt(s.congregation) * 0.25) * (miracle ? 24 : 14) * soulsMult;
    }

    // Track net positive sermon haul so "Press Your Luck: Encore!" can double it or risk it on a Whammy!
    const beforeCash = s.cash;
    const beforeSouls = s.souls;
    const beforeCong = s.congregation;
    const summary = this.apply(d, true);
    const bankedCash = Math.max(0, s.cash - beforeCash);
    const bankedSouls = Math.max(0, s.souls - beforeSouls);
    const bankedMembers = Math.max(0, s.congregation - beforeCong);

    s.recentTones.push(sermon.tone);
    while (s.recentTones.length > 2) s.recentTones.shift();

    // The Adversary's whammy: at high Temptation he can take a cut of a hit. You still got the room. He got a tithe.
    let stolen = false;
    if (quality === 'hit' && !miracle && s.temptation >= 30 && Math.random() < s.temptation / 250) {
      stolen = true;
      this.apply({ soulsPct: -0.03, temptation: 4 });
    }

    // Defer Miracle Lost-Soul Redemption until the 1.1s spin lands so the Header drop matches the banner 1-for-1!
    const pendingReclaim =
      miracle && s.soulsLost >= 1
        ? { pct: 0.15, minRescue: 25, label: 'Miracle Redemption' }
        : undefined;

    // Easter Egg special payoffs!
    const easterEgg: 'tribute' | 'patientzero' | undefined =
      sermon.id === 'tribute' ? 'tribute' : sermon.id === 'patientzero' ? 'patientzero' : undefined;
    if (easterEgg === 'tribute' && quality === 'hit') {
      s.tributeHits = (s.tributeHits ?? 0) + 1;
      const boomTag = 'preached a tribute to the greatest sermon in the world';
      if (!s.deeds.choices.includes(boomTag)) s.deeds.choices.push(boomTag);
      this.post('🤘 "This is just a tribute!" The shiny stranger nodded from the back row and vanished in a puff of smoke.', 'gossip', 'the sound booth');
      this.triggerMiniBoom(10);
    } else if (easterEgg === 'patientzero' && quality !== 'flop') {
      const pzTag = 'became Patient Zero with a devil on your shoulder right under your halo';
      if (!s.deeds.choices.includes(pzTag)) s.deeds.choices.push(pzTag);
      this.post('😈 Four rival pastors across town copied your exact pitch word-for-word by Tuesday. Congrats, you\'re Patient Zero.', 'gossip', 'the grapevine');
    }

    // Sundays are practice. Flops teach the most, if you survive them.
    const headRoom = Math.max(0.12, Math.pow(1 - s.oratory / 105, 1.4));
    const graceCharisma = Math.min(2.5, 1 + (st.graceMult - 1) * 0.5);
    s.oratory = clamp(s.oratory + (quality === 'flop' ? 1.2 : quality === 'hit' ? 0.5 : 0.9) * graceCharisma * (cosmetics.has('theme-stained') ? 1.15 : 1) * headRoom, 0, 100);
    s.lastQuality = quality;
    s.lastSundayAt = s.ageSeconds;
    s.buzz = clamp(quality === 'hit' ? s.buzz + 1 : quality === 'flop' ? s.buzz - 1 : s.buzz * 0.5, -3, 3);

    const reaction = miracle
      ? 'Absolute lightning in a bottle! The room is on its feet!'
      : quality === 'flop'
        ? pick(FLOPS)
        : pick(REACTIONS[sermon.tone]);
    const pool = GOSSIP.filter((g) => g.quality === quality && (!g.tone || g.tone === sermon.tone));
    const toned = pool.filter((g) => g.tone === sermon.tone);
    const g = pick(toned.length && Math.random() < 0.6 ? toned : pool);
    this.post(g.text, 'gossip', g.from);
    if (stolen) this.post('A man in a very good suit left before the benediction. The back row went with him.', 'gossip', 'the ushers');

    // 5-tile "No Whammies!" Press Your Luck board layout
    const slots: BoardSlotKind[] = ['flop', 'fine', 'hit', 'whammy', 'miracle'];
    const landedIdx = stolen ? 3 : miracle ? 4 : quality === 'hit' ? 2 : quality === 'fine' ? 1 : 0;
    const sting = stolen ? ' Someone at the back smiled and left early. The back row followed.' : '';

    s.modal = {
      kind: 'reveal',
      sermonId: sermon.id,
      tone: sermon.tone,
      title: sermon.title,
      text: sermon.line,
      sub: `${reaction} ${summary}${sting}`.trim(),
      quality,
      miracle,
      stolen,
      slots,
      landedIdx,
      spinSeq: 1,
      encoreCount: 0,
      maxEncores: 3,
      encoreMult: 1,
      whammyBusted: false,
      bankedCash,
      bankedSouls,
      bankedMembers,
      reclaimedSouls: 0,
      pendingReclaim,
      miracleBonusPhase: 'none',
      easterEgg,
    };
  }

  /** Called by Modal.svelte the exact instant the 1.1s board lands on its tile! */
  commitRevealSound() {
    const m = this.s.modal;
    if (!m || m.kind !== 'reveal') return;
    const s = this.s;

    // 1) Risk-free Miracle Bonus Wheel just landed! Award the bonus prize (no Whammies possible!).
    if (m.miracleBonusPhase === 'spinning') {
      const slots = m.bonusSlots ?? MIRACLE_BONUS_SLOTS;
      const prize = slots[m.bonusLandedIdx ?? 0] ?? 'double_pot';
      let bonusText = '';
      let nextCash = m.bankedCash;
      let nextSouls = m.bankedSouls;
      let nextMembers = m.bankedMembers;
      let nextReclaimed = m.reclaimedSouls ?? 0;
      let nextLostBefore = m.lostBefore;
      let nextLostAfter = m.lostAfter;

      if (prize === 'double_pot') {
        const addCash = Math.max(m.bankedCash, this.stats.gross * 25, 400);
        const addSouls = Math.max(m.bankedSouls, this.stats.soulsPerTap * (1 + Math.sqrt(s.congregation) * 0.25) * 18);
        s.cash += addCash;
        s.lifetimeCash += addCash;
        s.souls += addSouls;
        nextCash += addCash;
        nextSouls += addSouls;
        bonusText = `💰 2× MIRACLE POT! +$${Math.round(addCash).toLocaleString()} · +${Math.round(addSouls).toLocaleString()} souls!`;
      } else if (prize === 'mega_boom') {
        this.triggerMiniBoom(16);
        s.boomText = '🌟 MIRACLE BONUS! 16s Revival Soul Boom!';
        bonusText = '⚡ 16s MEGA REVIVAL BOOM! Every preach hits 5× Souls when you return to the pulpit!';
      } else if (prize === 'charisma_boost') {
        s.oratory = clamp(s.oratory + 3, 0, 100);
        this.apply({ faith: 10 });
        bonusText = '👑 ANOINTED PRESENCE! +3% permanent Charisma & +10 Faith!';
      } else if (prize === 'redeem_wave') {
        if (s.soulsLost >= 1) {
          const before = Math.round(s.soulsLost);
          const rescued = this.reclaimLostSouls(0.35, 50);
          const after = Math.round(s.soulsLost);
          nextReclaimed += rescued;
          if (nextLostBefore === undefined) nextLostBefore = before;
          nextLostAfter = after;
          bonusText = `🕊️ REDEMPTION WAVE! Won back +${rescued.toLocaleString()} more Lost Souls (${before.toLocaleString()} → ${after.toLocaleString()})!`;
        } else {
          const extraSouls = Math.max(250, this.stats.soulsPerTap * (1 + Math.sqrt(s.congregation) * 0.25) * 24);
          s.souls += extraSouls;
          nextSouls += extraSouls;
          this.apply({ faith: 20, heat: -15 });
          bonusText = `🕊️ PURE REVIVAL! +${Math.round(extraSouls).toLocaleString()} souls · +20 Faith · −15 Heat!`;
        }
      } else {
        const roomLeft = Math.max(0, Math.floor(this.stats.capacity - s.congregation));
        const want = Math.max(15, Math.round(s.congregation * 0.08));
        const added = Math.min(roomLeft, want);
        if (added > 0) {
          s.congregation += added;
          s.peakCongregation = Math.max(s.peakCongregation, s.congregation);
          nextMembers += added;
        }
        this.apply({ heat: -10, faith: 8 });
        bonusText =
          added > 0
            ? `🏟️ PACKED HOUSE! +${added.toLocaleString()} new members · −10 Heat · +8 Faith!`
            : `🏟️ STANDING ROOM ONLY! −10 Heat · +8 Faith! (Upgrade Venue for even more seats!)`;
      }

      sound.newPb();
      native.boom();
      this.post(`🌟 Miracle Bonus Spin: ${bonusText}`, 'note', 'the pulpit', false);
      s.modal = {
        ...m,
        miracleBonusPhase: 'won',
        miracleBonusText: bonusText,
        bankedCash: nextCash,
        bankedSouls: nextSouls,
        bankedMembers: nextMembers,
        reclaimedSouls: nextReclaimed,
        lostBefore: nextLostBefore,
        lostAfter: nextLostAfter,
      };
      return;
    }

    // 2) Main Sunday / Encore spin just landed; apply any deferred Lost-Soul Redemption 1:1 with the UI!
    let updated = m;
    if (m.pendingReclaim && !m.whammyBusted) {
      const { pct, minRescue, label } = m.pendingReclaim;
      const before = Math.round(s.soulsLost);
      const rescued = this.reclaimLostSouls(pct, minRescue);
      const after = Math.round(s.soulsLost);
      updated = {
        ...updated,
        pendingReclaim: undefined,
        reclaimedSouls: rescued,
        lostBefore: before,
        lostAfter: after,
      };
      if (rescued > 0) {
        this.post(
          `🕊️ ${label}! Souls Lost: ${before.toLocaleString()} → ${after.toLocaleString()} (−${rescued.toLocaleString()} redeemed!)`
        );
      }
    }

    // Queue an automatic, risk-free Miracle Bonus Spin whenever a Miracle lands!
    if (updated.miracle && !updated.whammyBusted && (!updated.miracleBonusPhase || updated.miracleBonusPhase === 'none')) {
      updated = { ...updated, miracleBonusPhase: 'ready' };
    }
    if (updated !== m) s.modal = updated;

    const tier = s.buildingTier;
    if (updated.whammyBusted) {
      sound.whammy();
      native.warning();
    } else if (updated.easterEgg === 'tribute' && updated.quality === 'hit') {
      sound.tributeHit(tier);
      native.boom();
    } else if (updated.easterEgg === 'patientzero' && updated.quality !== 'flop') {
      sound.patientZeroStinger(tier);
      native.success();
    } else if (updated.miracle || updated.encoreCount >= 2) {
      sound.miracle(tier);
      native.boom();
    } else {
      sound.organ(tier, updated.quality, updated.tone, updated.stolen);
      if (updated.quality === 'hit' && !updated.stolen) native.success();
    }
  }

  /** Launches the risk-free, zero-Whammy Golden Miracle Bonus Wheel! */
  startMiracleBonusSpin() {
    const m = this.s.modal;
    if (!m || m.kind !== 'reveal' || m.miracleBonusPhase !== 'ready') return;
    const slots = [...MIRACLE_BONUS_SLOTS];
    // Slightly boost Redemption Wave odds when the player actually has Lost Souls to rescue.
    const pool = this.s.soulsLost >= 20 ? [0, 1, 2, 3, 3, 4] : [0, 1, 2, 3, 4];
    const bonusLandedIdx = pick(pool);
    this.s.modal = {
      ...m,
      miracleBonusPhase: 'spinning',
      bonusSlots: slots,
      bonusLandedIdx,
      spinSeq: m.spinSeq + 1,
    };
  }

  /** Press Your Luck: Go for an Encore! Double-or-nothing spin with rising Whammy tiles (up to 3×). */
  pressYourLuckEncore() {
    const s = this.s;
    const m = s.modal;
    if (!m || m.kind !== 'reveal' || m.whammyBusted || m.quality === 'flop' || m.encoreCount >= m.maxEncores) return;

    const nextEncore = m.encoreCount + 1;
    const boardConfigs: { slots: BoardSlotKind[]; mult: number; whammyChance: number }[] = [
      { slots: ['fine', 'hit', 'whammy', 'hit', 'miracle'], mult: 2.0, whammyChance: 0.26 },
      { slots: ['whammy', 'hit', 'miracle', 'whammy', 'hit'], mult: 3.5, whammyChance: 0.42 },
      { slots: ['whammy', 'miracle', 'whammy', 'hit', 'whammy'], mult: 6.0, whammyChance: 0.58 },
    ];
    const cfg = boardConfigs[nextEncore - 1];
    const whammyRisk = clamp(cfg.whammyChance - (s.oratory / 100) * 0.08 + (s.temptation >= 60 ? 0.05 : 0), 0.16, 0.72);
    const busted = Math.random() < whammyRisk;

    if (busted) {
      const whammyIdxs = cfg.slots.map((k, i) => (k === 'whammy' ? i : -1)).filter((i) => i >= 0);
      const landedIdx = pick(whammyIdxs);
      const lostCash = Math.min(s.cash, m.bankedCash);
      const lostSouls = Math.min(s.souls, m.bankedSouls);
      s.cash = Math.max(0, s.cash - lostCash);
      s.souls = Math.max(0, s.souls - lostSouls);
      this.apply({ heat: 7, faith: -8, temptation: 4 });
      this.post(`🔱 WHAMMY on Encore #${nextEncore}! The Adversary vacuumed up the bonus plate (+7 heat · −8 faith).`, 'gossip', 'the ushers');
      s.modal = {
        ...m,
        slots: cfg.slots,
        landedIdx,
        spinSeq: m.spinSeq + 1,
        encoreCount: nextEncore,
        whammyBusted: true,
        stolen: true,
        miracle: false,
        bankedCash: 0,
        bankedSouls: 0,
        reclaimedSouls: 0,
        lostBefore: undefined,
        lostAfter: undefined,
        pendingReclaim: undefined,
        miracleBonusPhase: 'none',
        bonusSlots: undefined,
        bonusLandedIdx: undefined,
        miracleBonusText: undefined,
        sub: `WHAMMY! The man in the very good suit hijacked Encore #${nextEncore} with a gold-plated leaf blower. Sermon bonus lost · +7 heat · −8 faith.`,
      };
      return;
    }

    const winIdxs = cfg.slots.map((k, i) => (k !== 'whammy' ? i : -1)).filter((i) => i >= 0);
    const landedIdx = pick(winIdxs);
    const landedKind = cfg.slots[landedIdx];
    const isMiracle = landedKind === 'miracle' || nextEncore >= 3;
    const ratioGain = (cfg.mult - m.encoreMult) / Math.max(1, m.encoreMult);

    const addCash = Math.max(this.stats.gross * 16 * nextEncore, m.bankedCash * ratioGain);
    const addSouls = Math.max(this.stats.soulsPerTap * (1 + Math.sqrt(s.congregation) * 0.25) * 14 * nextEncore, m.bankedSouls * ratioGain);
    const addMembers = Math.max(nextEncore * 3, Math.round(m.bankedMembers * ratioGain));

    s.cash += addCash;
    s.lifetimeCash += addCash;
    s.souls += addSouls;
    s.congregation = clamp(s.congregation + addMembers, 0, this.stats.capacity);
    s.peakCongregation = Math.max(s.peakCongregation, s.congregation);
    s.faith = clamp(s.faith + 5, 0, 100);
    let pendingReclaim: { pct: number; minRescue: number; label: string } | undefined;
    if (isMiracle) {
      if (nextEncore >= 3) this.triggerMiniBoom(16);
      if (s.soulsLost >= 1) {
        const pct = nextEncore >= 3 ? (s.soulsLost <= 1000 ? 1.0 : 0.75) : nextEncore === 2 ? 0.45 : 0.25;
        pendingReclaim = {
          pct,
          minRescue: nextEncore >= 3 ? 100 : 40,
          label: nextEncore >= 3 ? 'TOTAL MIRACLE REDEMPTION' : `Encore #${nextEncore} Miracle Redemption`,
        };
      }
    }

    s.encoreWins = (s.encoreWins ?? 0) + 1;
    if (m.quality !== 'hit' || isMiracle) s.sermonHits++;
    const newCash = m.bankedCash + addCash;
    const newSouls = m.bankedSouls + addSouls;
    const newMembers = m.bankedMembers + addMembers;

    s.modal = {
      ...m,
      quality: 'hit',
      miracle: isMiracle,
      slots: cfg.slots,
      landedIdx,
      spinSeq: m.spinSeq + 1,
      encoreCount: nextEncore,
      encoreMult: cfg.mult,
      bankedCash: newCash,
      bankedSouls: newSouls,
      bankedMembers: newMembers,
      reclaimedSouls: 0,
      lostBefore: undefined,
      lostAfter: undefined,
      pendingReclaim,
      miracleBonusPhase: 'none',
      bonusSlots: undefined,
      bonusLandedIdx: undefined,
      miracleBonusText: undefined,
      sub: `NO WHAMMIES!! Encore #${nextEncore} (${cfg.mult}×) landed! +$${Math.round(addCash).toLocaleString()} · +${Math.round(addSouls).toLocaleString()} souls · +${addMembers} members${isMiracle ? ' · 🌟 MIRACLE BONUS WHEEL!' : ''}`,
    };
  }

  /** Reclaim a share of Souls Lost back into Souls Saved (triggered by Sunday Sermon Miracles!). */
  private reclaimLostSouls(pct: number, minRescue = 25): number {
    const s = this.s;
    if (s.soulsLost < 1) return 0;
    const rescue = Math.min(s.soulsLost, Math.max(minRescue, Math.round(s.soulsLost * pct)));
    if (rescue <= 0) return 0;
    s.soulsLost = Math.max(0, s.soulsLost - rescue);
    s.souls += rescue;
    return Math.round(rescue);
  }

  private triggerMiniBoom(secs: number) {
    const s = this.s;
    const dur = secs * this.speed;
    if (this.stats.booming) {
      // Already in a Soul Boom: gently extend remaining time (cap 22s) instead of restarting a back-to-back boom!
      const maxUntil = s.ageSeconds + 22 * this.speed;
      s.boomUntil = Math.min(maxUntil, Math.max(s.boomUntil + 4 * this.speed, s.ageSeconds + dur));
      return;
    }
    s.boomUntil = s.ageSeconds + dur;
    s.boomTaps = 0;
    s.boomSouls = 0;
    this.boomBeatPb = false;
    this.boomPrevRecord = s.bestBoomTaps;
    this.wasBooming = true;
    this.boomActiveDuration = secs;
  }

  setCut(cut: number) {
    if (this.s.challenge === 'poverty') {
      this.s.cut = 0;
      return;
    }
    this.s.cut = clamp(cut, 0, MAX_CUT);
    this.s.deeds.maxCut = Math.max(this.s.deeds.maxCut, Math.round(this.s.cut * 100));
  }

  get canRename(): boolean {
    return this.s.peakCongregation >= 100;
  }

  renameChurch(name: string) {
    const n = name.trim().slice(0, 40);
    if (!this.canRename || !n) return;
    this.post(`${this.s.churchName} is now ${n}. New sign. Same parking lot.`);
    this.s.churchName = n;
  }

  private openDilemma() {
    const s = this.s;
    const year = this.stats.year;

    // Check if any of the 3 recurring 3-part Story Arcs has an eligible next chapter!
    const arcIds: StoryArcId[] = ['reporter', 'rival', 'accountant'];
    const readyArcBeats: Dilemma[] = [];
    for (const arcId of arcIds) {
      const prog = s.storyArcs?.[arcId];
      const stage = prog?.stage ?? 0;
      if (stage >= 3) continue;
      const nextPart = (stage + 1) as 1 | 2 | 3;
      const beat = STORY_ARC_DILEMMAS.find((x) => x.arcId === arcId && x.arcPart === nextPart);
      if (!beat) continue;
      if (beat.minYear && year < beat.minYear) continue;
      if (stage > 0 && year - (prog?.lastYear ?? 0) < 6) continue;
      if (s.usedDilemmas.includes(beat.id)) continue;
      readyArcBeats.push(beat);
    }

    let d: Dilemma;
    if (readyArcBeats.length > 0 && (year >= 36 || Math.random() < 0.65)) {
      d = pick(readyArcBeats);
    } else {
      const eligible = DILEMMAS.filter((item) => !item.minYear || year >= item.minYear);
      let pool = eligible.filter((item) => !s.usedDilemmas.includes(item.id));
      if (!pool.length) {
        s.usedDilemmas = s.usedDilemmas.filter((id) => id.startsWith('arc_'));
        pool = eligible;
      }
      // Late-life dilemmas jump the queue the first time they become available.
      const fresh = pool.filter((item) => item.minYear && year >= item.minYear);
      d = pick(fresh.length ? fresh : pool);
    }

    s.usedDilemmas.push(d.id);
    const late = year >= 20;
    s.nextDilemmaAt = s.ageSeconds + (late ? 3.0 + Math.random() * 2.4 : 4.2 + Math.random() * 3.0) * SECONDS_PER_YEAR;
    s.modal = { kind: 'dilemma', id: d.id };
  }

  chooseDilemma(d: Dilemma, idx: number) {
    const opt = d.options[idx];
    const tag = `${d.title}: "${opt.label}"`;
    if (!this.s.deeds.choices.includes(tag)) {
      this.s.deeds.choices.push(tag);
      if (this.s.deeds.choices.length > 10) this.s.deeds.choices.shift();
    }
    if (d.arcId && d.arcPart) {
      if (!this.s.storyArcs) this.s.storyArcs = {};
      const prev = this.s.storyArcs[d.arcId];
      const nextPath = [...(prev?.path ?? [])];
      if (opt.storyTone) nextPath.push(opt.storyTone);
      this.s.storyArcs[d.arcId] = {
        stage: d.arcPart,
        lastYear: this.stats.year,
        path: nextPath,
        outcome: opt.arcOutcome ?? prev?.outcome,
      };
    }
    const note = this.apply(opt.delta, true);
    if ((opt.delta.cash ?? 0) < 0 || (opt.delta.cashSeconds ?? 0) < 0 || (opt.delta.cashPct ?? 0) < 0) sound.buy();
    let extraNote = note;
    if (opt.delta.miniBoomSecs) {
      this.triggerMiniBoom(opt.delta.miniBoomSecs);
      this.s.boomText = 'HIGHWAY 9 REVIVAL SHOWDOWN!';
      sound.boom(this.s.buildingTier);
      native.boom();
      extraNote = extraNote ? `${extraNote} · ${opt.delta.miniBoomSecs}s Soul Boom!` : `${opt.delta.miniBoomSecs}s Soul Boom!`;
    }
    const text = opt.result + (extraNote ? ` ${extraNote}` : '');
    const fromLabel = d.arcId ? `${STORY_ARCS[d.arcId].icon} ${STORY_ARCS[d.arcId].character}` : 'the office';
    this.post(`${d.title}: ${text}`, 'letter', fromLabel, false);
    this.s.modal = { kind: 'result', title: d.title, text: opt.result, sub: extraNote };
  }

  // ---------- random events ----------

  private eligible(e: RandomEvent): boolean {
    const s = this.s;
    const r = e.requires;
    if (s.recentEvents.includes(e.id)) return false;
    if (!r) return true;
    if (r.owned && !(s.owned[r.owned] > 0)) return false;
    if (r.notOwned && s.owned[r.notOwned] > 0) return false;
    if (r.heatMin !== undefined && s.heat < r.heatMin) return false;
    if (r.ledgerMin !== undefined && s.ledger < r.ledgerMin) return false;
    if (r.ledgerMax !== undefined && s.ledger > r.ledgerMax) return false;
    if (r.congregationMin !== undefined && s.congregation < r.congregationMin) return false;
    if (r.temptationMin !== undefined && s.temptation < r.temptationMin) return false;
    return true;
  }

  private fireEvent() {
    const s = this.s;
    const st = this.stats;
    const lateGame = this.stats.year >= 20;
    s.nextEventAt = s.ageSeconds + (lateGame ? 2.0 + Math.random() * 1.8 : 2.6 + Math.random() * 2.4) * SECONDS_PER_YEAR;

    // The Adversary moves first if He has a foothold. Otherwise scandal vs blessing:
    // base 30%, +heat, +pastoral toys, −ledger goodwill. Clamped so neither side is certain.
    let kind: RandomEvent['kind'];
    if (s.temptation >= 20 && Math.random() < s.temptation / 140) kind = 'exodus';
    else {
      const pScandal = clamp(0.3 + s.heat / 200 + st.pastoralCount * 0.05 - clamp(s.ledger, 0, 400) / 1600, 0.1, 0.85);
      kind = Math.random() < pScandal ? 'scandal' : 'blessing';
    }
    let pool = EVENTS.filter((e) => e.kind === kind && this.eligible(e));
    if (!pool.length) {
      kind = kind === 'blessing' ? 'scandal' : 'blessing';
      pool = EVENTS.filter((e) => e.kind === kind && this.eligible(e));
    }
    if (!pool.length) return;

    const total = pool.reduce((a, e) => a + (e.weight ?? 1), 0);
    let r = Math.random() * total;
    let ev = pool[0];
    for (const e of pool) {
      r -= e.weight ?? 1;
      if (r <= 0) {
        ev = e;
        break;
      }
    }

    const d: Delta = {};
    for (const [k, v] of Object.entries(ev.delta)) (d as any)[k] = typeof v === 'number' ? jitter(v) : v;
    // Thick Skin halves the sting of scandals.
    if (ev.kind === 'scandal' && has(s, 'thickskin')) {
      for (const [k, v] of Object.entries(d)) {
        if (typeof v !== 'number') continue;
        const hurts =
          (k === 'heat' && v > 0) ||
          (k === 'harmed' && v > 0) ||
          (k === 'temptation' && v > 0) ||
          ((k === 'cash' || k === 'cashSeconds' || k === 'cashPct' || k === 'faith' || k === 'congregation' || k === 'congregationPct' || k === 'souls' || k === 'soulsPct' || k === 'ledger') && v < 0);
        if (hurts) (d as any)[k] = v * 0.5;
      }
    }
    // The stronger the Adversary's grip, the more He takes.
    if (ev.kind === 'exodus' && d.soulsPct) d.soulsPct *= 0.6 + s.temptation / 100;
    const summary = this.apply(d, true);

    s.recentEvents.push(ev.id);
    if (s.recentEvents.length > 6) s.recentEvents.shift();
    const glyph = { scandal: '\u{1F525}', blessing: '\u{2728}', exodus: '\u{1F531}' }[ev.kind];
    this.post(`${glyph} ${ev.title}. ${summary}`, 'news', ev.kind === 'scandal' ? 'the local paper' : ev.kind === 'exodus' ? 'the grapevine' : 'word around town', false);
    if (ev.kind === 'blessing') sound.blessing();
    else sound.scandal();
    s.modal = { kind: 'news', id: ev.id, title: ev.title, text: ev.text, scandal: ev.kind !== 'blessing', summary };
  }

  /** Applies a delta. Returns a human-readable summary of what actually moved. */
  private apply(d: Delta, describe = false): string {
    const s = this.s;
    const st = this.stats;
    const out: string[] = [];

    let cash = (d.cash ?? 0) + (d.cashSeconds ?? 0) * Math.max(st.gross, 1) + (d.cashPct ?? 0) * s.cash;
    if (cash < 0) cash = -Math.min(-cash, s.cash);
    if (d.gamble !== undefined && cash < 0) {
      const staked = -cash;
      if (Math.random() < d.gamble) {
        const mult = d.gambleWin ?? 3;
        const profit = staked * (mult - 1);
        cash = profit;
        out.push(`It ${mult >= 3 ? 'tripled' : 'paid off'}. Dale is insufferable. +$${Math.round(profit).toLocaleString()}.`);
      } else {
        out.push(`It vanished. Dale is in Belize. −$${Math.round(staked).toLocaleString()}.`);
      }
    } else if (describe && Math.abs(cash) >= 1) {
      out.push(`${cash > 0 ? '+' : '−'}$${Math.round(Math.abs(cash)).toLocaleString()}`);
    }
    s.cash += cash;
    if (cash > 0) s.lifetimeCash += cash;

    if (d.faith) {
      s.faith = clamp(s.faith + d.faith, 0, 100);
      if (describe && Math.round(Math.abs(d.faith)) >= 1) out.push(`${d.faith > 0 ? '+' : '−'}${Math.round(Math.abs(d.faith))} faith`);
    }
    if (d.heat) {
      const heatDelta = s.challenge === 'highroller' && d.heat > 0 ? d.heat * 2 : d.heat;
      s.heat = clamp(s.heat + heatDelta, 0, 100);
      if (describe && Math.round(Math.abs(heatDelta)) >= 1) out.push(`${heatDelta > 0 ? '+' : '−'}${Math.round(Math.abs(heatDelta))} heat`);
    }
    if (d.ledger) {
      s.ledger += s.challenge === 'poverty' && d.ledger > 0 ? d.ledger * 1.5 : d.ledger;
    }
    if (d.wallet) s.wallet = clamp(s.wallet + d.wallet, 0.1, 1.5);

    const cong = (d.congregation ?? 0) + (d.congregationPct ?? 0) * s.congregation;
    if (cong) {
      s.congregation = Math.max(1, s.congregation + cong);
      if (describe && Math.round(Math.abs(cong)) >= 1) {
        const mc = Math.round(Math.abs(cong));
        out.push(`${cong > 0 ? '+' : '−'}${mc} ${mc === 1 ? 'member' : 'members'}`);
      }
    }

    const souls = (d.souls ?? 0) + (d.soulsPct ?? 0) * s.souls;
    if (souls) {
      s.souls = Math.max(0, s.souls + souls);
      if (souls < 0) s.soulsLost += -souls;
      if (describe && Math.round(Math.abs(souls)) >= 1) {
        const sc = Math.round(Math.abs(souls));
        out.push(`${souls > 0 ? '+' : '−'}${sc.toLocaleString()} ${sc === 1 ? 'soul' : 'souls'}`);
      }
    }
    if (d.loyaltyYears) s.loyaltyUntil = s.ageSeconds + d.loyaltyYears * SECONDS_PER_YEAR;
    if (d.temptation) s.temptation = clamp(s.temptation + d.temptation, 0, 100);
    if (d.lives) s.lives += d.lives;
    const harmed = (d.harmed ?? 0) + (d.harmedPct ?? 0) * s.congregation;
    if (harmed) s.harmed += harmed;
    return out.join(' · ');
  }

  closeModal() {
    if (this.s.modal?.kind === 'reveal') sound.stopStings();
    this.s.modal = null;
    this.quietUntil = this.s.ageSeconds + 30;
  }

  setName(title: string, name: string) {
    this.s.title = title;
    this.s.pastorName = name.trim() || 'Nobody';
    this.s.modal = null;
    this.post(`${this.s.churchName} opens its doors. Twelve folding chairs. One calling.`);
  }

  get displayName(): string {
    return `${this.s.title} ${this.s.pastorName}`.trim();
  }

  // ---------- prestige ----------

  get canRepent(): boolean {
    return !this.s.ended && this.s.peakCongregation >= 50;
  }

  graceOnRepent(): number {
    const target = Math.floor(
      Math.log2(Math.max(1, this.s.peakCongregation / 25)) * 1.4 + Math.log10(1 + this.s.souls) * 0.6
    );
    return Math.max(1, target - this.s.graceEarned);
  }

  requestForgiveness() {
    if (!this.canRepent) return;
    this.s.modal = { kind: 'forgive', forced: false };
  }

  askForgiveness() {
    const s = this.s;
    const forced = s.modal?.kind === 'forgive' && s.modal.forced;
    const grace = Math.max(1, this.graceOnRepent());
    if (forced) s.forcedCollapses++;
    s.deeds.apologies++;
    if (s.heat >= 60) {
      s.scandals++;
      s.oratory = Math.max(15, s.oratory - 8);
    }
    const oldName = s.churchName;
    const newName =
      pick(CHURCH_NAMES.filter((n) => n !== oldName && !s.pastNames.includes(n))) ?? pick(CHURCH_NAMES);
    s.pastNames.push(oldName);
    s.grace += grace;
    s.graceEarned += grace;
    s.cash = 0;
    s.owned = {};
    s.buildingTier = 0;
    s.heat = 0;
    s.faith = 50;
    s.wallet = 1;
    const totalGrace = Math.max(s.graceEarned, s.grace);
    s.congregation = BASE_CAPACITY + totalGrace * REMNANT_PER_GRACE * (has(s, 'remnant') ? 2 : 1);
    if (has(s, 'seedmoney')) s.cash = 500 * totalGrace;
    s.peakCongregation = s.congregation;
    s.tapsSinceSermon = 0;
    s.lastSermonAt = s.ageSeconds;
    s.loyaltyUntil = 0;
    s.boomUntil = 0;
    s.pulpitEvent = null;
    s.sceneEvent = null;
    s.flyer = null;
    s.plateUntil = 0;
    s.bankruptSecs = 0;
    s.takeoverSecs = 0;
    s.emptySecs = 0;
    this.resetRuntimeFlags();
    s.churchName = newName;
    this.post(`${oldName} closes. ${newName} opens two weeks later. Same parking lot.`, 'note', undefined, false);
    s.modal = { kind: 'apology', text: pick(APOLOGIES), grace, oldName, newName };
  }

  /** After the apology: how do you come back? */
  openComeback() {
    this.s.modal = { kind: 'comeback' };
  }

  chooseComeback(cb: Comeback) {
    const note = this.apply(cb.delta, true);
    this.post(`${cb.name}. ${cb.line}`, 'note', undefined, false);
    this.s.modal = { kind: 'result', title: cb.name, text: cb.line, sub: note };
  }

  // ---------- spiritual gifts ----------

  canBuyPerk(p: Perk): boolean {
    return !this.s.perks.includes(p.id) && this.s.grace >= p.cost;
  }

  buyPerk(p: Perk) {
    if (!this.canBuyPerk(p)) return;
    this.s.grace -= p.cost;
    this.s.perks.push(p.id);
    sound.buy();
    this.post(`Spiritual gift received: ${p.icon} ${p.name}. ${p.truth}`);
  }

  // ---------- scene interactions ----------

  /** Cooldowns keyed by hotspot, in game-seconds. */
  private cooldownOk(key: string, secs: number): boolean {
    const until = this.s.cooldowns[key] ?? 0;
    if (this.s.ageSeconds < until) return false;
    this.s.cooldowns[key] = this.s.ageSeconds + secs;
    return true;
  }

  cooldownLeft(key: string): number {
    return Math.max(0, (this.s.cooldowns[key] ?? 0) - this.s.ageSeconds);
  }

  /** Work the room. */
  greet(): string | null {
    if (this.s.ended || this.s.modal || !this.cooldownOk('greet', 12)) return null;
    this.apply({ faith: 3, congregation: 1 + Math.round(this.s.congregation * 0.002) });
    return pick(['+faith', 'a hug', 'a handshake', '"good sermon"', 'a casserole', '+faith']);
  }

  /** Tell the Adversary where to go. Costs a little faith; He doesn't leave quietly. */
  rebuke(): string | null {
    if (this.s.ended || this.s.modal || this.s.temptation < 1 || !this.cooldownOk('rebuke', cosmetics.has('fork-chrome') ? 22.5 : 30)) return null;
    this.apply({ temptation: -10, faith: -2, ledger: 2 });
    native.strike();
    return pick(['"Get thee behind me."', 'He smiles. He steps back.', '"Not today."', 'He tips his hat.']);
  }

  /** Talk to the reporter. Lowers heat; costs a chunk of the plate in "hospitality." */
  pressConference(): string | null {
    const s = this.s;
    if (s.ended || s.modal || s.heat < 10 || !this.cooldownOk('press', cosmetics.has('fork-chrome') ? 45 : 60)) return null;
    this.apply({ heat: -12, cashSeconds: -45 });
    native.success();
    sound.buy();
    return pick(['"No further questions."', 'You buy lunch. It helps.', '"Off the record..."', 'She writes something down.']);
  }

  /** The plate passes. Catch it or it leaves half-full. */
  private spawnPlate() {
    const s = this.s;
    const elite = Math.random() < 0.24;
    const pattern = rand(5);
    const leftStart = Math.random() < 0.5;

    let x0: number;
    let y0: number;
    let cx: number;
    let cy: number;
    let x1: number;
    let y1: number;
    let path: string;
    let dir: 1 | -1;

    if (pattern === 0) {
      // Wide side-to-side sweeping arc (high or low skimming)
      x0 = leftStart ? -28 : 388;
      x1 = leftStart ? 388 : -28;
      y0 = 16 + Math.random() * 125;
      y1 = 16 + Math.random() * 125;
      cx = 70 + Math.random() * 220;
      cy = 6 + Math.random() * 145;
      path = `M ${x0.toFixed(1)} ${y0.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
      dir = x1 >= x0 ? 1 : -1;
    } else if (pattern === 1) {
      // Steep top-edge dive-bomb swooping down across the sanctuary and out the side
      x0 = leftStart ? 20 + Math.random() * 130 : 210 + Math.random() * 130;
      y0 = -24;
      x1 = leftStart ? 388 : -28;
      y1 = 30 + Math.random() * 110;
      cx = leftStart ? 120 + Math.random() * 110 : 130 + Math.random() * 110;
      cy = 105 + Math.random() * 55;
      path = `M ${x0.toFixed(1)} ${y0.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
      dir = x1 >= x0 ? 1 : -1;
    } else if (pattern === 2) {
      // Rising diagonal launch from low side corner up out of the top sky
      x0 = leftStart ? -28 : 388;
      y0 = 115 + Math.random() * 48;
      x1 = leftStart ? 200 + Math.random() * 140 : 20 + Math.random() * 140;
      y1 = -24;
      cx = 100 + Math.random() * 160;
      cy = 25 + Math.random() * 85;
      path = `M ${x0.toFixed(1)} ${y0.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
      dir = x1 >= x0 ? 1 : -1;
    } else if (pattern === 3) {
      // Unpredictable cubic S-curve wave (dives then climbs, or climbs then dives)
      x0 = leftStart ? -28 : 388;
      x1 = leftStart ? 388 : -28;
      y0 = 30 + Math.random() * 90;
      y1 = 30 + Math.random() * 90;
      const flip = Math.random() < 0.5 ? 1 : -1;
      const cx1 = leftStart ? 105 : 255;
      const cy1 = clamp(75 + flip * (45 + Math.random() * 35), 10, 155);
      const cx2 = leftStart ? 255 : 105;
      const cy2 = clamp(75 - flip * (45 + Math.random() * 35), 10, 155);
      cx = 180;
      cy = (cy1 + cy2) / 2;
      path = `M ${x0.toFixed(1)} ${y0.toFixed(1)} C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`;
      dir = x1 >= x0 ? 1 : -1;
    } else {
      // Boomerang sweep: enters from one side, loops deep over the steeple, banks out the top
      x0 = leftStart ? -28 : 388;
      y0 = 40 + Math.random() * 85;
      x1 = leftStart ? 30 + Math.random() * 150 : 180 + Math.random() * 150;
      y1 = -24;
      const cx1 = leftStart ? 270 + Math.random() * 60 : 30 + Math.random() * 60;
      const cy1 = 20 + Math.random() * 115;
      const cx2 = leftStart ? 220 : 140;
      const cy2 = 15 + Math.random() * 55;
      cx = cx1;
      cy = cy1;
      path = `M ${x0.toFixed(1)} ${y0.toFixed(1)} C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`;
      dir = leftStart ? 1 : -1;
    }

    // Wide speed variance: lazy gliders up to blazing-fast sprinters, with dynamic mid-flight pacing.
    const speedRoll = Math.random();
    let duration: number;
    if (elite) {
      duration = speedRoll < 0.35 ? 1.4 + Math.random() * 0.45 : speedRoll < 0.75 ? 1.9 + Math.random() * 0.65 : 2.55 + Math.random() * 0.5;
    } else {
      duration = speedRoll < 0.25 ? 1.7 + Math.random() * 0.55 : speedRoll < 0.7 ? 2.4 + Math.random() * 1.1 : 3.6 + Math.random() * 1.25;
    }
    const easing = pick([
      'linear',
      'linear',
      'cubic-bezier(0.22, 0.75, 0.36, 1)', // fast entry, glides out
      'cubic-bezier(0.62, 0.05, 0.82, 0.65)', // slow entry, sprints away
      'cubic-bezier(0.45, 0.05, 0.55, 0.95)', // smooth surge through center
    ]);

    // Pick indoor swooper sprite (Indoor Release Dove, Overhead Spider-Cam, or Elite Golden Offering Drone)
    // and reward type (Cash, PR Heat-Drop + Cash when Heat >= 10, or Viral Souls Surge + Cash).
    const sprite: 'dove' | 'drone' | 'cam' = elite
      ? (Math.random() < 0.65 ? 'drone' : 'cam')
      : (Math.random() < 0.62 ? 'dove' : 'cam');
    const rRoll = Math.random();
    const reward: 'cash' | 'heat' | 'souls' =
      s.heat >= 10 && rRoll < 0.3
        ? 'heat'
        : rRoll < (s.heat >= 10 ? 0.58 : 0.32)
          ? 'souls'
          : 'cash';

    if (cosmetics.has('halo-neon')) duration *= 1.2;
    const until = s.ageSeconds + duration * this.speed;
    s.plateUntil = until;
    s.flyer = { id: s.flyerSeq++, elite, sprite, reward, x0, y0, cx, cy, x1, y1, path, easing, dir, duration, until };
    s.nextPlateAt = s.ageSeconds + (55 + Math.random() * 40) * (has(s, 'secondplate') ? 0.5 : 1);
    sound.swoop(elite);
  }

  collectPlate(): {
    cash: number;
    souls: number;
    heatDrop: number;
    elite: boolean;
    reward: 'cash' | 'heat' | 'souls';
    tier: 'small' | 'mid' | 'big' | 'huge' | 'jackpot';
  } | null {
    const s = this.s;
    if (s.ended || s.modal || !s.flyer || s.ageSeconds >= s.flyer.until) return null;
    const elite = s.flyer.elite;
    const reward = s.flyer.reward ?? 'cash';
    s.flyer = null;
    s.plateUntil = 0;

    // Weighted payout variance (Egg, Inc.-style: small drops up to rare huge jackpots).
    const r = Math.random();
    let mult: number;
    let tier: 'small' | 'mid' | 'big' | 'huge' | 'jackpot';
    if (elite) {
      if (r < 0.45) {
        mult = 1.8 + Math.random() * 0.9;
        tier = 'big';
      } else if (r < 0.8) {
        mult = 3.2 + Math.random() * 1.5;
        tier = 'huge';
      } else {
        mult = 5.5 + Math.random() * 2.5;
        tier = 'jackpot';
      }
    } else {
      if (r < 0.4) {
        mult = 0.25 + Math.random() * 0.2;
        tier = 'small';
      } else if (r < 0.75) {
        mult = 0.7 + Math.random() * 0.4;
        tier = 'mid';
      } else if (r < 0.93) {
        mult = 1.5 + Math.random() * 0.7;
        tier = 'big';
      } else {
        mult = 3.0 + Math.random() * 1.4;
        tier = 'huge';
      }
    }

    const cashBase = Math.max(this.stats.gross, 1) * 22 * mult * (cosmetics.has('theme-velvet') ? 1.15 : 1);
    const cash = reward === 'cash' ? cashBase : cashBase * 0.55;
    const baseSouls = this.stats.soulsPerTap * (1 + Math.sqrt(s.congregation) * 0.25);
    const souls =
      reward === 'souls'
        ? Math.max(12, baseSouls * (elite ? 34 : 18) * (0.85 + Math.min(mult, 3) * 0.35))
        : baseSouls * 6 * Math.min(mult, 3);
    const heatDrop =
      reward === 'heat' && s.heat > 0
        ? Math.min(s.heat, Math.round((elite ? 14 : 9) + Math.random() * (elite ? 7 : 6)))
        : 0;

    s.cash += cash;
    s.lifetimeCash += cash;
    s.souls += souls;
    if (heatDrop > 0) s.heat = clamp(s.heat - heatDrop, 0, 100);
    s.platesCaught++;
    sound.plate(reward === 'heat' || reward === 'souls' ? (elite ? 'huge' : 'big') : tier);
    native.boom();
    if (tier === 'jackpot' && reward === 'cash') {
      this.post(`🏆 Offering drone jackpot! Snagged $${Math.round(cash).toLocaleString()} out of the rafters.`, 'note', 'the sound booth', false);
    } else if (heatDrop >= 12) {
      this.post(`🧊 Viral PR moment caught on the auditorium cam! −${heatDrop} heat · +$${Math.round(cash).toLocaleString()}.`, 'note', 'the PR desk', false);
    }
    return { cash, souls, heatDrop, elite, reward, tier };
  }

  tapSceneEvent(): { text: string; gold: boolean } | null {
    const s = this.s;
    if (s.ended || s.modal || !s.sceneEvent || s.ageSeconds >= s.sceneEvent.until) return null;
    const kind = s.sceneEvent.kind;
    s.sceneEvent = null;
    if (kind === 'donor') {
      const roll = Math.random();
      const secs = roll < 0.4 ? 15 + Math.random() * 15 : roll < 0.82 ? 35 + Math.random() * 30 : 90 + Math.random() * 60;
      const whale = roll >= 0.82;
      const cash = Math.max(this.stats.gross, 1) * secs * (cosmetics.has('theme-velvet') ? 1.15 : 1);
      const added = 3 + Math.round(s.congregation * 0.01);
      this.apply({ cash, congregation: added, faith: 4 });
      if (whale) sound.newPb();
      else sound.vip();
      return { text: whale ? `🐋 WHALE! +$${Math.round(cash).toLocaleString()}` : `+$${Math.round(cash).toLocaleString()} · VIP!`, gold: true };
    }
    if (kind === 'reporter') {
      this.apply({ heat: -4 });
      sound.inbox();
      return { text: '"No comment." −4 heat', gold: true };
    }
    // Bait envelope: big quick cash, real spiritual cost.
    const baitSecs = Math.random() < 0.35 ? 160 + Math.random() * 160 : 60 + Math.random() * 45;
    const cash = Math.max(this.stats.gross, 1) * baitSecs;
    this.apply({ cash, temptation: 10, ledger: -18, soulsPct: -0.02 });
    sound.scandal();
    this.post('🔱 You took the smoky envelope. Heavy cash. Cold handshake.', 'gossip', 'the ushers');
    return { text: `+${Math.round(cash).toLocaleString()} · 🔱`, gold: false };
  }

  replyInbox(uid: number, optIdx: 0 | 1) {
    const s = this.s;
    const msg = s.inbox.find((m) => m.uid === uid && !m.resolved);
    if (!msg) return;
    const tpl = inboxTemplateById(msg.id);
    if (!tpl) return;
    const opt = tpl.options[optIdx];
    const summary = this.apply(opt.delta, true);
    if ((opt.delta.cash ?? 0) < 0 || (opt.delta.cashSeconds ?? 0) < 0 || (opt.delta.cashPct ?? 0) < 0) sound.buy();
    if (opt.oratory) {
      s.oratory = clamp(s.oratory + opt.oratory * Math.max(0.2, 1 - s.oratory / 115), 0, 100);
    }
    const extra = opt.oratory ? `+${opt.oratory.toFixed(1)} charisma` : '';
    const note = [summary, extra].filter(Boolean).join(' · ');
    msg.resolved = opt.result + (note ? ` (${note})` : '');
    s.inboxAnswered++;
    this.post(`${msg.from}: ${msg.resolved}`, 'letter', msg.from, false);
  }

  private goalSnapshot(): GoalSnapshot {
    const s = this.s;
    const staffIds = ['associate', 'youthpastor', 'rerun', 'guest', 'megacrew'];
    const staffCount = staffIds.reduce((a, id) => a + (s.owned[id] ?? 0), 0);
    const ministryCount = ITEMS.reduce((a, it) => a + (it.category === 'ministry' ? (s.owned[it.id] ?? 0) : 0), 0);
    return {
      taps: s.taps,
      platesCaught: s.platesCaught,
      hype3Hits: s.hype3Hits ?? 0,
      hype4Hits: s.hype4Hits ?? 0,
      hype5Hits: s.hype5Hits ?? 0,
      sermonHits: s.sermonHits,
      encoreWins: s.encoreWins ?? 0,
      pulpitWins: s.pulpitWins,
      inboxAnswered: s.inboxAnswered,
      lightsOwned: s.owned.lights ?? 0,
      soundOwned: s.owned.sound ?? 0,
      pyroOwned: s.owned.pyro ?? 0,
      hasBroadcast: (s.owned.podcast ?? 0) > 0 || (s.owned.tv ?? 0) > 0 || (s.owned.network ?? 0) > 0,
      staffCount,
      ministryCount,
      buildingTier: s.buildingTier,
      oratory: s.oratory,
      congregation: s.congregation,
      souls: s.souls,
      lives: s.lives,
      lifetimeCash: s.lifetimeCash,
    };
  }

  /** Activate a fresh goal on track `trackIdx`: snapshots baseline for delta goals, or fast-forwards past already-met milestones so goals NEVER stack! */
  private initGoalTrack(trackIdx: number) {
    const s = this.s;
    if (!Array.isArray(s.goalTracks) || s.goalTracks.length !== 3) s.goalTracks = [0, 0, 0];
    if (!Array.isArray(s.goalBaselines) || s.goalBaselines.length !== 3) s.goalBaselines = [null, null, null];
    const snap = this.goalSnapshot();
    let step = s.goalTracks[trackIdx] ?? 0;
    let goal = getTrackGoal(trackIdx, step);
    if (goal.mode === 'milestone') {
      let guard = 0;
      while (goal.metric(snap) >= goal.target && guard < 32) {
        step++;
        goal = getTrackGoal(trackIdx, step);
        guard++;
      }
      s.goalTracks[trackIdx] = step;
      s.goalBaselines[trackIdx] = 0;
    } else {
      s.goalBaselines[trackIdx] = goal.metric(snap);
    }
  }

  private ensureGoalBaselines() {
    const s = this.s;
    if (!Array.isArray(s.goalBaselines) || s.goalBaselines.length !== 3) s.goalBaselines = [null, null, null];
    for (let i = 0; i < 3; i++) {
      if (s.goalBaselines[i] === null || s.goalBaselines[i] === undefined) {
        this.initGoalTrack(i);
      }
    }
  }

  /** All 3 simultaneous Board Goal tracks (0 = Pulpit & Action, 1 = Empire & Venues, 2 = Wildcards & Ministry). */
  get activeGoals(): { trackIdx: number; goal: BoardGoal; current: number; pct: number; ready: boolean }[] {
    const snap = this.goalSnapshot();
    const tracks = this.s.goalTracks ?? [0, 0, 0];
    const baselines = this.s.goalBaselines ?? [null, null, null];
    return [0, 1, 2].map((trackIdx) => {
      const goal = getTrackGoal(trackIdx, tracks[trackIdx] ?? 0);
      const raw = goal.metric(snap);
      const current = goal.mode === 'delta' ? Math.max(0, raw - (baselines[trackIdx] ?? raw)) : raw;
      const pct = Math.max(0, Math.min(100, (current / Math.max(goal.target, 1)) * 100));
      return { trackIdx, goal, current, pct, ready: current >= goal.target };
    });
  }

  /** Featured goal for the compact 1-line strip: first Ready goal, else the track closest to completion. */
  get activeGoal(): { trackIdx: number; goal: BoardGoal; current: number; pct: number; ready: boolean } {
    const all = this.activeGoals;
    const ready = all.find((g) => g.ready);
    if (ready) return ready;
    return all.reduce((best, cur) => (cur.pct > best.pct ? cur : best), all[0]);
  }

  get goalsReadyCount(): number {
    return this.activeGoals.filter((g) => g.ready).length;
  }

  claimGoal(trackIdx?: number) {
    const all = this.activeGoals;
    const info = trackIdx !== undefined ? all[trackIdx] : all.find((g) => g.ready);
    if (!info || !info.ready || this.s.ended) return;
    const r = info.goal.reward;
    const s = this.s;
    const st = this.stats;
    const notes: string[] = [];
    if (r.cashSecs || r.minCash) {
      const cash = Math.max(r.minCash ?? 0, Math.max(st.gross, 1) * (r.cashSecs ?? 0));
      this.apply({ cash });
      notes.push(`+$${Math.round(cash).toLocaleString()}`);
    }
    if (r.members) {
      this.apply({ congregation: r.members });
      notes.push(`+${r.members} members`);
    }
    if (r.faith) {
      this.apply({ faith: r.faith });
      notes.push(`+${r.faith} faith`);
    }
    if (r.heat) {
      this.apply({ heat: r.heat });
      notes.push(`${r.heat} heat`);
    }
    if (r.charisma) {
      s.oratory = clamp(s.oratory + r.charisma, 0, 100);
      notes.push(`+${r.charisma}% Charisma`);
    }
    if (!Array.isArray(s.goalTracks) || s.goalTracks.length !== 3) s.goalTracks = [0, 0, 0];
    s.goalTracks[info.trackIdx] = (s.goalTracks[info.trackIdx] ?? 0) + 1;
    s.goalsClaimed = (s.goalsClaimed ?? 0) + 1;
    s.goalIdx = s.goalsClaimed;

    // Every 5 Goals Claimed triggers a huge celebratory Board Milestone Bonus!
    const milestone = s.goalsClaimed % 5 === 0;
    if (milestone) {
      const bonusCash = Math.max(2500, Math.max(st.gross, 1) * 65);
      this.apply({ cash: bonusCash, heat: -10, faith: 10 });
      s.oratory = clamp(s.oratory + 2, 0, 100);
      this.triggerMiniBoom(12);
      sound.miracle(s.buildingTier);
      native.boom();
      this.post(`👑 5-GOAL BOARD BONUS! (#${s.goalsClaimed} claimed) +$${Math.round(bonusCash).toLocaleString()} · −10 Heat · +2% Charisma · 12s Soul Boom!`, 'note', undefined, true, 'pulpit', true);
    } else {
      sound.buy();
      sound.blessing();
      native.success();
    }

    // Activate next goal on this track AFTER applying rewards so bonus cash/members/charisma never instantly pre-complete the next goal!
    this.initGoalTrack(info.trackIdx);

    if (r.miniBoomSecs) {
      this.triggerMiniBoom(r.miniBoomSecs);
      s.boomText = `BOARD GOAL REWARD! ${info.goal.title}`;
      if (!milestone) {
        sound.boom(s.buildingTier);
        native.boom();
      }
      notes.push(`${r.miniBoomSecs}s Mini Soul Boom!`);
      ui.jumpTo('pulpit');
    }
    this.post(`🏆 Goal claimed: ${info.goal.title} (${notes.join(' · ')})`);
    this.save();
  }

  /** Instant micro-reward granted when the player completes a Guided Tour step. */
  grantTourBonus(cash: number, faith: number, msg: string) {
    if (this.s.ended) return;
    if (cash > 0) this.apply({ cash });
    if (faith > 0) this.apply({ faith });
    sound.blessing();
    native.success();
    this.post(msg, 'note', undefined, true);
    this.save();
  }

    get inboxPending(): number {
    return this.s.inbox.filter((m) => !m.resolved).length;
  }

  // ---------- ending ----------

  get otherSideUnlocked(): boolean {
    void this.s.ended;
    return this.s.otherSide || cosmetics.has('fork-gold') || isOtherSideUnlocked();
  }

  poachCost(move: PoachMove): number {
    return Math.max(move.minCost, Math.round(Math.max(this.stats.gross, 1) * move.costSecs));
  }

  canPoach(move: PoachMove): boolean {
    if (!this.s.otherSide || !this.s.rival || this.s.ended || this.s.modal) return false;
    if (this.s.rival.flock < 10) return false;
    if (this.cooldownLeft(`poach_${move.id}`) > 0) return false;
    return this.s.cash >= this.poachCost(move);
  }

  poachRival(move: PoachMove): string | null {
    const s = this.s;
    if (!this.canPoach(move) || !s.rival) return null;
    const cost = this.poachCost(move);
    if (!this.cooldownOk(`poach_${move.id}`, move.cooldown * (cosmetics.has('fork-gold') ? 0.8 : 1))) return null;
    s.cash -= cost;
    const stolen = Math.max(2, Math.round(s.rival.flock * move.stealPct));
    s.rival.flock = Math.max(5, s.rival.flock - stolen);
    s.rival.faith = clamp(s.rival.faith - 8, 15, 95);
    s.rival.stolenTotal += stolen;
    const bonusSouls = stolen * (12 + this.stats.soulsPerTap * 2);
    this.apply({
      congregation: stolen,
      souls: bonusSouls,
      heat: move.heat,
      ledger: move.ledger,
      temptation: move.temptation,
      harmed: Math.ceil(stolen * 0.15),
    });
    sound.buy();
    sound.scandal();
    this.post(`🔱 ${move.name} vs ${s.rival.name}: ${move.line} (+${stolen} poached · +${Math.round(bonusSouls).toLocaleString()} souls)`);
    return `+${stolen} poached!`;
  }

  plantSeedPreview() {
    cosmetics.plantSeed(this.displayName);
    this.s.modal = null;
    this.post('💌 You planted a symbolic $0.99 seed! Unlocked the Megachurch Neon Halo & your official Thank-You Note (Pastor → Blessings).');
  }

  passCollectionPlate() {
    cosmetics.passPlate();
    this.s.modal = null;
    this.post('The usher makes eye contact for one beat too long, then quietly moves to row four. (Blessings Store is always open under Pastor → Blessings.)');
  }

  get retireYear(): number {
    return this.s.challenge === 'speedrun' ? 12 : RETIRE_YEAR;
  }

  get canRetire(): boolean {
    return !this.s.ended && this.stats.year >= this.retireYear;
  }

  get challengesUnlocked(): boolean {
    void this.s.ended;
    return this.s.ngPlus || loadHall().length > 0;
  }

  requestChallengeStart(challenge: ChallengeId) {
    if (this.s.modal) return;
    const meta = CHALLENGE_BY_ID[challenge];
    this.s.modal = {
      kind: 'confirm',
      action: 'challenge',
      challenge,
      title: `Start ${meta.icon} ${meta.name}?`,
      text: `${meta.rules} This begins a fresh Year 1 career while keeping your Spiritual Gifts, Trophy Shelf, and Soul Boom records.`,
      confirmLabel: `Start ${meta.short}`,
    };
  }

  requestRetire() {
    if (!this.canRetire || this.s.modal) return;
    this.s.modal = {
      kind: 'confirm',
      action: 'retire',
      title: 'Step down from the pulpit?',
      text: 'Retiring ends this career now and brings you before The Gatekeeper for The Final Audit. Your Spiritual Gifts carry into the next life.',
      confirmLabel: 'Retire & face the Audit',
    };
  }

  requestReset() {
    if (this.s.modal) return;
    this.s.modal = {
      kind: 'confirm',
      action: 'reset',
      title: 'Start over completely?',
      text: 'This wipes your current Pastor save back to Year 1 in the Strip-Mall Storefront. Tip: export a Backup Code in Settings (🔊) first if you want to keep it.',
      confirmLabel: 'Erase & start fresh',
      danger: true,
    };
  }

  confirmModalAction() {
    const m = this.s.modal;
    if (!m || m.kind !== 'confirm') return;
    this.s.modal = null;
    if (m.action === 'retire') this.retire();
    else if (m.action === 'reset') this.wipe();
    else if (m.action === 'challenge') this.bornAgain(this.s.showLedger, false, m.challenge ?? 'standard');
  }

  retire() {
    if (!this.canRetire) return;
    this.s.modal = { kind: 'farewell', reason: 'retire' };
  }

  /** Dramatic final interactive choice before stepping up to The Gatekeeper's Audit Desk! */
  chooseFarewell(choice: 'torch' | 'broadcast' | 'belize') {
    const s = this.s;
    if (s.ended) return;
    if (choice === 'torch') {
      const donated = s.personal * 0.85;
      s.personal -= donated;
      s.ledger += 140;
      s.lives += Math.max(80, Math.round(s.congregation * 0.08));
      const tag = 'handed the keys to the community board and left the pulpit quietly';
      if (!s.deeds.choices.includes(tag)) s.deeds.choices.push(tag);
      this.post('🕊️ You handed the keys to Ruth and the community board. The last sermon ran long. Nobody minded.');
    } else if (choice === 'broadcast') {
      const bonusCash = Math.max(this.stats.gross * 180, 15000);
      const bonusSouls = Math.max(2500, this.stats.soulsPerTap * (1 + Math.sqrt(s.congregation) * 0.25) * 60);
      s.cash += bonusCash;
      s.lifetimeCash += bonusCash;
      s.souls += bonusSouls;
      s.oratory = clamp(s.oratory + 4, 0, 100);
      const tag = 'closed out your career with one last global stadium broadcast';
      if (!s.deeds.choices.includes(tag)) s.deeds.choices.push(tag);
      this.post('📺 One last global stadium broadcast! Confetti cannons, pyrotechnics, and a 40-minute encore.');
    } else {
      const siphon = Math.max(s.cash * 0.65, this.stats.gross * 140);
      s.personal += siphon;
      s.cash = Math.max(0, s.cash - siphon * 0.5);
      s.ledger -= 180;
      s.harmed += Math.max(12, Math.round(s.congregation * 0.02));
      const tag = 'quietly liquidated the parking lot LLC and caught a sunset charter to Belize';
      if (!s.deeds.choices.includes(tag)) s.deeds.choices.push(tag);
      this.post('✈️ You quietly wired the building fund to an island LLC and caught a sunset charter to Belize.');
    }
    this.reckon();
  }

  /** Trophy Shelf summary + a smart locked-ending teaser to motivate "one more run!" on Reckoning. */
  get nextEndingTeaser(): { unlocked: number; total: number; title: string; hint: string } | null {
    const collectible = ENDINGS.filter((e) => e.id !== 'overlord' && e.id !== 'redeemed');
    const seen = new Set(loadHall().map((h) => h.ending));
    if (this.s.ending) seen.add(this.s.ending);
    const unlocked = collectible.filter((e) => seen.has(e.id)).length;
    const locked = collectible.filter((e) => !seen.has(e.id) && e.hint);
    if (!locked.length) return { unlocked, total: collectible.length, title: 'All Endings Unlocked!', hint: 'You completed the entire Gatekeeper Trophy Shelf!' };
    const preferredOrder: EndingId[] = ['patient_zero', 'headliner', 'no_whammies', 'neighborhood_miracle', 'left_at_peak', 'one_person_revival', 'mogul', 'comeback_kid', 'realdeal'];
    const next = preferredOrder.map((id) => locked.find((e) => e.id === id)).find(Boolean) ?? locked[0];
    return { unlocked, total: collectible.length, title: next.title, hint: next.hint ?? '' };
  }

  private lose(ending: EndingId) {
    sound.gameOver();
    this.reckon(ending);
  }

  private reckon(forcedEnding?: EndingId) {
    const s = this.s;
    s.ended = true;
    s.ending = forcedEnding ?? this.pickEnding();
    if (!forcedEnding) sound.endingStinger(s.ending, s.buildingTier);
    s.modal = { kind: 'reckoning' };
    const hall = loadHall();
    hall.unshift({
      name: this.displayName,
      church: s.churchName,
      ending: s.ending,
      souls: Math.round(s.souls),
      soulsLost: Math.round(s.soulsLost),
      lives: Math.round(s.lives),
      harmed: Math.round(s.harmed),
      personal: Math.round(this.netWorth),
      years: Math.floor(this.stats.year),
      scandals: s.scandals,
      otherSide: s.otherSide,
      blessed: cosmetics.s.supporter,
      challenge: s.challenge && s.challenge !== 'standard' ? s.challenge : undefined,
      at: Date.now(),
    });
    if (s.ending === 'fraud' || s.ending === 'indicted' || s.ending === 'takeover') {
      try {
        localStorage.setItem(OTHER_SIDE_KEY, '1');
      } catch {
        // ignore
      }
    }
    storageSet(HALL_KEY, JSON.stringify(hall.slice(0, 20)));
    void submitScore(hall[0]);
    this.save();
  }

  /** Surface a playful friend-raid notification from the live Leaderboard into Mail & Toasts. */
  notifyIncomingRaid(text: string) {
    this.post(text, 'news', 'The Adversary', true, 'board');
  }

  /** Personal account plus what the toys would fetch. */
  get netWorth(): number {
    let assets = 0;
    for (const item of ITEMS) {
      if (item.category !== 'pastoral') continue;
      const n = this.s.owned[item.id] ?? 0;
      for (let i = 0; i < n; i++) assets += itemCost(item, i) * 0.6;
    }
    return this.s.personal + assets;
  }

  private pickEnding(): EndingId {
    const s = this.s;
    const rich = s.lifetimeCash >= RICH_THRESHOLD;
    const skimmed = this.netWorth >= SKIM_THRESHOLD;
    const year = this.stats.year;
    const staffTotal = ['associate', 'youthpastor', 'guest', 'megacrew', 'rerun'].reduce((a, id) => a + (s.owned[id] ?? 0), 0);
    const hasShowRig = (s.owned['lights'] ?? 0) > 0 && (s.owned['pyro'] ?? 0) > 0 && (s.owned['band'] ?? 0) > 0;
    const hasMogulToys = (s.owned['jet'] ?? 0) > 0 && (s.owned['yacht'] ?? 0) > 0 && (s.owned['parsonage'] ?? 0) > 0;

    if (s.otherSide) return s.ledger >= 400 && !skimmed ? 'redeemed' : 'overlord';

    // Specialty & Easter Egg endings (rewarding distinct playstyles!)
    if (this.netWorth >= 50_000_000 && hasMogulToys) return 'mogul';
    if (s.lives >= 200 && (s.temptation >= 45 || this.netWorth >= 1_000_000)) return 'patient_zero';
    if (s.oratory >= 85 && ((s.tributeHits ?? 0) > 0 || hasShowRig)) return 'headliner';
    if (s.deeds.community.length >= 5 && s.deeds.maxTier <= 2 && !skimmed) return 'neighborhood_miracle';
    if ((s.encoreWins ?? 0) >= 5) return 'no_whammies';
    if (year <= 35 && s.deeds.maxCut === 0 && s.oratory >= 85 && s.scandals === 0) return 'left_at_peak';
    if (s.deeds.maxTier >= 3 && s.peakHypeMult >= 5 && staffTotal <= 1) return 'one_person_revival';
    if (s.deeds.apologies >= 2 && s.scandals < 3) return 'comeback_kid';

    // Classic core 5 endings
    if (s.scandals >= 3 || (s.scandals >= 2 && s.ledger <= LEDGER_BAD * 2)) return 'fraud';
    if (s.ledger >= LEDGER_GOOD && !skimmed) return rich && s.ledger >= LEDGER_REAL_DEAL ? 'realdeal' : 'saint';
    if (s.ledger <= LEDGER_BAD || skimmed) return 'televangelist';
    return 'mediocrity';
  }

    get endingData(): Ending | undefined {
    return ENDINGS.find((e) => e.id === this.s.ending);
  }

  get reckoningLines(): string[] {
    if (!this.s.ending) return [];
    return composeReckoningLines({
      ending: this.s.ending,
      deeds: this.s.deeds,
      lifetimeCash: this.s.lifetimeCash,
      netWorth: this.netWorth,
      scandals: this.s.scandals,
      ledger: this.s.ledger,
      lives: Math.floor(this.s.lives),
      harmed: Math.floor(this.s.harmed),
      churches: this.s.pastNames.length + 1,
      years: Math.max(1, Math.floor(this.stats.year)),
      hasPaidBlessing: cosmetics.hasPaidBlessing,
    });
  }

  bornAgain(showLedger: boolean, otherSide = false, challenge: ChallengeId = 'standard') {
    const { title, pastorName, perks, bestBoomTaps, bestBoomSouls, bestCps } = this.s;
    const nextChallenge: ChallengeId = otherSide ? 'standard' : challenge;
    Object.assign(this.s, fresh(true, showLedger, nextChallenge));
    this.s.title = title;
    this.s.pastorName = pastorName;
    this.s.perks = perks;
    this.s.bestBoomTaps = bestBoomTaps;
    this.s.bestBoomSouls = bestBoomSouls;
    this.s.bestCps = bestCps;
    this.s.otherSide = otherSide;
    if (otherSide) {
      const nb = pick(NEIGHBOR_CHURCHES);
      this.s.churchName = pick(OTHER_SIDE_NAMES);
      this.s.temptation = 20;
      this.s.rival = { name: nb.name, pastor: nb.pastor, flock: 65, faith: 74, stolenTotal: 0 };
    }
    this.s.modal = null;
    this.resetRuntimeFlags();
    this.ensureGoalBaselines();
    if (otherSide && this.s.rival) {
      this.post(`🔱 You crossed the highway. ${this.s.churchName} opens its doors right across from ${this.s.rival.name} (${this.s.rival.pastor}). Poach their flock!`);
    } else if (nextChallenge !== 'standard') {
      const meta = CHALLENGE_BY_ID[nextChallenge];
      this.post(`${meta.icon} Challenge Mode active: ${meta.name}! ${meta.rules}`);
    } else {
      this.post(`You wake up. You are young again. You remember everything. ${this.s.churchName} opens its doors.`);
    }
    this.save();
  }

  // ---------- flavor ----------

  private leak() {
    const s = this.s;
    s.nextLeakAt = s.ageSeconds + 130 + Math.random() * 90;
    const l = s.ledger;
    const r = Math.random();
    let pool = LEAKS.neutral;
    if (l > 60 && r < 0.7) pool = LEAKS.good;
    else if (l < -60 && r < 0.7) pool = LEAKS.bad;
    else if (l > 20 && r < 0.35) pool = LEAKS.good;
    else if (l < -20 && r < 0.35) pool = LEAKS.bad;
    this.post(pick(pool), 'gossip', pick(['overheard', 'the lobby', 'the group chat', 'the parking lot', 'a note on the pew']), false);
  }

  private post(text: string, kind: MailKind = 'note', from?: string, toast = true, action?: FocusTarget, autoFocus = false) {
    this.s.mail.unshift({ t: this.s.ageSeconds, text, kind, from, toast, action, autoFocus });
    this.s.mailTotal++;
    if (this.s.mail.length > 40) this.s.mail.length = 40;
  }

  get unread(): number {
    return Math.max(0, this.s.mailTotal - this.s.mailSeen);
  }

  markMailRead() {
    this.s.mailSeen = this.s.mailTotal;
  }
}

export const game = new Game();
export const sermonById = (id: string) => SERMONS.find((x) => x.id === id) ?? SERMONS[0];
export const occasionById = (id: string) => SUNDAY_OCCASIONS.find((x) => x.id === id);
export const dilemmaById = (id: string) =>
  STORY_ARC_DILEMMAS.find((x) => x.id === id) ?? DILEMMAS.find((x) => x.id === id) ?? DILEMMAS[0];
export const inboxTemplateById = (id: string) => INBOX_TEMPLATES.find((x) => x.id === id);
