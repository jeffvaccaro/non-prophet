import type { Quality, Tone } from './types';

const PREFS_KEY = 'non-prophet-audio';

export type BuySoundId = 'short' | 'clink';
type SampleId = BuySoundId | 'chime';

export const BUY_SOUNDS: { id: BuySoundId; label: string; file: string }[] = [
  { id: 'short', label: 'Coins', file: 'audio/coins-short.mp3' },
  { id: 'clink', label: 'Clink', file: 'audio/coins-clink.mp3' },
];

const SAMPLE_FILES: Record<SampleId, string> = {
  short: 'audio/coins-short.mp3',
  clink: 'audio/coins-clink.mp3',
  chime: 'audio/coin-chime.mp3',
};

export interface AudioPrefs {
  muted: boolean;
  volume: number; // 0..1
  clicks: boolean; // default OFF — rapid clicker tapping is quieter without per-click sound
  organ: boolean; // Sunday sermons, Soul Booms, dark/positive chords
  bells: boolean; // steeple bells, chimes, inbox, events
  buySound: BuySoundId;
}

const DEFAULT_PREFS: AudioPrefs = {
  muted: false,
  volume: 0.7,
  clicks: false,
  organ: true,
  bells: true,
  buySound: 'short',
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private dry: GainNode | null = null;
  private wet: GainNode | null = null;
  private cashCache = new Map<SampleId, { buf: AudioBuffer; offset: number }>();
  private cashLoading = new Map<SampleId, Promise<void>>();
  private activeCash: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  prefs: AudioPrefs = { ...DEFAULT_PREFS };

  private lifecycleBound = false;

  constructor() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) {
        Object.assign(this.prefs, JSON.parse(raw));
        if (this.prefs.buySound !== 'short' && this.prefs.buySound !== 'clink') this.prefs.buySound = 'short';
      }
    } catch {
      // ignore storage errors
    }
    this.bindLifecycle();
  }

  private bindLifecycle() {
    if (this.lifecycleBound || typeof window === 'undefined') return;
    this.lifecycleBound = true;
    const onVis = () => {
      if (!this.ctx) return;
      if (document.hidden) {
        if (this.ctx.state === 'running') void this.ctx.suspend().catch(() => {});
      } else if (!this.prefs.muted && this.ctx.state !== 'running') {
        void this.ctx.resume().catch(() => {});
      }
    };
    const onHide = () => {
      if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend().catch(() => {});
    };
    const onGesture = () => {
      if (this.ctx && !this.prefs.muted && this.ctx.state !== 'running') {
        void this.ctx.resume().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', onHide);
    window.addEventListener('pointerdown', onGesture, { passive: true });
    window.addEventListener('touchstart', onGesture, { passive: true });
  }

  private save() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(this.prefs));
    } catch {
      // ignore
    }
  }

  setPrefs(patch: Partial<AudioPrefs>) {
    Object.assign(this.prefs, patch);
    this.save();
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.prefs.muted ? 0 : this.prefs.volume, this.ctx.currentTime, 0.02);
    }
  }

  private ensureGraph(): AudioContext | null {
    if (this.prefs.muted || this.prefs.volume <= 0.001 || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      const ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = this.prefs.muted ? 0 : this.prefs.volume;
      master.connect(ctx.destination);

      const dry = ctx.createGain();
      dry.gain.value = 0.78;
      dry.connect(master);

      // Procedural stereo sanctuary / cathedral hall reverb impulse response (~1.9s warm tail)
      const convolver = ctx.createConvolver();
      const len = Math.floor(ctx.sampleRate * 1.9);
      const ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const decay = Math.pow(1 - i / len, 2.8);
          const white = Math.random() * 2 - 1;
          // Simple warm low-pass inside IR so reverb sounds like stone & wood, not hiss
          lp = lp * 0.72 + white * 0.28;
          d[i] = lp * decay * 0.55;
        }
      }
      convolver.buffer = ir;

      const wet = ctx.createGain();
      wet.gain.value = 0.48;
      convolver.connect(wet);
      wet.connect(master);

      this.ctx = ctx;
      this.master = master;
      this.dry = dry;
      this.wet = convolver as unknown as GainNode; // route wet sends into convolver input
      void this.loadCashSample(ctx, this.prefs.buySound);
      void this.loadCashSample(ctx, 'chime');
    }
    // Handles both 'suspended' and iOS Safari/WKWebView 'interrupted' states
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  /**
   * Additive pipe-organ voice using pure sine drawbar partials (no harsh Atari buzz).
   * Higher tiers add deeper 16' pedal pipes and brighter cathedral upper ranks.
   */
  private pipeNote(freq: number, startOffset: number, dur: number, vol: number, tier: number, dark = false) {
    const ctx = this.ensureGraph();
    if (!ctx || !this.dry || !this.wet) return;
    const t0 = ctx.currentTime + startOffset;

    // Harmonic drawbars: [multiplier, relative amplitude]
    // Praise uses bright soaring cathedral mixture pipes; dark uses heavy 16' Gothic bass pedals.
    const ranks: [number, number][] = dark
      ? tier === 0
        ? [[1, 0.85], [2, 0.22]]
        : tier === 1
          ? [[1, 0.8], [2, 0.32], [3, 0.08]]
          : tier === 2
            ? [[0.5, 0.42], [1, 0.75], [2, 0.34], [3, 0.12]]
            : tier === 3
              ? [[0.5, 0.52], [1, 0.72], [2, 0.36], [3, 0.15], [4, 0.09]]
              : [[0.5, 0.62], [1, 0.7], [1.5, 0.14], [2, 0.38], [3, 0.16], [4, 0.11]]
      : tier === 0
        ? [[1, 0.82], [2, 0.36]]
        : tier === 1
          ? [[1, 0.76], [2, 0.42], [3, 0.14]]
          : tier === 2
            ? [[1, 0.72], [2, 0.46], [3, 0.18], [4, 0.1]]
            : tier === 3
              ? [[0.5, 0.22], [1, 0.72], [2, 0.48], [3, 0.22], [4, 0.14]]
              : [[0.5, 0.28], [1, 0.7], [1.5, 0.12], [2, 0.5], [3, 0.24], [4, 0.16]];

    const bus = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(dark ? 1150 : 3800 + tier * 550, t0);

    const attack = dark ? 0.11 : 0.045;
    bus.gain.setValueAtTime(0.0001, t0);
    bus.gain.linearRampToValueAtTime(vol, t0 + attack);
    bus.gain.setValueAtTime(vol * 0.92, t0 + Math.max(attack + 0.05, dur * 0.68));
    bus.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    bus.connect(filter);
    filter.connect(this.dry);
    filter.connect(this.wet);

    for (const [mult, amp] of ranks) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      // Tiny detune warmth between pipes
      const f = freq * mult * (1 + (Math.random() - 0.5) * 0.0025);
      osc.frequency.setValueAtTime(f, t0);
      g.gain.value = amp / ranks.length;
      osc.connect(g);
      g.connect(bus);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    }
  }

  /**
   * Authentic bronze church bell / tubular chime using metallic overtone ratios (1, 2, 2.76, 4.07).
   */
  private churchBell(freq: number, startOffset = 0, dur = 1.6, vol = 0.16, dark = false) {
    const ctx = this.ensureGraph();
    if (!ctx || !this.dry || !this.wet) return;
    const t0 = ctx.currentTime + startOffset;

    const partials: [number, number, number][] = dark
      ? [
          [0.5, 0.55, 1.0], // deep hum tone
          [1.0, 0.8, 0.85], // strike fundamental
          [1.189, 0.35, 0.65], // minor 3rd bell tierce (classic gothic church bell!)
          [2.0, 0.25, 0.45],
          [2.76, 0.12, 0.28],
        ]
      : [
          [1.0, 0.85, 1.0],
          [2.0, 0.4, 0.65],
          [2.756, 0.16, 0.38],
          [4.07, 0.08, 0.22],
        ];

    for (const [ratio, amp, decayScale] of partials) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * ratio, t0);
      const pDur = dur * decayScale;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol * amp * 0.45, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + pDur);
      osc.connect(g);
      g.connect(this.dry);
      g.connect(this.wet);
      osc.start(t0);
      osc.stop(t0 + pDur + 0.04);
    }
  }

  /** Optional subtle wooden pew knock on Preach click (OFF by default; configurable in Audio Settings). */
  tap(booming = false) {
    if (!this.prefs.clicks) return;
    const ctx = this.ensureGraph();
    if (!ctx || !this.dry) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(booming ? 220 : 145, t0);
    osc.frequency.exponentialRampToValueAtTime(62, t0 + 0.032);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(booming ? 0.05 : 0.035, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.035);
    osc.connect(g);
    g.connect(this.dry);
    osc.start(t0);
    osc.stop(t0 + 0.04);
  }

  private loadCashSample(ctx: AudioContext, id: SampleId): Promise<void> {
    if (this.cashCache.has(id)) return Promise.resolve();
    const existing = this.cashLoading.get(id);
    if (existing) return existing;
    const file = SAMPLE_FILES[id] ?? SAMPLE_FILES.short;
    const base = typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL ? import.meta.env.BASE_URL : '/';
    const p = fetch(`${base}${file}`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((ab) => ctx.decodeAudioData(ab))
      .then((buf) => {
        // Trim leading silence so the coin sound triggers immediately on click.
        const ch = buf.getChannelData(0);
        let first = 0;
        for (let i = 0; i < ch.length; i++) {
          if (Math.abs(ch[i]) > 0.015) {
            first = Math.max(0, i - Math.floor(buf.sampleRate * 0.008));
            break;
          }
        }
        this.cashCache.set(id, { buf, offset: first / buf.sampleRate });
      })
      .catch(() => {
        this.cashLoading.delete(id);
      });
    this.cashLoading.set(id, p);
    return p;
  }

  /** Crisp recorded coin / money sound for buying and spending actions. */
  buy(forceId?: BuySoundId) {
    if (!forceId && !this.prefs.bells) return;
    const ctx = this.ensureGraph();
    if (!ctx || !this.master) return;
    const id = forceId ?? this.prefs.buySound;
    const cached = this.cashCache.get(id);
    if (!cached) {
      void this.loadCashSample(ctx, id).then(() => {
        const hit = this.cashCache.get(id);
        if (hit && !this.prefs.muted && (forceId || this.prefs.bells)) this.playCashBuffer(ctx, hit.buf, hit.offset);
      });
      return;
    }
    this.playCashBuffer(ctx, cached.buf, cached.offset);
  }

  private playCashBuffer(ctx: AudioContext, buf: AudioBuffer, offset: number) {
    if (!this.master) return;
    const t0 = ctx.currentTime;
    // Gently fade out any previous coin tail on rapid consecutive buys.
    if (this.activeCash) {
      try {
        this.activeCash.gain.gain.cancelScheduledValues(t0);
        this.activeCash.gain.gain.setTargetAtTime(0.0001, t0, 0.018);
        this.activeCash.src.stop(t0 + 0.08);
      } catch {
        // already ended
      }
      this.activeCash = null;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = 0.98 + Math.random() * 0.05;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.42, t0);
    src.connect(g);
    g.connect(this.master);
    this.activeCash = { src, gain: g };
    src.onended = () => {
      if (this.activeCash?.src === src) this.activeCash = null;
    };
    src.start(t0, offset);
  }

  /** Melodic coin-chime sample when catching a flying Dove or Elite Drone (scales with payout tier). */
  plate(tier: 'small' | 'mid' | 'big' | 'huge' | 'jackpot' = 'mid') {
    if (!this.prefs.bells) return;
    const ctx = this.ensureGraph();
    if (!ctx || !this.master) return;
    const rate = tier === 'jackpot' ? 1.14 : tier === 'huge' ? 1.09 : tier === 'big' ? 1.04 : 0.98;
    const vol = tier === 'jackpot' || tier === 'huge' ? 0.56 : 0.44;
    const play = (buf: AudioBuffer, offset: number) => {
      if (!this.master) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, ctx.currentTime);
      src.connect(g);
      g.connect(this.master);
      src.start(ctx.currentTime, offset);
      if (tier === 'jackpot' || tier === 'huge') {
        this.churchBell(783.99, 0.14, 1.3, 0.1);
        this.churchBell(1046.5, 0.28, 1.5, 0.11);
      }
    };
    const cached = this.cashCache.get('chime');
    if (cached) {
      play(cached.buf, cached.offset);
    } else {
      void this.loadCashSample(ctx, 'chime').then(() => {
        const hit = this.cashCache.get('chime');
        if (hit && this.prefs.bells && !this.prefs.muted) play(hit.buf, hit.offset);
      });
    }
  }

  /** Bright three-bell carillon peel on VIP or Elite Drone catch. */
  vip() {
    if (!this.prefs.bells) return;
    this.churchBell(523.25, 0, 0.7, 0.12);
    this.churchBell(659.25, 0.09, 0.75, 0.12);
    this.churchBell(783.99, 0.18, 1.0, 0.14);
  }

  /** Realistic brief lapel-mic ring + low thump when tapping during Hot Mic. */
  hotmic() {
    if (!this.prefs.bells) return;
    const ctx = this.ensureGraph();
    if (!ctx || !this.dry || !this.wet) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1680, t0);
    osc.frequency.linearRampToValueAtTime(1820, t0 + 0.24);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.055, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.26);
    osc.connect(g);
    g.connect(this.dry);
    g.connect(this.wet);
    osc.start(t0);
    osc.stop(t0 + 0.28);
  }

  /** Heavy muted bronze thud when interrupting a Moment of Silence. */
  silenceBroken() {
    if (!this.prefs.bells) return;
    this.churchBell(146.83, 0, 0.75, 0.18, true);
  }

  /** Peaceful distant steeple bell when you hold the Moment of Silence. */
  silenceReward() {
    if (!this.prefs.bells) return;
    this.churchBell(523.25, 0, 1.5, 0.13);
    this.churchBell(659.25, 0.22, 1.6, 0.11);
  }

  /** Play a bright angelic choir/harp shimmer note (crisp upper brightness, clearly distinct from dark organ). */
  private angelNote(freq: number, startOffset: number, dur: number, vol: number) {
    const ctx = this.ensureGraph();
    if (!ctx || !this.dry || !this.wet) return;
    const t0 = ctx.currentTime + startOffset;
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, t0);
    bus.gain.linearRampToValueAtTime(vol, t0 + 0.03);
    bus.gain.setValueAtTime(vol * 0.85, t0 + Math.max(0.08, dur * 0.55));
    bus.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    bus.connect(this.dry);
    bus.connect(this.wet);

    // Pair of gently detuned bright triangle + sine voices for a soaring choir-brass sheen
    for (const [type, mult, detune, gain] of [
      ['triangle', 1, -4, 0.45],
      ['triangle', 1, 4, 0.45],
      ['sine', 2, 0, 0.35],
    ] as const) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq * mult, t0);
      osc.detune.setValueAtTime(detune, t0);
      g.gain.value = gain;
      osc.connect(g);
      g.connect(bus);
      osc.start(t0);
      osc.stop(t0 + dur + 0.04);
    }
  }

  /** Play a full pipe-organ chord at a given offset. */
  private chord(notes: number[], offset: number, dur: number, vol: number, tier: number, dark: boolean) {
    for (const f of notes) this.pipeNote(f, offset, dur, vol, tier, dark);
  }

  /** Play an upbeat rising radiant praise chord (organ + angelic sheen). */
  private praiseChord(notes: number[], offset: number, dur: number, vol: number, tier: number) {
    notes.forEach((f, i) => {
      // Tiny upward roll (18ms per voice) makes praise feel buoyant and majestic instead of heavy block chords.
      const stagger = offset + i * 0.018;
      this.pipeNote(f, stagger, dur, vol, tier, false);
      if (i >= notes.length - 2) this.angelNote(f, stagger, dur * 0.95, vol * 0.55);
    });
  }

  /** Uplifting grand high-octave 4-chord cathedral fanfare + sparkling carillon peal for a Soul Boom. */
  boom() {
    if (this.prefs.organ) {
      // Buoyant, soaring ALL-MAJOR gospel fanfare: C5 -> F5 -> G5 -> GRAND C6!
      this.praiseChord([261.63, 523.25, 659.25, 783.99], 0.0, 0.55, 0.072, 3);
      this.praiseChord([349.23, 523.25, 698.46, 880.0], 0.36, 0.55, 0.076, 3);
      this.praiseChord([392.0, 587.33, 783.99, 987.77], 0.72, 0.58, 0.08, 3);
      this.praiseChord([261.63, 523.25, 659.25, 783.99, 1046.5], 1.12, 2.0, 0.09, 4);
    }
    if (this.prefs.bells) {
      [783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => this.churchBell(f, 1.12 + i * 0.14, 1.5, 0.095));
    }
  }

  /** Joyful carillon peel when you set a new Soul Boom PB or catch an Elite Drone. */
  newPb() {
    if (!this.prefs.bells) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.churchBell(f, i * 0.09, 1.1, 0.11));
  }

  /** Ominous 3-chord gothic cathedral progression + deep bells for scandals & exodus. */
  scandal() {
    if (this.prefs.organ) {
      // Dark cathedral drama: Dm -> E°7 tension -> heavy Dm
      this.chord([73.42, 146.83, 174.61, 220.0], 0.0, 0.92, 0.09, 2, true);
      this.chord([82.41, 155.56, 207.65, 246.94], 0.82, 0.95, 0.09, 2, true);
      this.chord([73.42, 146.83, 174.61, 220.0, 293.66], 1.68, 1.65, 0.095, 3, true);
    }
    if (this.prefs.bells) {
      this.churchBell(146.83, 0.02, 1.8, 0.18, true);
      this.churchBell(138.59, 0.86, 1.7, 0.16, true);
      this.churchBell(110.0, 1.72, 2.2, 0.2, true);
    }
  }

  /** Radiant high-octave 3-chord sunlit hymn progression + bright sanctuary chimes for blessings. */
  blessing() {
    if (this.prefs.organ) {
      // Sunlit rising ALL-MAJOR praise cadence: F5 -> G5 -> soaring C6
      this.praiseChord([349.23, 523.25, 698.46, 880.0], 0.0, 0.56, 0.065, 2);
      this.praiseChord([392.0, 587.33, 783.99, 987.77], 0.4, 0.58, 0.07, 2);
      this.praiseChord([261.63, 523.25, 659.25, 783.99, 1046.5], 0.84, 1.85, 0.08, 3);
    }
    if (this.prefs.bells) {
      [783.99, 1046.5, 1318.5].forEach((f, i) => this.churchBell(f, 0.84 + i * 0.16, 1.4, 0.085));
    }
  }

  /** Joyful venue ribbon-cutting fanfare + warm sanctuary applause swell. */
  ribbonCut() {
    this.blessing();
    if (!this.prefs.bells) return;
    const ctx = this.ensureGraph();
    if (!ctx || !this.master) return;
    // Soft bandpass-filtered crowd cheer / applause swell (~1.4s)
    const dur = 1.45;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.06 * w) / 1.06;
      const env = Math.sin(Math.min(1, i / (len * 0.22)) * (Math.PI / 2)) * Math.pow(1 - i / len, 1.3);
      ch[i] = last * env * 2.8;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1350;
    bp.Q.value = 0.85;
    const g = ctx.createGain();
    g.gain.value = 0.22;
    src.connect(bp);
    bp.connect(g);
    g.connect(this.master);
    src.start(ctx.currentTime + 0.12);
  }

  /** Gentle sanctuary handbell for a new Pastor's Inbox letter. */
  inbox() {
    if (!this.prefs.bells) return;
    this.churchBell(783.99, 0, 0.75, 0.075);
  }

  /** Soft fluttering bell glint when a fast dove/drone enters the sky. */
  swoop(elite = false) {
    if (!this.prefs.bells) return;
    if (elite) {
      this.churchBell(1046.5, 0, 0.5, 0.085);
      this.churchBell(1318.5, 0.08, 0.55, 0.075);
    } else {
      this.churchBell(880, 0, 0.4, 0.055);
    }
  }

  /**
   * Churchy Sunday Reveal organ (unmistakable contrast between good vs. bad sermons):
   * - Good sermons (Hit / Fine) -> upbeat, soaring, high-octave ALL-MAJOR fanfare + angelic sheen + sparkling bells!
   * - Bad sermons (Flop) -> slow, heavy, low-octave D-minor Gothic lament + deep funeral bell toll!
   * - Stolen Hit -> bright praise starts, then gets hijacked by a sinister tritone toll!
   */
  organ(tier: number, quality: Quality, _tone: Tone = 'sincere', stolen = false) {
    if (!this.prefs.organ) return;
    const t = Math.max(0, Math.min(4, Math.floor(tier)));

    if (quality === 'flop') {
      // Bad sermon (Flop): slow, heavy 4-chord descending gothic lament (Dm -> C -> Bb -> dark A) + funeral bells
      this.chord([73.42, 146.83, 220.0, 293.66, 349.23], 0.0, 0.8, 0.08, t, true);
      this.chord([65.41, 130.81, 196.0, 261.63, 329.63], 0.7, 0.8, 0.078, t, true);
      this.chord([58.27, 116.54, 174.61, 233.08, 293.66], 1.4, 0.82, 0.08, t, true);
      this.chord([55.0, 110.0, 164.81, 220.0, 261.63], 2.12, 1.85, 0.09, t, true);
      if (this.prefs.bells) {
        this.churchBell(146.83, 0.04, 1.6, 0.16, true);
        this.churchBell(110.0, 2.15, 2.3, 0.2, true);
      }
      return;
    }

    if (quality === 'hit') {
      // Grand Good Sermon (HIT!): upbeat rising 4-chord ALL-MAJOR "Hallelujah!" fanfare (C5 -> F5 -> G5 -> GRAND C6!)
      this.praiseChord([261.63, 523.25, 659.25, 783.99], 0.0, 0.52, 0.068, t);
      this.praiseChord([349.23, 523.25, 698.46, 880.0], 0.36, 0.52, 0.072, t);
      this.praiseChord([392.0, 587.33, 783.99, 987.77], 0.72, 0.56, 0.076, t);
      this.praiseChord([261.63, 523.25, 659.25, 783.99, 1046.5], 1.12, 2.05, 0.088, Math.min(4, t + 1));
      if (this.prefs.bells) {
        this.churchBell(783.99, 1.14, 1.45, 0.095);
        this.churchBell(1046.5, 1.3, 1.55, 0.095);
        this.churchBell(1318.5, 1.46, 1.65, 0.095);
        this.churchBell(1567.98, 1.64, 1.75, 0.085);
      }
    } else {
      // Good Sermon (Fine): bright, buoyant 3-chord ALL-MAJOR sanctuary progression (C5 -> F5 -> radiant C6)
      this.praiseChord([261.63, 523.25, 659.25, 783.99], 0.0, 0.52, 0.064, t);
      this.praiseChord([349.23, 523.25, 698.46, 880.0], 0.4, 0.55, 0.068, t);
      this.praiseChord([261.63, 523.25, 659.25, 783.99, 1046.5], 0.84, 1.75, 0.078, t);
      if (this.prefs.bells) {
        this.churchBell(1046.5, 0.86, 1.45, 0.08);
        this.churchBell(1318.5, 1.04, 1.55, 0.075);
      }
    }

    // Adversary steals a hit: sinister low tritone bell crashes in right after the praise!
    if (stolen) {
      this.chord([73.42, 110.0, 155.56, 220.0], 1.85, 1.6, 0.095, t, true);
      if (this.prefs.bells) this.churchBell(138.59, 1.9, 2.2, 0.2, true);
    }
  }

  /** Urgent bronze warning toll when a loss countdown begins (foreclosure, takeover, empty room). */
  warning() {
    if (!this.prefs.bells) return;
    this.churchBell(196.0, 0, 1.1, 0.15, true);
    this.churchBell(164.81, 0.35, 1.2, 0.16, true);
    this.churchBell(146.83, 0.72, 1.6, 0.18, true);
  }

  /** Solemn 4-chord Requiem funeral march + tolling cathedral bells for an early Game Over. */
  gameOver() {
    if (this.prefs.organ) {
      // Slow Requiem cadence: Dm -> Bb -> Gm -> A7 -> deep Dm
      this.chord([73.42, 146.83, 174.61, 220.0], 0.0, 1.05, 0.088, 4, true);
      this.chord([58.27, 116.54, 174.61, 233.08], 0.92, 1.05, 0.085, 4, true);
      this.chord([98.0, 146.83, 196.0, 233.08], 1.84, 1.05, 0.085, 4, true);
      this.chord([110.0, 164.81, 220.0, 277.18], 2.76, 1.05, 0.088, 4, true);
      this.chord([73.42, 110.0, 146.83, 174.61, 220.0], 3.68, 2.2, 0.095, 4, true);
    }
    if (this.prefs.bells) {
      this.churchBell(146.83, 0.05, 2.0, 0.18, true);
      this.churchBell(116.54, 1.88, 2.0, 0.18, true);
      this.churchBell(110.0, 3.72, 2.9, 0.22, true);
    }
  }

  /** Play a quick preview chord when adjusting volume in the settings popover. */
  preview() {
    this.churchBell(523.25, 0, 0.9, 0.11);
  }
}

export const sound = new SoundEngine();
