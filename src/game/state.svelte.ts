import {
  APOLOGIES,
  CHURCH_NAMES,
  DILEMMAS,
  ENDINGS,
  ITEMS,
  LEAKS,
  SECONDS_PER_YEAR,
  SERMON_IDLE_SECONDS,
  SERMONS,
  START_AGE,
  TAPS_PER_SERMON,
} from './content';
import type { Delta, Dilemma, Ending, EndingId, Item, Sermon } from './types';

export const SAVE_KEY = 'non-prophet-save';
const SAVE_VERSION = 1;
const RICH_THRESHOLD = 2_000_000;
const LEDGER_GOOD = 500;
const LEDGER_BAD = -200;
const BASE_CAPACITY = 12;
const BASE_ATTRACTION = 0.05;
const BASE_FAITH_REGEN = 0.6;
const HEAT_DECAY = 0.05;
const TITHE_PER_MEMBER = 0.12;
export const GRACE_BONUS = 0.25;
const REMNANT_PER_GRACE = 10;

export type Modal =
  | { kind: 'welcome' }
  | { kind: 'sermon'; ids: string[] }
  | { kind: 'dilemma'; id: string }
  | { kind: 'result'; title: string; text: string }
  | { kind: 'forgive'; forced: boolean }
  | { kind: 'apology'; text: string; grace: number; oldName: string; newName: string }
  | { kind: 'reckoning' }
  | { kind: 'offline'; cash: number; seconds: number };

export interface Mail {
  t: number;
  text: string;
}

export interface State {
  version: number;
  pastorName: string;
  churchName: string;
  pastNames: string[];
  ageSeconds: number;
  reckoningAge: number;
  souls: number;
  cash: number;
  lifetimeCash: number;
  congregation: number;
  peakCongregation: number;
  faith: number;
  wallet: number;
  heat: number;
  grace: number;
  ledger: number;
  scandals: number;
  owned: Record<string, number>;
  taps: number;
  tapsSinceSermon: number;
  lastSermonAt: number;
  nextDilemmaAt: number;
  usedDilemmas: string[];
  loyaltyUntil: number;
  mail: Mail[];
  nextLeakAt: number;
  modal: Modal | null;
  ended: boolean;
  ending: EndingId | null;
  ngPlus: boolean;
  showLedger: boolean;
  lastSaved: number;
}

export interface Stats {
  capacity: number;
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
  tithes: number;
  gross: number;
  net: number;
  churn: number;
  growth: number;
  age: number;
  graceMult: number;
}

const rand = (n: number) => Math.floor(Math.random() * n);
const pick = <T>(arr: T[]): T => arr[rand(arr.length)];
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

function fresh(ngPlus = false, showLedger = false): State {
  return {
    version: SAVE_VERSION,
    pastorName: '',
    churchName: pick(CHURCH_NAMES),
    pastNames: [],
    ageSeconds: 0,
    reckoningAge: 75 + rand(11),
    souls: 0,
    cash: 0,
    lifetimeCash: 0,
    congregation: BASE_CAPACITY,
    peakCongregation: BASE_CAPACITY,
    faith: 50,
    wallet: 1,
    heat: 0,
    grace: 0,
    ledger: 0,
    scandals: 0,
    owned: {},
    taps: 0,
    tapsSinceSermon: 0,
    lastSermonAt: 0,
    nextDilemmaAt: 2 * SECONDS_PER_YEAR,
    usedDilemmas: [],
    loyaltyUntil: 0,
    mail: [],
    nextLeakAt: 60,
    modal: { kind: 'welcome' },
    ended: false,
    ending: null,
    ngPlus,
    showLedger,
    lastSaved: Date.now(),
  };
}

export function milestoneMult(n: number): number {
  let m = 1;
  for (const t of [10, 25, 50, 100, 200]) if (n >= t) m *= 2;
  return m;
}

