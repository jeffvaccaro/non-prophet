import {
  CONTRACT_SECONDS,
  CONTRACT_YEARS,
  DEVIL_DILEMMAS,
  DEVIL_ENDINGS,
  DEVIL_UPGRADES,
  EXODUS_STRIKES,
  FALLBACK_MARKS,
  type DevilDilemma,
  type DevilEnding,
  type DevilOutcome,
  type DevilTarget,
  type DevilUpgrade,
  type ExodusStrike,
  type PrayerOrb,
} from './devilContent';
import { cosmetics } from './cosmetics.svelte';
import { recordRaidCooldown, submitDevilRaid, submitScore } from './leaderboard';
import { sound } from './sound';
import { native } from './native';
import { game } from './state.svelte';

const DEVIL_SAVE_KEY = 'non-prophet-devil-save';

export interface DevilFeedItem {
  t: number;
  text: string;
  kind: 'devil' | 'pastor' | 'strike';
}

export type DevilModal =
  | { kind: 'dilemma'; id: string }
  | { kind: 'result'; title: string; text: string; summary: string };

export interface PastorCallout {
  id: number;
  text: string;
  tone: 'gold' | 'crimson';
  until: number;
}

export interface DevilState {
  active: boolean;
  target: DevilTarget | null;
  ageSeconds: number;
  influence: number;
  soulsClaimed: number;
  targetSoulsLeft: number;
  temptation: number; // 0..100 (100 = Takeover victory!)
  heat: number; // 0..100 (100 = Scandal Collapse victory!)
  faith: number; // 0..100 (target's shield; lower Faith = faster siphoning)
  owned: Record<string, number>;
  cooldowns: Record<string, number>;
  nextCounterAt: number;
  chillUntil: number; // brief Influence chill after a Pastor Rebuke
  whispers: number;
  strikesFired: number;
  countersFaced: number;
  modal: DevilModal | null;
  nextDilemmaAt: number;
  usedDilemmas: string[];
  prayerOrb: PrayerOrb | null;
  orbSeq: number;
  nextOrbAt: number;
  orbsIntercepted: number;
  pastorCallout: PastorCallout | null;
  calloutSeq: number;
  feed: DevilFeedItem[];
  ended: boolean;
  outcome: DevilOutcome | null;
  winReason: 'temptation' | 'heat' | 'time' | null;
}