export function computeStats(s: State): Stats {
  const st: Stats = {
    capacity: BASE_CAPACITY,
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
    tithes: 0,
    gross: 0,
    net: 0,
    churn: 0,
    growth: 0,
    age: START_AGE + s.ageSeconds / SECONDS_PER_YEAR,
    graceMult: 1 + s.grace * GRACE_BONUS,
  };
  for (const item of ITEMS) {
    const n = s.owned[item.id] ?? 0;
    if (!n) continue;
    const e = item.effects;
    // Benefits scale with milestones; costs and side effects stay linear.
    const b = n * milestoneMult(n);
    st.capacity += (e.capacity ?? 0) * b;
    st.attraction += (e.attraction ?? 0) * b;
    st.faithRegen += (e.faithRegen ?? 0) * n;
    st.soulsPerTap += (e.soulsPerTap ?? 0) * b;
    st.soulsPerSec += (e.soulsPerSec ?? 0) * b;
    st.flatCash += (e.cashPerSec ?? 0) * b;
    st.heatPerSec += (e.heatPerSec ?? 0) * n;
    st.ledgerPerSec += (e.ledgerPerSec ?? 0) * n;
    st.walletDrain += (e.walletDrain ?? 0) * n;
    st.upkeep += (e.upkeep ?? 0) * n;
    if (e.incomeMult) st.incomeMult *= Math.pow(e.incomeMult, n);
  }
  const f = s.faith / 100;
  const mult = st.incomeMult * st.graceMult;
  st.tithes = s.congregation * f * s.wallet * TITHE_PER_MEMBER * mult;
  st.gross = st.tithes + st.flatCash * mult;
  st.net = st.gross - st.upkeep;
  const loyal = s.ageSeconds < s.loyaltyUntil;
  st.churn = s.congregation * (1 - f) * 0.003 * (loyal ? 0.5 : 1);
  const soulsBonus = 1 + Math.log10(1 + s.souls) * 0.15;
  st.growth =
    s.congregation < st.capacity ? st.attraction * (0.5 + f) * soulsBonus * st.graceMult : 0;
  return st;
}

export function itemCost(item: Item, owned: number): number {
  return Math.ceil(item.baseCost * Math.pow(item.growth, owned));
}

class Game {
  s = $state<State>(fresh());
  stats = $derived(computeStats(this.s));
  speed = 1;

  private timer: ReturnType<typeof setInterval> | null = null;
  private lastTick = 0;
  private sinceSave = 0;

  // ---------- lifecycle ----------

  start() {
    const params = new URLSearchParams(location.search);
    if (params.has('reset')) localStorage.removeItem(SAVE_KEY);
    this.speed = Number(params.get('speed')) || 1;
    this.load();
    this.lastTick = performance.now();
    this.timer = setInterval(() => this.frame(), 100);
    addEventListener('visibilitychange', () => document.hidden && this.save());
    addEventListener('beforeunload', () => this.save());
  }

  private frame() {
    const now = performance.now();
    const real = (now - this.lastTick) / 1000;
    this.lastTick = now;
    if (real > 10) {
      this.offline(real);
      return;
    }
    const dt = real * this.speed;
    this.tick(dt);
    this.sinceSave += dt;
    if (this.sinceSave > 5) {
      this.sinceSave = 0;
      this.save();
    }
  }