export interface DevilStats {
  influencePerSec: number;
  whisperPower: number;
  autoWhispers: number;
  temptPerSec: number;
  heatPerSec: number;
  faithDrain: number;
  faithRegen: number;
  soulSiphonPerSec: number;
  claimedPct: number;
  year: number;
  timeLeft: number;
  chilled: boolean;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

function freshDevil(): DevilState {
  return {
    active: false,
    target: null,
    ageSeconds: 0,
    influence: 0,
    soulsClaimed: 0,
    targetSoulsLeft: 0,
    temptation: 8,
    heat: 6,
    faith: 68,
    owned: {},
    cooldowns: {},
    nextCounterAt: 26,
    chillUntil: 0,
    whispers: 0,
    strikesFired: 0,
    countersFaced: 0,
    modal: null,
    nextDilemmaAt: 78,
    usedDilemmas: [],
    prayerOrb: null,
    orbSeq: 1,
    nextOrbAt: 34,
    orbsIntercepted: 0,
    pastorCallout: null,
    calloutSeq: 1,
    feed: [],
    ended: false,
    outcome: null,
    winReason: null,
  };
}

export function devilUpgradeCost(u: DevilUpgrade, owned: number): number {
  return Math.ceil(u.baseCost * Math.pow(u.growth, owned));
}

function archetypeMods(target: DevilTarget | null) {
  const a = target?.archetype ?? 'balanced';
  if (a === 'saint') {
    return { faithRegen: 2.55, temptVuln: 0.65, heatVuln: 0.68, shield: 0.95, counterMin: 17, counterSpan: 10 };
  }
  if (a === 'televangelist') {
    return { faithRegen: 1.15, temptVuln: 1.15, heatVuln: 1.2, shield: 0.34, counterMin: 27, counterSpan: 12 };
  }
  return { faithRegen: 1.8, temptVuln: 0.88, heatVuln: 0.9, shield: 0.55, counterMin: 22, counterSpan: 11 };
}

export function computeDevilStats(s: DevilState): DevilStats {
  const mods = archetypeMods(s.target);
  const chilled = s.ageSeconds < s.chillUntil;
  const st: DevilStats = {
    influencePerSec: 2.5,
    whisperPower: 3.2,
    autoWhispers: 0,
    temptPerSec: 0,
    heatPerSec: 0,
    faithDrain: 0,
    faithRegen: mods.faithRegen,
    soulSiphonPerSec: 0,
    claimedPct: s.target && s.target.souls > 0 ? Math.min(1, s.soulsClaimed / s.target.souls) : 0,
    year: 1 + s.ageSeconds / 60,
    timeLeft: Math.max(0, CONTRACT_SECONDS - s.ageSeconds),
    chilled,
  };

  let siphonPct = 0;
  for (const u of DEVIL_UPGRADES) {
    const n = s.owned[u.id] ?? 0;
    if (!n) continue;
    const e = u.effects;
    st.influencePerSec += (e.influencePerSec ?? 0) * n;
    st.whisperPower += (e.whisperPower ?? 0) * n;
    st.autoWhispers += (e.autoWhispers ?? 0) * n;
    st.temptPerSec += (e.temptPerSec ?? 0) * n;
    st.heatPerSec += (e.heatPerSec ?? 0) * n;
    st.faithDrain += (e.faithDrain ?? 0) * n;
    siphonPct += (e.siphonPctPerSec ?? 0) * n;
  }

  if (chilled) st.influencePerSec *= 0.65;

  // Low Faith makes the target much more vulnerable; high Faith actively shields Temptation & Heat!
  const vulnerability = 1.5 - (s.faith / 100) * 1.05; // 0.45 at 100% Faith .. 1.50 at 0% Faith
  const faithShield = (s.faith / 100) * mods.shield;
  st.temptPerSec = Math.max(-0.2, st.temptPerSec * mods.temptVuln * vulnerability - faithShield);
  st.heatPerSec = Math.max(-0.16, st.heatPerSec * mods.heatVuln - faithShield * 0.75);

  const baseSouls = s.target?.souls ?? 100_000;
  const temptSiphon = (s.temptation / 100) * 0.0024 * vulnerability;
  st.soulSiphonPerSec = baseSouls * (siphonPct * vulnerability + temptSiphon);
  return st;
}

class DevilGame {
  s = $state<DevilState>(freshDevil());
  stats = $derived(computeDevilStats(this.s));

  private timer: ReturnType<typeof setInterval> | null = null;
  private lastTick = 0;
  private whisperAccum = 0;
  private sinceSave = 0;
  private warnedUrgent = false;

  private lifecycleBound = false;

  constructor() {
    this.load();
    game.onSpeedChange((ratio) => this.rescaleSpeed(ratio));
    this.bindLifecycle();
  }

  private bindLifecycle() {
    if (this.lifecycleBound || typeof window === 'undefined') return;
    this.lifecycleBound = true;
    const onHide = () => {
      if (this.s.active && this.s.target) this.save();
    };
    document.addEventListener('visibilitychange', () => document.hidden && onHide());
    window.addEventListener('pagehide', onHide);
  }

  private save() {
    try {
      localStorage.setItem(DEVIL_SAVE_KEY, JSON.stringify(this.s));
    } catch {
      // ignore
    }
  }

  private load() {
    try {
      const raw = localStorage.getItem(DEVIL_SAVE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as Partial<DevilState>;
      Object.assign(this.s, { ...freshDevil(), ...data });
    } catch {
      // ignore
    }
  }

  private ensureLoop() {
    if (this.timer) return;
    this.lastTick = performance.now();
    this.timer = setInterval(() => this.frame(), 100);
  }

  private stopLoop() {
    if (!this.timer) return;
    clearInterval(this.timer);
    this.timer = null;
  }

  /** Enter Devil Mode and start a fresh 10-year contract against a Leaderboard target. */
  startContract(target: DevilTarget = FALLBACK_MARKS[0]) {
    const startFaith = target.archetype === 'saint' ? 82 : target.archetype === 'televangelist' ? 54 : 68;
    const startHeat = target.archetype === 'televangelist' ? 14 : 4;
    const startTempt = target.archetype === 'televangelist' ? 14 : 5;
    Object.assign(this.s, {
      ...freshDevil(),
      active: true,
      target,
      targetSoulsLeft: target.souls,
      faith: startFaith,
      heat: startHeat,
      temptation: startTempt,
      nextCounterAt: target.archetype === 'saint' ? 16 : 21,
      nextDilemmaAt: 34 + Math.random() * 14,
      nextOrbAt: 15 + Math.random() * 8,
    });
    this.whisperAccum = 0;
    this.warnedUrgent = false;
    this.log(`🔱 2:00 Heist opened on ${target.name} of ${target.church}! Hit 100% Temptation or Heat — or siphon 25%+ souls before time runs out to HAUNT them on the Leaderboard!`, 'devil');
    sound.scandal();
    this.save();
    this.ensureLoop();
  }

  /** Resume an existing active Devil Mode contract (e.g. returning from Pastor tab). */
  resume() {
    if (!this.s.target) return;
    this.s.active = true;
    this.save();
    this.ensureLoop();
  }

  /** Pause Devil Mode and return cleanly to your untouched Pastor save. */
  exitToPastor() {
    this.s.active = false;
    this.stopLoop();
    this.save();
  }

  private frame() {
    if (!this.s.active || !this.s.target || this.s.ended) return;
    const now = performance.now();
    const real = Math.min(0.5, (now - this.lastTick) / 1000);
    this.lastTick = now;
    this.tick(real * game.speed);
    this.sinceSave += real;
    if (this.sinceSave >= 3) {
      this.sinceSave = 0;
      this.save();
    }
  }

  private tick(dt: number) {
    const s = this.s;
    if (!s.target || s.ended || s.modal) return;
    const st = this.stats;

    s.ageSeconds += dt;
    s.influence += st.influencePerSec * dt;

    // Target Faith naturally recovers toward an equilibrium based on archetype minus your drains.
    const f01 = s.faith / 100;
    const naturalDecay = f01 * f01 * 2.2;
    s.faith = clamp(s.faith + (st.faithRegen - naturalDecay - st.faithDrain) * dt, 0, 100);

    s.temptation = clamp(s.temptation + st.temptPerSec * dt, 0, 100);
    s.heat = clamp(s.heat + st.heatPerSec * dt, 0, 100);

    const siphoned = Math.min(s.targetSoulsLeft, st.soulSiphonPerSec * dt);
    s.soulsClaimed += siphoned;
    s.targetSoulsLeft = Math.max(0, s.targetSoulsLeft - siphoned);

    // Auto-whispers from Smoky Envelope Runners
    if (st.autoWhispers > 0) {
      this.whisperAccum = Math.min(this.whisperAccum + st.autoWhispers * dt, 20);
      while (this.whisperAccum >= 1) {
        this.whisperAccum -= 1;
        this.applyWhisper(false);
      }
    }

    // Urgent 15-second heist countdown chime!
    if (!this.warnedUrgent && CONTRACT_SECONDS - s.ageSeconds <= 15) {
      this.warnedUrgent = true;
      sound.warning();
      this.log('⏱️ 15 SECONDS LEFT! Fire everything you have!', 'devil');
    }

    // Check immediate victory conditions!
    if (s.temptation >= 100) return this.finish('devil_takeover', 'temptation');
    if (s.heat >= 100) return this.finish('devil_takeover', 'heat');
    if (s.ageSeconds >= CONTRACT_SECONDS) {
      const pct = s.target.souls > 0 ? s.soulsClaimed / s.target.souls : 0;
      return this.finish(pct >= 0.25 ? 'devil_quarter' : 'devil_rebuked', 'time');
    }

    // Expire pastor speech callout
    if (s.pastorCallout && s.ageSeconds >= s.pastorCallout.until) {
      s.pastorCallout = null;
    }

    // Prayer orb landing check (if you don't intercept it, it heals the target church's Faith!)
    if (s.prayerOrb && s.ageSeconds >= s.prayerOrb.until) {
      const orb = s.prayerOrb;
      s.prayerOrb = null;
      s.faith = clamp(s.faith + orb.heal, 0, 100);
      this.showCallout(`🕊️ +${orb.heal} FAITH!`, 'gold');
      this.log(`🕊️ A golden prayer wave reached ${s.target.church} (+${orb.heal} Faith — tap orbs before they land!)`, 'pastor');
    } else if (!s.prayerOrb && s.ageSeconds >= s.nextOrbAt) {
      this.spawnPrayerOrb();
    }

    // Sinister Devil Dilemmas (2–3 per 10-year contract)
    if (s.ageSeconds >= s.nextDilemmaAt) {
      this.openDilemma();
      return;
    }

    // AI Pastor counter-moves
    if (s.ageSeconds >= s.nextCounterAt) {
      this.firePastorCounter();
    }
  }

  whisper(): { influence: number; souls: number } | null {
    if (!this.s.active || !this.s.target || this.s.ended || this.s.modal) return null;
    this.s.whispers++;
    if (this.s.active && this.s.target) {
      sound.tap(false);
      native.tap();
    }
    return this.applyWhisper(true);
  }

  private applyWhisper(manual: boolean): { influence: number; souls: number } {
    const s = this.s;
    const st = this.stats;
    const k = manual ? 1 : 0.35;
    const inf = st.whisperPower * k * (st.chilled ? 0.7 : 1);
    s.influence += inf;

    const vuln = 1.45 - (s.faith / 100) * 0.95;
    const mods = archetypeMods(s.target);
    s.temptation = clamp(s.temptation + 0.14 * k * vuln * mods.temptVuln, 0, 100);
    s.faith = clamp(s.faith - 0.42 * k, 0, 100);

    const base = s.target?.souls ?? 100_000;
    const souls = Math.min(s.targetSoulsLeft, Math.max(40, base * 0.0018 * vuln * k));
    s.soulsClaimed += souls;
    s.targetSoulsLeft = Math.max(0, s.targetSoulsLeft - souls);
    return { influence: inf, souls };
  }

  canBuyUpgrade(u: DevilUpgrade): boolean {
    if (this.s.ended || !this.s.target) return false;
    return this.s.influence >= devilUpgradeCost(u, this.s.owned[u.id] ?? 0);
  }

  buyUpgrade(u: DevilUpgrade) {
    if (!this.canBuyUpgrade(u)) return;
    const n = this.s.owned[u.id] ?? 0;
    this.s.influence -= devilUpgradeCost(u, n);
    this.s.owned[u.id] = n + 1;
    sound.buy();
    native.strike();
    if (n === 0) this.log(`🔱 Deployed ${u.icon} ${u.name}. ${u.truth}`, 'devil');
    this.save();
  }

  strikeCost(strike: ExodusStrike): number {
    return Math.max(strike.baseCost, Math.round(this.stats.influencePerSec * strike.costSecs));
  }

  strikeCooldownLeft(strike: ExodusStrike): number {
    return Math.max(0, (this.s.cooldowns[strike.id] ?? 0) - this.s.ageSeconds);
  }

  canFireStrike(strike: ExodusStrike): boolean {
    if (this.s.ended || !this.s.target) return false;
    if (this.strikeCooldownLeft(strike) > 0) return false;
    return this.s.influence >= this.strikeCost(strike);
  }

  fireStrike(strike: ExodusStrike): { claimed: number } | null {
    const s = this.s;
    if (!this.canFireStrike(strike) || !s.target) return null;
    s.influence -= this.strikeCost(strike);
    const cd = strike.cooldown * (cosmetics.has('fork-gold') ? 0.8 : 1);
    s.cooldowns[strike.id] = s.ageSeconds + cd;
    s.strikesFired++;

    const mods = archetypeMods(s.target);
    const lowFaithBonus = 1 + Math.max(0, (60 - s.faith) / 60) * 0.65;
    s.faith = clamp(s.faith + strike.faith, 0, 100);
    s.temptation = clamp(s.temptation + strike.tempt * mods.temptVuln, 0, 100);
    s.heat = clamp(s.heat + strike.heat * mods.heatVuln, 0, 100);

    const claimed = Math.min(s.targetSoulsLeft, Math.round(s.target.souls * strike.claimPct * lowFaithBonus));
    s.soulsClaimed += claimed;
    s.targetSoulsLeft = Math.max(0, s.targetSoulsLeft - claimed);

    sound.buy();
    sound.scandal();
    native.strike();
    this.log(`${strike.icon} ${strike.name}: ${strike.line} (+${claimed.toLocaleString()} claimed!)`, 'strike');

    if (s.temptation >= 100) this.finish('devil_takeover', 'temptation');
    else if (s.heat >= 100) this.finish('devil_takeover', 'heat');
    else this.save();
    return { claimed };
  }

  /** Keep real-time CSS animations synced if player toggles 1× / 2× mid-flight. */
  rescaleSpeed(ratio: number) {
    const s = this.s;
    if (s.prayerOrb && s.prayerOrb.until > s.ageSeconds) {
      s.prayerOrb.until = s.ageSeconds + (s.prayerOrb.until - s.ageSeconds) * ratio;
    }
    if (s.pastorCallout && s.pastorCallout.until > s.ageSeconds) {
      s.pastorCallout.until = s.ageSeconds + (s.pastorCallout.until - s.ageSeconds) * ratio;
    }
  }

  private showCallout(text: string, tone: 'gold' | 'crimson' = 'gold') {
    this.s.pastorCallout = {
      id: this.s.calloutSeq++,
      text,
      tone,
      until: this.s.ageSeconds + 3.6 * game.speed,
    };
  }

  private spawnPrayerOrb() {
    const s = this.s;
    const left = Math.random() < 0.5;
    const x0 = left ? -18 : 378;
    const y0 = 18 + Math.random() * 68;
    const cx = left ? 85 + Math.random() * 85 : 190 + Math.random() * 85;
    const cy = 8 + Math.random() * 52;
    // Aims right for the sanctuary doors / steeple center!
    const x1 = 162 + Math.random() * 36;
    const y1 = 122 + Math.random() * 24;
    let duration = 3.8 + Math.random() * 1.4;
    if (cosmetics.has('halo-neon')) duration *= 1.2;
    const heal = s.target?.archetype === 'saint' ? 13 : 10;
    s.prayerOrb = {
      id: s.orbSeq++,
      path: `M ${x0.toFixed(1)} ${y0.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`,
      duration,
      until: s.ageSeconds + duration * game.speed,
      heal,
    };
    s.nextOrbAt = s.ageSeconds + 18 + Math.random() * 11;
    sound.swoop(false);
  }

  interceptOrb(): { influence: number; text: string } | null {
    const s = this.s;
    if (!s.active || !s.target || s.ended || s.modal || !s.prayerOrb || s.ageSeconds >= s.prayerOrb.until) return null;
    s.prayerOrb = null;
    s.orbsIntercepted++;
    const st = this.stats;
    const mods = archetypeMods(s.target);
    const influence = Math.max(25, Math.round(st.influencePerSec * 14));
    s.influence += influence;
    s.faith = clamp(s.faith - 6, 0, 100);
    s.temptation = clamp(s.temptation + 3.5 * mods.temptVuln, 0, 100);
    sound.plate('big');
    native.boom();
    this.log(`⚡ Intercepted a prayer wave! +${influence} Influence · −6 Faith · +Temptation.`, 'devil');
    if (s.temptation >= 100) this.finish('devil_takeover', 'temptation');
    else this.save();
    return { influence, text: `⚡ +${influence} inf · −6 faith!` };
  }

  private openDilemma() {
    const s = this.s;
    let pool = DEVIL_DILEMMAS.filter((d) => !s.usedDilemmas.includes(d.id));
    if (!pool.length) {
      s.usedDilemmas = [];
      pool = DEVIL_DILEMMAS;
    }
    const picked = pool[Math.floor(Math.random() * pool.length)];
    s.usedDilemmas.push(picked.id);
    s.nextDilemmaAt = s.ageSeconds + 42 + Math.random() * 18;
    s.prayerOrb = null;
    s.modal = { kind: 'dilemma', id: picked.id };
    sound.inbox();
  }

  chooseDilemma(d: DevilDilemma, idx: number) {
    const s = this.s;
    const opt = d.options[idx];
    if (!opt || !s.target) return;
    const mods = archetypeMods(s.target);
    const st = this.stats;
    const notes: string[] = [];

    const infGain = Math.round((opt.influence ?? 0) + (opt.influenceSecs ?? 0) * Math.max(st.influencePerSec, 1));
    if (infGain) {
      s.influence += infGain;
      notes.push(`+${infGain} Influence`);
    }
    if (opt.tempt) {
      const dt = Math.round(opt.tempt * mods.temptVuln);
      s.temptation = clamp(s.temptation + dt, 0, 100);
      notes.push(`+${dt} Temptation`);
    }
    if (opt.heat) {
      const dh = Math.round(opt.heat * mods.heatVuln);
      s.heat = clamp(s.heat + dh, 0, 100);
      notes.push(`+${dh} Heat`);
    }
    if (opt.faith) {
      s.faith = clamp(s.faith + opt.faith, 0, 100);
      notes.push(`${opt.faith > 0 ? '+' : '−'}${Math.abs(opt.faith)} Faith`);
    }
    if (opt.claimPct) {
      const claimed = Math.min(s.targetSoulsLeft, Math.round(s.target.souls * opt.claimPct));
      s.soulsClaimed += claimed;
      s.targetSoulsLeft = Math.max(0, s.targetSoulsLeft - claimed);
      if (claimed > 0) notes.push(`+${claimed.toLocaleString()} souls`);
    }

    const summary = notes.join(' · ');
    sound.scandal();
    this.log(`😈 ${d.title} (${opt.label}): ${summary}`, 'strike');

    if (s.temptation >= 100) {
      s.modal = null;
      this.finish('devil_takeover', 'temptation');
      return;
    }
    if (s.heat >= 100) {
      s.modal = null;
      this.finish('devil_takeover', 'heat');
      return;
    }
    s.modal = { kind: 'result', title: d.title, text: opt.result, summary };
    this.save();
  }

  closeModal() {
    this.s.modal = null;
  }

  private firePastorCounter() {
    const s = this.s;
    if (!s.target) return;
    const mods = archetypeMods(s.target);
    s.nextCounterAt = s.ageSeconds + mods.counterMin + Math.random() * mods.counterSpan;
    s.countersFaced++;

    // Televangelists at high Heat sometimes do a tearful apology — lowers Heat, spikes Temptation!
    if (s.target.archetype !== 'saint' && s.heat >= 62 && Math.random() < 0.45) {
      s.heat = clamp(s.heat - 18, 0, 100);
      s.temptation = clamp(s.temptation + 10, 0, 100);
      this.showCallout('😢 "I AM ONLY HUMAN!"', 'crimson');
      this.log(`😢 ${s.target.name} held a tearful apology special! (−18 Heat, but +10 Temptation — they bought it!)`, 'pastor');
      return;
    }

    if (s.faith < 42 && Math.random() < 0.6) {
      const gain = s.target.archetype === 'saint' ? 18 : 13;
      s.faith = clamp(s.faith + gain, 0, 100);
      this.showCallout(`🙏 REVIVAL! +${gain} FAITH`, 'gold');
      this.log(`🙏 ${s.target.name} called an emergency Revival Sunday! (+${gain} Faith)`, 'pastor');
      return;
    }

    if (s.heat >= 45 && Math.random() < 0.5) {
      const drop = s.target.archetype === 'saint' ? 13 : 9;
      s.heat = clamp(s.heat - drop, 0, 100);
      s.faith = clamp(s.faith + 7, 0, 100);
      this.showCallout(`🍲 SOUP SHIFT! −${drop} HEAT`, 'gold');
      this.log(`🍲 ${s.target.name} opened an extra Soup Kitchen shift! (−${drop} Heat · +7 Faith)`, 'pastor');
      return;
    }

    // Classic Rebuke at the fence
    const drop = s.target.archetype === 'saint' ? 11 : 7;
    s.temptation = clamp(s.temptation - drop, 0, 100);
    s.chillUntil = s.ageSeconds + 6;
    this.showCallout('✋ "GET BEHIND ME!"', 'crimson');
    this.log(`✋ ${s.target.name} stepped out to the fence and Rebuked you! (−${drop} Temptation · 6s Influence chill)`, 'pastor');
  }

  private finish(outcome: DevilOutcome, reason: 'temptation' | 'heat' | 'time') {
    const s = this.s;
    s.ended = true;
    s.outcome = outcome;
    s.winReason = reason;
    this.stopLoop();

    if (outcome === 'devil_takeover') sound.newPb();
    else if (outcome === 'devil_quarter') sound.scandal();
    else sound.gameOver();

    if (s.target) {
      const raiderName = (game.displayName || 'The Adversary').slice(0, 48);
      const claimedPct = s.target.souls > 0 ? Math.min(100, Math.round((s.soulsClaimed / s.target.souls) * 100)) : 0;

      // Record live leaderboard raid (haunts the target's row for 24h if you won!)
      void submitDevilRaid({
        raiderName,
        targetEntryId: s.target.targetEntryId,
        targetDeviceId: s.target.targetDeviceId,
        targetName: s.target.name,
        targetChurch: s.target.church,
        soulsClaimed: Math.round(s.soulsClaimed),
        claimedPct,
        outcome,
        durationSecs: Math.max(1, Math.round(s.ageSeconds)),
      });
      if (s.target.fromBoard) recordRaidCooldown(s.target.id);

      // Also submit to the Devils category on the leaderboard (`other_side: true`).
      void submitScore({
        name: `${raiderName} (vs ${s.target.name})`.slice(0, 48),
        church: s.target.church.slice(0, 48),
        ending: outcome === 'devil_rebuked' ? 'abandoned' : 'overlord',
        souls: 0,
        soulsLost: Math.round(s.soulsClaimed),
        lives: 0,
        harmed: Math.round(s.strikesFired * 120 + s.soulsClaimed * 0.01),
        personal: Math.round(s.influence * 100),
        years: Math.max(1, Math.min(CONTRACT_YEARS, Math.ceil(s.ageSeconds / 60))),
        scandals: Math.round(s.heat / 25),
        otherSide: true,
        blessed: cosmetics.s.supporter,
        at: Date.now(),
      });
    }
    this.save();
  }

  get endingData(): DevilEnding | null {
    return this.s.outcome ? DEVIL_ENDINGS[this.s.outcome] : null;
  }

  buildRoastShareText(): string {
    const s = this.s;
    const t = s.target;
    const end = this.endingData;
    const fmtN = (n: number) => (n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(Math.round(n)));
    const yrs = Math.max(1, Math.ceil(s.ageSeconds / 60));
    const pct = t && t.souls > 0 ? Math.round((s.soulsClaimed / t.souls) * 100) : 0;
    const verb =
      s.outcome === 'devil_takeover'
        ? `Broke ${t?.name ?? 'the pastor'}'s church (${t?.church ?? ''}) in Year ${yrs}!`
        : s.outcome === 'devil_quarter'
          ? `Hollowed out ${t?.name ?? 'the pastor'}'s flock (${pct}% claimed)!`
          : `Got rebuked at the fence by ${t?.name ?? 'the pastor'}!`;
    return [
      `🔱 Non-Prophet [Devil Mode] — ${end?.title ?? 'Contract Complete'}`,
      verb,
      `🔥 ${fmtN(s.soulsClaimed)} souls claimed (${pct}%) · ${s.strikesFired} Exodus strikes`,
      `Play: https://jeffvaccaro.github.io/non-prophet/`,
    ].join('\n');
  }

  private log(text: string, kind: DevilFeedItem['kind']) {
    this.s.feed.unshift({ t: this.s.ageSeconds, text, kind });
    if (this.s.feed.length > 30) this.s.feed.length = 30;
  }
}

export const devil = new DevilGame();
export const devilDilemmaById = (id: string) => DEVIL_DILEMMAS.find((d) => d.id === id);