  save() {
    this.s.lastSaved = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(this.s));
  }

  private load() {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    try {
      const data = JSON.parse(raw) as Partial<State>;
      if (data.version !== SAVE_VERSION) return;
      Object.assign(this.s, data);
      const away = (Date.now() - this.s.lastSaved) / 1000;
      if (away > 30) this.offline(away);
    } catch {
      localStorage.removeItem(SAVE_KEY);
    }
  }

  private offline(seconds: number) {
    const s = this.s;
    if (s.ended) return;
    const capped = Math.min(seconds, 2 * 3600);
    const earned = Math.max(0, this.stats.net) * capped * 0.5;
    s.cash += earned;
    s.lifetimeCash += earned;
    if (earned > 1 && !s.modal) s.modal = { kind: 'offline', cash: earned, seconds: capped };
  }

  wipe() {
    localStorage.removeItem(SAVE_KEY);
    Object.assign(this.s, fresh());
  }

  // ---------- simulation ----------

  private tick(dt: number) {
    const s = this.s;
    if (s.ended || s.modal?.kind === 'welcome') return;
    const st = this.stats;

    s.ageSeconds += dt;

    const income = st.net * dt;
    s.cash = Math.max(0, s.cash + income);
    if (income > 0) s.lifetimeCash += income;

    // Quadratic decay: each extra point of faith costs more to hold, so regen has diminishing returns.
    const f01 = s.faith / 100;
    s.faith = clamp(s.faith + (st.faithRegen - f01 * f01 * 4) * dt, 0, 100);
    s.wallet = clamp(s.wallet + ((1 - s.wallet) * 0.01 - st.walletDrain) * dt, 0.1, 1.5);
    s.heat = clamp(s.heat + (st.heatPerSec - HEAT_DECAY) * dt, 0, 100);
    s.ledger += st.ledgerPerSec * dt;

    const grown = s.congregation + st.growth * dt;
    const next = (grown > st.capacity ? Math.max(s.congregation, st.capacity) : grown) - st.churn * dt;
    s.congregation = Math.max(1, next);
    s.peakCongregation = Math.max(s.peakCongregation, s.congregation);

    s.souls += (s.congregation * (s.faith / 100) * 0.05 + st.soulsPerSec) * dt;

    if (s.modal) return;

    if (st.age >= s.reckoningAge) return this.reckon();
    if (s.heat >= 100) {
      s.modal = { kind: 'forgive', forced: true };
      return;
    }
    if (s.ageSeconds >= s.nextDilemmaAt) return this.openDilemma();
    if (s.ageSeconds - s.lastSermonAt >= SERMON_IDLE_SECONDS) return this.openSermon();
    if (s.ageSeconds >= s.nextLeakAt) this.leak();
  }

  private openSermon() {
    const s = this.s;
    s.tapsSinceSermon = 0;
    s.lastSermonAt = s.ageSeconds;
    const pool = [...SERMONS].sort(() => Math.random() - 0.5).slice(0, 3);
    s.modal = { kind: 'sermon', ids: pool.map((x) => x.id) };
  }

  // ---------- actions ----------

  preach() {
    const s = this.s;
    if (s.ended || s.modal) return;
    const st = this.stats;
    s.taps++;
    s.tapsSinceSermon++;
    const souls = st.soulsPerTap * (1 + s.congregation * 0.02);
    s.souls += souls;
    const cash = st.gross * 0.5 + 1;
    s.cash += cash;
    s.lifetimeCash += cash;
    s.faith = clamp(s.faith + 1.5, 0, 100);
    if (s.tapsSinceSermon >= TAPS_PER_SERMON) this.openSermon();
    return { souls, cash };
  }

  canBuy(item: Item): boolean {
    const n = this.s.owned[item.id] ?? 0;
    if (item.max && n >= item.max) return false;
    return this.s.cash >= itemCost(item, n);
  }

  buy(item: Item) {
    if (this.s.ended || !this.canBuy(item)) return;
    const n = this.s.owned[item.id] ?? 0;
    this.s.cash -= itemCost(item, n);
    this.s.owned[item.id] = n + 1;
    if (item.onBuy) this.apply({ heat: item.onBuy.heat, ledger: item.onBuy.ledger });
  }

  chooseSermon(sermon: Sermon) {
    this.apply(sermon.delta);
    this.s.modal = { kind: 'result', title: sermon.title, text: sermon.line };
  }

  private openDilemma() {
    const s = this.s;
    let pool = DILEMMAS.filter((d) => !s.usedDilemmas.includes(d.id));
    if (!pool.length) {
      s.usedDilemmas = [];
      pool = DILEMMAS;
    }
    const d = pick(pool);
    s.usedDilemmas.push(d.id);
    s.nextDilemmaAt = s.ageSeconds + (3 + Math.random() * 3) * SECONDS_PER_YEAR;
    s.modal = { kind: 'dilemma', id: d.id };
  }

  chooseDilemma(d: Dilemma, idx: number) {
    const opt = d.options[idx];
    this.apply(opt.delta);
    this.post(`${d.title}: ${opt.result}`);
    this.s.modal = { kind: 'result', title: d.title, text: opt.result };
  }

  private apply(d: Delta) {
    const s = this.s;
    const st = this.stats;
    let cash = (d.cash ?? 0) + (d.cashSeconds ?? 0) * Math.max(st.gross, 1);
    if (cash < 0) cash = -Math.min(-cash, s.cash);
    s.cash += cash;
    if (cash > 0) s.lifetimeCash += cash;
    if (d.faith) s.faith = clamp(s.faith + d.faith, 0, 100);
    if (d.heat) s.heat = clamp(s.heat + d.heat, 0, 100);
    if (d.ledger) s.ledger += d.ledger;
    if (d.wallet) s.wallet = clamp(s.wallet + d.wallet, 0.1, 1.5);
    if (d.congregation) s.congregation = Math.max(1, s.congregation + d.congregation);
    if (d.souls) s.souls += d.souls;
    if (d.loyaltyYears) s.loyaltyUntil = s.ageSeconds + d.loyaltyYears * SECONDS_PER_YEAR;
  }

  closeModal() {
    this.s.modal = null;
  }

  setName(name: string) {
    this.s.pastorName = name.trim() || 'Pastor';
    this.s.modal = null;
    this.post(`${this.s.churchName} opens its doors. Twelve folding chairs. One calling.`);
  }

  // ---------- prestige ----------

  get canRepent(): boolean {
    return !this.s.ended && this.s.peakCongregation >= 50;
  }

  graceOnRepent(): number {
    return Math.floor(Math.sqrt(this.s.peakCongregation / 50));
  }

  requestForgiveness() {
    if (!this.canRepent) return;
    this.s.modal = { kind: 'forgive', forced: false };
  }

  askForgiveness() {
    const s = this.s;
    const grace = Math.max(1, this.graceOnRepent());
    if (s.heat >= 60) s.scandals++;
    const oldName = s.churchName;
    const newName = pick(CHURCH_NAMES.filter((n) => n !== oldName && !s.pastNames.includes(n))) ?? pick(CHURCH_NAMES);
    s.pastNames.push(oldName);
    s.grace += grace;
    s.cash = 0;
    s.owned = {};
    s.heat = 0;
    s.faith = 50;
    s.wallet = 1;
    s.congregation = BASE_CAPACITY + s.grace * REMNANT_PER_GRACE;
    s.peakCongregation = s.congregation;
    s.tapsSinceSermon = 0;
    s.loyaltyUntil = 0;
    s.churchName = newName;
    this.post(`${oldName} closes. ${newName} opens two weeks later. Same parking lot.`);
    s.modal = { kind: 'apology', text: pick(APOLOGIES), grace, oldName, newName };
  }

  // ---------- ending ----------

  private reckon() {
    const s = this.s;
    s.ended = true;
    s.ending = this.pickEnding();
    s.modal = { kind: 'reckoning' };
    this.save();
  }

  private pickEnding(): EndingId {
    const s = this.s;
    const rich = s.lifetimeCash >= RICH_THRESHOLD;
    if (s.scandals >= 3 || (s.scandals >= 2 && s.ledger <= LEDGER_BAD * 2)) return 'fraud';
    if (s.ledger >= LEDGER_GOOD) return rich ? 'realdeal' : 'saint';
    if (s.ledger <= LEDGER_BAD) return 'televangelist';
    return 'mediocrity';
  }

  get endingData(): Ending | undefined {
    return ENDINGS.find((e) => e.id === this.s.ending);
  }

  bornAgain(showLedger: boolean) {
    const name = this.s.pastorName;
    Object.assign(this.s, fresh(true, showLedger));
    this.s.pastorName = name;
    this.s.modal = null;
    this.post(`You wake up. You are thirty again. You remember everything. ${this.s.churchName} opens its doors.`);
    this.save();
  }

  // ---------- flavor ----------

  private leak() {
    const s = this.s;
    s.nextLeakAt = s.ageSeconds + 45 + Math.random() * 45;
    const l = s.ledger;
    const r = Math.random();
    let pool = LEAKS.neutral;
    if (l > 60 && r < 0.7) pool = LEAKS.good;
    else if (l < -60 && r < 0.7) pool = LEAKS.bad;
    else if (l > 20 && r < 0.35) pool = LEAKS.good;
    else if (l < -20 && r < 0.35) pool = LEAKS.bad;
    this.post(pick(pool));
  }

  private post(text: string) {
    this.s.mail.unshift({ t: this.s.ageSeconds, text });
    if (this.s.mail.length > 40) this.s.mail.length = 40;
  }
}

export const game = new Game();
export const sermonById = (id: string) => SERMONS.find((x) => x.id === id)!;
export const dilemmaById = (id: string) => DILEMMAS.find((x) => x.id === id)!;
