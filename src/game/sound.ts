import type { EndingId, Quality, Tone } from './types';

const PREFS_KEY = 'non-prophet-audio';

export type BuySoundId = 'short' | 'clink';
type SampleId =
  | BuySoundId
  | 'chime'
  | 'clapSmall'
  | 'clapPolite'
  | 'clapOne'
  | 'clapArena'
  | 'cough'
  | 'cricket'
  | 'trombone'
  | 'scratch'
  | 'choirShine'
  | 'brassTriumph'
  | 'fanfareHorns'
  | 'guitarRiff';

export const BUY_SOUNDS: { id: BuySoundId; label: string; file: string }[] = [
  { id: 'short', label: 'Coins', file: 'audio/coins-short.mp3' },
  { id: 'clink', label: 'Clink', file: 'audio/coins-clink.mp3' },
];

const SAMPLE_FILES: Record<SampleId, string> = {
  short: 'audio/coins-short.mp3',
  clink: 'audio/coins-clink.mp3',
  chime: 'audio/coin-chime.mp3',
  clapSmall: 'audio/clap-small.mp3',
  clapPolite: 'audio/clap-polite.mp3',
  clapOne: 'audio/clap-one.mp3',
  clapArena: 'audio/clap-arena.mp3',
  cough: 'audio/cough.mp3',
  cricket: 'audio/cricket.mp3',
  trombone: 'audio/trombone.mp3',
  scratch: 'audio/scratch.mp3',
  choirShine: 'audio/choir-shine.mp3',
  brassTriumph: 'audio/brass-triumph.mp3',
  fanfareHorns: 'audio/fanfare-horns.mp3',
  guitarRiff: 'audio/guitar-riff.mp3',
};

const PRELOAD_SAMPLES: SampleId[] = [
  'chime',
  'clapSmall',
  'clapPolite',
  'clapArena',
  'clapOne',
  'cough',
  'cricket',
  'trombone',
  'scratch',
  'choirShine',
  'brassTriumph',
  'fanfareHorns',
  'guitarRiff',
];

export interface AudioPrefs {
  muted: boolean;
  volume: number; // 0..1
  clicks: boolean; // default OFF — rapid clicker tapping is quieter without per-click sound
  organ: boolean; // Sunday sermons, Soul Booms, musical stingers
  crowd: boolean; // Applause, cheering, awkward cough & crickets
  bells: boolean; // Steeple bells, coins, inbox, pulpit events
  buySound: BuySoundId;
}

const DEFAULT_PREFS: AudioPrefs = {
  muted: false,
  volume: 0.7,
  clicks: false,
  organ: true,
  crowd: true,
  bells: true,
  buySound: 'short',
};

interface SampleOpts {
  delay?: number;
  gain?: number;
  rate?: number;
  maxDur?: number;
  fadeOut?: number;
  wet?: number;
  trackAsSting?: boolean;
}

interface ActiveNode {
  src: AudioScheduledSourceNode;
  gain: GainNode;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private dry: GainNode | null = null;
  private wet: GainNode | null = null;
  private sampleCache = new Map<SampleId, { buf: AudioBuffer; offset: number }>();
  private sampleLoading = new Map<SampleId, Promise<void>>();
  private activeCash: ActiveNode | null = null;
  private activeStings = new Set<ActiveNode>();
  private activeCheers = new Set<ActiveNode>();
  private flopVariant = 0;
  prefs: AudioPrefs = { ...DEFAULT_PREFS };

  private lifecycleBound = false;

  constructor() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) {
        Object.assign(this.prefs, JSON.parse(raw));
        if (this.prefs.buySound !== 'short' && this.prefs.buySound !== 'clink') this.prefs.buySound = 'short';
        if (typeof this.prefs.crowd !== 'boolean') this.prefs.crowd = true;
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
      dry.gain.value = 0.8;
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
          lp = lp * 0.72 + white * 0.28;
          d[i] = lp * decay * 0.55;
        }
      }
      convolver.buffer = ir;

      const wet = ctx.createGain();
      wet.gain.value = 0.45;
      convolver.connect(wet);
      wet.connect(master);

      this.ctx = ctx;
      this.master = master;
      this.dry = dry;
      this.wet = convolver as unknown as GainNode;

      // Preload primary buy sound immediately, then gently warm up sermon/crowd clips in background
      void this.loadSample(ctx, this.prefs.buySound);
      for (const id of PRELOAD_SAMPLES) void this.loadSample(ctx, id);
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  private loadSample(ctx: AudioContext, id: SampleId): Promise<void> {
    if (this.sampleCache.has(id)) return Promise.resolve();
    const existing = this.sampleLoading.get(id);
    if (existing) return existing;
    const file = SAMPLE_FILES[id] ?? SAMPLE_FILES.short;
    const base = typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL ? import.meta.env.BASE_URL : '/';
    const p = fetch(`${base}${file}`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((ab) => ctx.decodeAudioData(ab))
      .then((buf) => {
        // Trim leading silence so cues trigger tightly on beat.
        const ch = buf.getChannelData(0);
        let first = 0;
        for (let i = 0; i < ch.length; i++) {
          if (Math.abs(ch[i]) > 0.012) {
            first = Math.max(0, i - Math.floor(buf.sampleRate * 0.008));
            break;
          }
        }
        this.sampleCache.set(id, { buf, offset: first / buf.sampleRate });
      })
      .catch(() => {
        this.sampleLoading.delete(id);
      });
    this.sampleLoading.set(id, p);
    return p;
  }

  /** Play a cached audio clip with optional delay, duration cap, smooth fade-out, and reverb send. */
  private playSample(id: SampleId, opts: SampleOpts = {}, isCheer = false): boolean {
    const ctx = this.ensureGraph();
    if (!ctx || !this.master) return false;
    const cached = this.sampleCache.get(id);
    if (!cached) {
      void this.loadSample(ctx, id);
      return false;
    }
    const t0 = ctx.currentTime + (opts.delay ?? 0);
    const rate = opts.rate ?? 1;
    const avail = Math.max(0.08, (cached.buf.duration - cached.offset) / rate);
    const playDur = opts.maxDur ? Math.min(avail, opts.maxDur) : avail;
    const fadeOut = Math.min(opts.fadeOut ?? 0.35, playDur * 0.55);
    const peak = opts.gain ?? 0.5;

    const src = ctx.createBufferSource();
    src.buffer = cached.buf;
    src.playbackRate.value = rate;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + Math.min(0.035, playDur * 0.15));
    const fadeStart = Math.max(t0 + 0.04, t0 + playDur - fadeOut);
    g.gain.setValueAtTime(peak, fadeStart);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + playDur);

    src.connect(g);
    g.connect(this.master);
    if (opts.wet && opts.wet > 0 && this.wet) {
      const ws = ctx.createGain();
      ws.gain.value = opts.wet;
      g.connect(ws);
      ws.connect(this.wet);
    }

    const entry: ActiveNode = { src, gain: g };
    if (opts.trackAsSting) this.activeStings.add(entry);
    if (isCheer) this.activeCheers.add(entry);

    src.onended = () => {
      this.activeStings.delete(entry);
      this.activeCheers.delete(entry);
    };

    src.start(t0, cached.offset, playDur * rate + 0.05);
    return true;
  }

  /** Smoothly fade out any playing crowd cheer (e.g., when Adversary hijacks a Hit with a record scratch!). */
  private cutCheers(atOffset = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + atOffset;
    for (const item of [...this.activeCheers]) {
      try {
        item.gain.gain.cancelScheduledValues(t);
        item.gain.gain.setValueAtTime(Math.max(0.001, item.gain.gain.value), t);
        item.gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
        item.src.stop(t + 0.08);
      } catch {
        // already stopped
      }
      this.activeCheers.delete(item);
    }
  }

  /** Register any scheduled oscillator or noise source so stopStings() silences it cleanly on switch. */
  private trackSting(src: AudioScheduledSourceNode, gain: GainNode) {
    const entry: ActiveNode = { src, gain };
    this.activeStings.add(entry);
    src.onended = () => {
      this.activeStings.delete(entry);
    };
  }

  /** Gently fade out long sermon applause/stingers when closing a reveal modal or switching previews. */
  stopStings() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const item of [...this.activeStings]) {
      try {
        item.gain.gain.cancelScheduledValues(t);
        item.gain.gain.setTargetAtTime(0.0001, t, 0.03);
        item.src.stop(t + 0.12);
      } catch {
        // already stopped
      }
      this.activeStings.delete(item);
      this.activeCheers.delete(item);
    }
  }

  // ---- Synthesized Pipes & Bells (layered with real samples!) ----

  private pipeNote(freq: number, startOffset: number, dur: number, vol: number, tier: number, dark = false) {
    const ctx = this.ensureGraph();
    if (!ctx || !this.dry || !this.wet) return;
    const t0 = ctx.currentTime + startOffset;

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
      const f = freq * mult * (1 + (Math.random() - 0.5) * 0.0025);
      osc.frequency.setValueAtTime(f, t0);
      g.gain.value = amp / ranks.length;
      osc.connect(g);
      g.connect(bus);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
      this.trackSting(osc, bus);
    }
  }

  private churchBell(freq: number, startOffset = 0, dur = 1.6, vol = 0.16, dark = false) {
    const ctx = this.ensureGraph();
    if (!ctx || !this.dry || !this.wet) return;
    const t0 = ctx.currentTime + startOffset;

    const partials: [number, number, number][] = dark
      ? [
          [0.5, 0.55, 1.0],
          [1.0, 0.8, 0.85],
          [1.189, 0.35, 0.65],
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
      this.trackSting(osc, g);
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

  /** Crisp recorded coin / money sound for buying and spending actions. */
  buy(forceId?: BuySoundId) {
    if (!forceId && !this.prefs.bells) return;
    const ctx = this.ensureGraph();
    if (!ctx || !this.master) return;
    const id = forceId ?? this.prefs.buySound;
    const cached = this.sampleCache.get(id);
    if (!cached) {
      void this.loadSample(ctx, id).then(() => {
        const hit = this.sampleCache.get(id);
        if (hit && !this.prefs.muted && (forceId || this.prefs.bells)) this.playCashBuffer(ctx, hit.buf, hit.offset);
      });
      return;
    }
    this.playCashBuffer(ctx, cached.buf, cached.offset);
  }

  private playCashBuffer(ctx: AudioContext, buf: AudioBuffer, offset: number) {
    if (!this.master) return;
    const t0 = ctx.currentTime;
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

  /** Melodic coin-chime sample when catching a flying Dove or Elite Drone. */
  plate(tier: 'small' | 'mid' | 'big' | 'huge' | 'jackpot' = 'mid') {
    if (!this.prefs.bells) return;
    const ctx = this.ensureGraph();
    if (!ctx || !this.master) return;
    const rate = tier === 'jackpot' ? 1.14 : tier === 'huge' ? 1.09 : tier === 'big' ? 1.04 : 0.98;
    const vol = tier === 'jackpot' || tier === 'huge' ? 0.56 : 0.44;
    if (!this.playSample('chime', { gain: vol, rate })) {
      void this.loadSample(ctx, 'chime').then(() => {
        if (this.prefs.bells && !this.prefs.muted) this.playSample('chime', { gain: vol, rate });
      });
    }
    if (tier === 'jackpot' || tier === 'huge') {
      this.churchBell(783.99, 0.14, 1.3, 0.1);
      this.churchBell(1046.5, 0.28, 1.5, 0.11);
    }
  }

  /** Bright three-bell carillon peel on VIP or Elite Drone catch. */
  vip() {
    if (!this.prefs.bells) return;
    this.churchBell(523.25, 0, 0.7, 0.12);
    this.churchBell(659.25, 0.09, 0.75, 0.12);
    this.churchBell(783.99, 0.18, 1.0, 0.14);
  }

  /** Escalating ascending pitch chime as Fervor climbs through x1.5 -> x2 -> x3 -> x4 -> x5! */
  fervorUp(mult: number) {
    if (!this.prefs.bells) return;
    if (mult >= 5) {
      // Euphoric max-tier ×5 crescendo (E6 -> G6 -> soaring C7 + radiant shimmer!)
      this.churchBell(1318.5, 0, 0.55, 0.085);
      this.churchBell(1567.98, 0.055, 0.65, 0.095);
      this.churchBell(2093.0, 0.11, 0.95, 0.105);
      if (this.prefs.organ) {
        this.praiseChord([523.25, 659.25, 783.99, 1046.5], 0.06, 0.75, 0.055, 3);
      }
    } else if (mult >= 4) {
      // Radiant ×4 climb (C6 -> E6 -> G6)
      this.churchBell(1046.5, 0, 0.5, 0.085);
      this.churchBell(1318.5, 0.06, 0.6, 0.09);
      this.churchBell(1567.98, 0.12, 0.75, 0.09);
    } else if (mult >= 3) {
      // Soaring ×3 climb (G5 -> B5 -> C6)
      this.churchBell(783.99, 0, 0.48, 0.08);
      this.churchBell(987.77, 0.06, 0.58, 0.085);
      this.churchBell(1046.5, 0.12, 0.7, 0.085);
    } else if (mult >= 2) {
      // Upbeat ×2 climb (E5 -> G5)
      this.churchBell(659.25, 0, 0.45, 0.075);
      this.churchBell(783.99, 0.065, 0.58, 0.08);
    } else {
      // Crisp ×1.5 spark (C5)
      this.churchBell(523.25, 0, 0.42, 0.065);
    }
  }

  /** Realistic brief lapel-mic ring when tapping during Hot Mic or breaking Live TV standby. */
  hotmic() {
    if (!this.prefs.bells) return;
    const ctx = this.ensureGraph();
    if (!ctx || !this.dry || !this.wet) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1680, t0);
    osc.frequency.linearRampToValueAtTime(1840, t0 + 0.24);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.055, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.26);
    osc.connect(g);
    g.connect(this.dry);
    g.connect(this.wet);
    osc.start(t0);
    osc.stop(t0 + 0.28);
  }

  /** Sharp ringing audio cue announcing a Mic Feedback event (tap once to smack it!). */
  micFeedbackStart() {
    if (!this.prefs.bells) return;
    const ctx = this.ensureGraph();
    if (!ctx || !this.dry || !this.wet) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2180, t0);
    osc.frequency.exponentialRampToValueAtTime(2480, t0 + 0.35);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.048, t0 + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
    osc.connect(g);
    g.connect(this.dry);
    g.connect(this.wet);
    osc.start(t0);
    osc.stop(t0 + 0.45);
  }

  /** Crisp damped mic thump + relief bell when smacking Mic Feedback cleanly! */
  micSmack() {
    if (!this.prefs.bells) return;
    const ctx = this.ensureGraph();
    if (!ctx || !this.dry) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(185, t0);
    osc.frequency.exponentialRampToValueAtTime(48, t0 + 0.08);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.24, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
    osc.connect(g);
    g.connect(this.dry);
    osc.start(t0);
    osc.stop(t0 + 0.13);
    this.churchBell(783.99, 0.08, 0.7, 0.09);
  }

  /** Short crowd burst when a Standing Ovation starts or succeeds! */
  ovationCheer(tier = 1) {
    if (this.prefs.crowd) {
      const clip: SampleId = tier >= 2 ? 'clapArena' : 'clapSmall';
      this.playSample(clip, { gain: 0.42, maxDur: 2.3, fadeOut: 0.65, wet: 0.18, trackAsSting: true }, true);
    }
    if (this.prefs.bells) {
      this.churchBell(659.25, 0, 0.6, 0.08);
      this.churchBell(1046.5, 0.1, 0.85, 0.095);
    }
  }

  /** Broadcast studio cue: red standby pip -> crisp green ON AIR chime. */
  onAirCue(live: boolean) {
    if (!this.prefs.bells) return;
    const ctx = this.ensureGraph();
    if (!ctx || !this.dry) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(live ? 1046.5 : 523.25, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(live ? 0.11 : 0.065, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + (live ? 0.32 : 0.14));
    osc.connect(g);
    g.connect(this.dry);
    osc.start(t0);
    osc.stop(t0 + (live ? 0.35 : 0.16));
    if (live) this.churchBell(1318.5, 0.05, 0.65, 0.09);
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

  private chord(notes: number[], offset: number, dur: number, vol: number, tier: number, dark: boolean) {
    for (const f of notes) this.pipeNote(f, offset, dur, vol, tier, dark);
  }

  private praiseChord(notes: number[], offset: number, dur: number, vol: number, tier: number) {
    notes.forEach((f, i) => {
      const stagger = offset + i * 0.018;
      this.pipeNote(f, stagger, dur, vol, tier, false);
      if (i >= notes.length - 2) this.angelNote(f, stagger, dur * 0.95, vol * 0.55);
    });
  }

  /** Uplifting grand cathedral fanfare + real cheering crowd burst for a Soul Boom. */
  boom(tier = 2) {
    if (this.prefs.organ) {
      const played = this.playSample('brassTriumph', { gain: 0.42, maxDur: 3.1, fadeOut: 0.7, wet: 0.22, trackAsSting: true });
      if (!played) {
        this.praiseChord([261.63, 523.25, 659.25, 783.99], 0.0, 0.55, 0.072, 3);
        this.praiseChord([349.23, 523.25, 698.46, 880.0], 0.36, 0.55, 0.076, 3);
        this.praiseChord([392.0, 587.33, 783.99, 987.77], 0.72, 0.58, 0.08, 3);
      }
      this.praiseChord([261.63, 523.25, 659.25, 783.99, 1046.5], played ? 0.55 : 1.12, 1.9, 0.078, 4);
    }
    if (this.prefs.crowd) {
      const clip: SampleId = tier >= 2 ? 'clapArena' : 'clapSmall';
      this.playSample(clip, { delay: 0.2, gain: 0.5, maxDur: 5.0, fadeOut: 1.3, wet: 0.16, trackAsSting: true }, true);
    }
    if (this.prefs.bells) {
      [783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => this.churchBell(f, 0.95 + i * 0.14, 1.5, 0.09));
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

  /** Radiant sunlit progression + bright chimes for blessings and milestones. */
  blessing() {
    if (this.prefs.organ) {
      const played = this.playSample('choirShine', { gain: 0.36, maxDur: 2.8, fadeOut: 0.7, wet: 0.2, trackAsSting: true });
      this.praiseChord([349.23, 523.25, 698.46, 880.0], 0.0, 0.56, played ? 0.045 : 0.065, 2);
      this.praiseChord([392.0, 587.33, 783.99, 987.77], 0.4, 0.58, played ? 0.05 : 0.07, 2);
      this.praiseChord([261.63, 523.25, 659.25, 783.99, 1046.5], 0.84, 1.75, 0.072, 3);
    }
    if (this.prefs.bells) {
      [783.99, 1046.5, 1318.5].forEach((f, i) => this.churchBell(f, 0.84 + i * 0.16, 1.4, 0.085));
    }
  }

  /** Joyful venue ribbon-cutting fanfare + real venue-scaled crowd applause! */
  ribbonCut(tier = 1) {
    if (this.prefs.organ) {
      const played = this.playSample('fanfareHorns', { gain: 0.45, maxDur: 3.1, fadeOut: 0.55, wet: 0.22, trackAsSting: true });
      if (!played) this.blessing();
      else this.praiseChord([261.63, 523.25, 659.25, 783.99, 1046.5], 0.85, 1.8, 0.072, Math.min(4, tier + 1));
    }
    if (this.prefs.crowd) {
      const clip: SampleId = tier >= 2 ? 'clapArena' : 'clapSmall';
      this.playSample(clip, { delay: 0.22, gain: 0.54, maxDur: 5.8, fadeOut: 1.4, wet: 0.18, trackAsSting: true }, true);
    }
    if (this.prefs.bells) {
      [783.99, 1046.5, 1318.5].forEach((f, i) => this.churchBell(f, 0.9 + i * 0.14, 1.35, 0.085));
    }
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
   * Sermon Reveal audio: combines per-tone musical stingers + real venue-scaled crowd reactions!
   * - HIT: Distinct musical stinger per tone (Sincere choir, Fire triumphant brass, Prosperity fanfare+coins,
   *        Hip guitar riff) + venue-scaled cheering crowd (small room clap -> arena roar).
   * - FINE: Warm 3-chord sanctuary lift + polite applause (or a single awkward clap in the Strip Mall!).
   * - FLOP: Rotates between comedic & dark reveals — awkward throat-clear + crickets, sad trombone + cough,
   *        or heavy gothic lament + single lonely clap!
   * - STOLEN HIT: Starts the celebratory cheer, then a vinyl record scratch cuts the crowd dead into a sinister toll!
   */
  organ(tier: number, quality: Quality, tone: Tone = 'sincere', stolen = false) {
    if (!this.prefs.organ && !this.prefs.crowd) return;
    this.stopStings();
    const t = Math.max(0, Math.min(4, Math.floor(tier)));

    if (quality === 'flop') {
      const variant = this.flopVariant++ % 3;
      if (variant === 0 && this.prefs.crowd) {
        // Comedy gold: awkward throat-clear + two soft, brief distant crickets over a faint hollow hum
        const playedCough = this.playSample('cough', { delay: 0.14, gain: 0.52, wet: 0.25, trackAsSting: true });
        this.playSample('cricket', { delay: 0.85, gain: 0.14, maxDur: 0.36, fadeOut: 0.14, wet: 0.14, trackAsSting: true });
        this.playSample('cricket', { delay: 1.55, gain: 0.11, maxDur: 0.36, fadeOut: 0.15, wet: 0.14, trackAsSting: true });
        if (this.prefs.organ) {
          this.chord([73.42, 146.83, 174.61], 0.0, playedCough ? 1.4 : 2.2, 0.05, t, true);
        }
        return;
      }

      if (variant === 1 && (this.prefs.organ || this.prefs.crowd)) {
        // Sad trombone fail + lonely throat clear + soft dark bell
        const playedTrom = this.prefs.organ && this.playSample('trombone', { delay: 0.04, gain: 0.44, maxDur: 2.2, fadeOut: 0.35, wet: 0.22, trackAsSting: true });
        if (this.prefs.crowd) {
          this.playSample('cough', { delay: 1.55, gain: 0.5, wet: 0.24, trackAsSting: true });
          this.playSample('cricket', { delay: 2.35, gain: 0.11, maxDur: 0.34, fadeOut: 0.14, wet: 0.14, trackAsSting: true });
        }
        if (this.prefs.organ && !playedTrom) {
          this.chord([73.42, 146.83, 174.61, 220.0], 0.0, 1.1, 0.08, t, true);
          this.chord([55.0, 110.0, 164.81, 220.0], 1.0, 1.6, 0.085, t, true);
        }
        if (this.prefs.bells) this.churchBell(110.0, 1.85, 1.9, 0.14, true);
        return;
      }

      // Classic heavy gothic minor organ lament + single awkward slow clap
      if (this.prefs.organ) {
        this.chord([73.42, 146.83, 220.0, 293.66, 349.23], 0.0, 0.72, 0.075, t, true);
        this.chord([65.41, 130.81, 196.0, 261.63, 329.63], 0.62, 0.72, 0.072, t, true);
        this.chord([58.27, 116.54, 174.61, 233.08, 293.66], 1.24, 0.75, 0.075, t, true);
        this.chord([55.0, 110.0, 164.81, 220.0, 261.63], 1.9, 1.65, 0.085, t, true);
      }
      if (this.prefs.crowd) {
        this.playSample('clapOne', { delay: 1.45, gain: 0.52, maxDur: 2.4, fadeOut: 0.4, wet: 0.26, trackAsSting: true });
        this.playSample('cough', { delay: 3.25, gain: 0.48, wet: 0.28, trackAsSting: true });
      }
      if (this.prefs.bells) {
        this.churchBell(146.83, 0.04, 1.4, 0.14, true);
        this.churchBell(110.0, 1.95, 2.0, 0.18, true);
      }
      return;
    }

    if (quality === 'hit') {
      // Per-tone musical personality!
      if (this.prefs.organ) {
        if (tone === 'sincere') {
          // Warm swelling choir + glowing high-octave sanctuary chord
          this.playSample('choirShine', { gain: 0.44, maxDur: 3.4, fadeOut: 0.75, wet: 0.24, trackAsSting: true });
          this.praiseChord([261.63, 523.25, 659.25, 783.99], 0.0, 0.65, 0.055, t);
          this.praiseChord([349.23, 523.25, 698.46, 880.0], 0.48, 0.65, 0.058, t);
          this.praiseChord([261.63, 523.25, 659.25, 783.99, 1046.5], 0.98, 2.0, 0.072, Math.min(4, t + 1));
        } else if (tone === 'fear') {
          // Fire & brimstone: thunderous triumphant brass horns + powerhouse gospel organ hit
          const played = this.playSample('brassTriumph', { gain: 0.48, maxDur: 3.3, fadeOut: 0.65, wet: 0.22, trackAsSting: true });
          this.praiseChord([130.81, 261.63, 523.25, 659.25, 783.99], 0.0, 0.6, played ? 0.055 : 0.075, Math.min(4, t + 1));
          this.praiseChord([130.81, 261.63, 523.25, 659.25, 783.99, 1046.5], 0.85, 2.0, 0.078, Math.min(4, t + 1));
        } else if (tone === 'grift') {
          // Prosperity / Love Gift: flashy broadcast horns + golden coin shimmer!
          const played = this.playSample('fanfareHorns', { gain: 0.48, maxDur: 3.0, fadeOut: 0.55, wet: 0.2, trackAsSting: true });
          if (this.prefs.bells) this.playSample('chime', { delay: 0.35, gain: 0.42, rate: 1.08, trackAsSting: true });
          if (!played) {
            this.praiseChord([261.63, 523.25, 659.25, 783.99], 0.0, 0.5, 0.068, t);
            this.praiseChord([392.0, 587.33, 783.99, 987.77], 0.42, 0.52, 0.072, t);
          }
          this.praiseChord([261.63, 523.25, 659.25, 783.99, 1046.5], 0.9, 1.85, 0.072, Math.min(4, t + 1));
        } else {
          // Spectacle ('show') or Off-the-Cuff ('wild'): punchy guitar riff + upbeat contemporary organ lift
          const played = this.playSample('guitarRiff', { gain: 0.52, wet: 0.16, trackAsSting: true });
          this.praiseChord([261.63, 523.25, 659.25, 783.99], played ? 0.45 : 0.0, 0.55, 0.058, t);
          this.praiseChord([392.0, 587.33, 783.99, 987.77], played ? 0.85 : 0.4, 0.55, 0.062, t);
          this.praiseChord([261.63, 523.25, 659.25, 783.99, 1046.5], played ? 1.25 : 0.85, 1.75, 0.07, Math.min(4, t + 1));
        }
      }

      // Venue-scaled cheering crowd reaction!
      if (this.prefs.crowd) {
        const clip: SampleId = t >= 2 ? 'clapArena' : 'clapSmall';
        const gain = t === 0 ? 0.5 : t === 1 ? 0.54 : t === 2 ? 0.58 : 0.64;
        const maxDur = stolen ? 1.0 : t >= 2 ? 7.2 : 6.2;
        this.playSample(
          clip,
          { delay: 0.2, gain, maxDur, fadeOut: stolen ? 0.12 : 1.5, wet: 0.16, trackAsSting: true },
          true,
        );
      }

      if (this.prefs.bells && !stolen) {
        this.churchBell(783.99, 1.05, 1.4, 0.085);
        this.churchBell(1046.5, 1.22, 1.5, 0.085);
        this.churchBell(1318.5, 1.38, 1.6, 0.08);
      }
    } else {
      // FINE Sermon: warm 3-chord cadence + modest applause (solo clap in Strip Mall, small group above)
      if (this.prefs.organ) {
        this.praiseChord([261.63, 523.25, 659.25, 783.99], 0.0, 0.48, 0.058, t);
        this.praiseChord([349.23, 523.25, 698.46, 880.0], 0.36, 0.5, 0.062, t);
        this.praiseChord([261.63, 523.25, 659.25, 783.99, 1046.5], 0.76, 1.55, 0.07, t);
      }
      if (this.prefs.crowd) {
        // Steady, real room applause (~5.5s, fades smoothly if you tap Carry on early!)
        const gain = t === 0 ? 0.44 : t >= 3 ? 0.52 : 0.48;
        this.playSample('clapPolite', { delay: 0.18, gain, maxDur: 5.5, fadeOut: 1.35, wet: 0.18, trackAsSting: true }, true);
      }
      if (this.prefs.bells) {
        this.churchBell(1046.5, 0.78, 1.3, 0.075);
      }
    }

    // Adversary steals a Hit: vinyl record scratch kills the cheering dead, followed by sinister tritone toll!
    if (stolen) {
      this.cutCheers(0.95);
      if (this.prefs.crowd || this.prefs.bells) {
        this.playSample('scratch', { delay: 0.96, gain: 0.56, trackAsSting: true });
      }
      if (this.prefs.organ) {
        this.chord([73.42, 110.0, 155.56, 220.0], 1.28, 1.65, 0.092, t, true);
      }
      if (this.prefs.bells) {
        this.churchBell(138.59, 1.32, 2.2, 0.2, true);
      }
    }
  }

  /** Urgent bronze warning toll when a loss countdown begins. */
  warning() {
    if (!this.prefs.bells) return;
    this.churchBell(196.0, 0, 1.1, 0.15, true);
    this.churchBell(164.81, 0.35, 1.2, 0.16, true);
    this.churchBell(146.83, 0.72, 1.6, 0.18, true);
  }

  /** Solemn Requiem funeral march + tolling cathedral bells for an early Game Over. */
  gameOver() {
    this.stopStings();
    if (this.prefs.organ) {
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

  /** Play a quick preview chime when adjusting volume in the settings popover. */
  preview() {
    this.churchBell(523.25, 0, 0.9, 0.11);
  }

  /** Crisp wood-and-ink rubber stamp thud for the Gatekeeper's "NOTED" audit stamp. */
  stamp() {
    if (!this.prefs.bells && !this.prefs.clicks) return;
    const ctx = this.ensureGraph();
    if (!ctx || !this.dry) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, t0);
    osc.frequency.exponentialRampToValueAtTime(48, t0 + 0.085);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.24, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
    osc.connect(g);
    g.connect(this.dry);
    osc.start(t0);
    osc.stop(t0 + 0.12);
  }

  /** Crisp game-show board tick as the "No Whammies!" highlight zips across tiles. */
  wheelTick(step = 0) {
    if (!this.prefs.bells) return;
    const ctx = this.ensureGraph();
    if (!ctx || !this.dry) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    const scale = [392, 440, 493.88, 523.25, 587.33, 659.25, 783.99];
    const freq = scale[step % scale.length];
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t0 + 0.045);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.085, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
    osc.connect(g);
    g.connect(this.dry);
    osc.start(t0);
    osc.stop(t0 + 0.06);
  }

  /** Game-show WHAMMY bust: vinyl record scratch + sad fail trombone + deep bell! */
  whammy() {
    this.stopStings();
    if (this.prefs.crowd || this.prefs.bells) {
      this.playSample('scratch', { delay: 0, gain: 0.62, trackAsSting: true });
    }
    if (this.prefs.organ) {
      this.playSample('trombone', { delay: 0.32, gain: 0.48, maxDur: 2.3, fadeOut: 0.35, wet: 0.22, trackAsSting: true });
      this.chord([73.42, 110.0, 155.56, 220.0], 0.35, 1.5, 0.085, 3, true);
    }
    if (this.prefs.bells) {
      this.churchBell(110.0, 0.38, 1.8, 0.16, true);
    }
  }

  /** Jackpot MIRACLE / Encore triumph: grand fanfare + full roaring arena + carillon! */
  miracle(tier = 2) {
    this.stopStings();
    if (this.prefs.organ) {
      this.playSample('brassTriumph', { gain: 0.52, maxDur: 3.6, fadeOut: 0.7, wet: 0.24, trackAsSting: true });
      this.praiseChord([261.63, 523.25, 659.25, 783.99, 1046.5], 0.45, 2.2, 0.082, 4);
    }
    if (this.prefs.crowd) {
      this.playSample(tier >= 1 ? 'clapArena' : 'clapSmall', { delay: 0.18, gain: 0.6, maxDur: 6.6, fadeOut: 1.4, wet: 0.16, trackAsSting: true }, true);
    }
    if (this.prefs.bells) {
      [783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => this.churchBell(f, 0.6 + i * 0.11, 1.5, 0.095));
    }
  }

  /** Warm plucked acoustic guitar chord strum (staggered string roll + woody filter decay). */
  private acousticStrum(freqs: number[], startOffset: number, dur: number, vol = 0.095) {
    const ctx = this.ensureGraph();
    if (!ctx || !this.dry || !this.wet) return;
    freqs.forEach((f, idx) => {
      const t0 = ctx.currentTime + startOffset + idx * 0.018;
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc2.type = 'triangle';
      osc.frequency.setValueAtTime(f, t0);
      osc2.frequency.setValueAtTime(f * 2, t0);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(Math.min(5200, f * 10), t0);
      flt.frequency.exponentialRampToValueAtTime(Math.max(420, f * 2.4), t0 + dur);
      flt.Q.value = 1.5;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol / Math.sqrt(freqs.length), t0 + 0.007);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(flt);
      osc2.connect(flt);
      flt.connect(g);
      g.connect(this.dry!);
      g.connect(this.wet!);
      osc.start(t0);
      osc2.start(t0);
      osc.stop(t0 + dur + 0.04);
      osc2.stop(t0 + dur + 0.04);
      this.trackSting(osc, g);
      this.trackSting(osc2, g);
    });
  }

  /** Gritty overdriven electric rock power-chord crunch (no choir, pure arena rock). */
  private powerChord(freqs: number[], startOffset: number, dur: number, vol = 0.11) {
    const ctx = this.ensureGraph();
    if (!ctx || !this.dry || !this.wet) return;
    const t0 = ctx.currentTime + startOffset;
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i * 2) / 256 - 1;
      curve[i] = Math.tanh(x * 4.5);
    }
    shaper.curve = curve;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, t0);
    lp.frequency.exponentialRampToValueAtTime(900, t0 + dur);
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, t0);
    bus.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    bus.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    shaper.connect(lp);
    lp.connect(bus);
    bus.connect(this.dry);
    bus.connect(this.wet);
    for (const f of freqs) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t0);
      osc.connect(shaper);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
      this.trackSting(osc, bus);
    }
  }

  /** Punchy rock snare crack or drum fill accent. */
  private snareHit(startOffset: number, vol = 0.13) {
    const ctx = this.ensureGraph();
    if (!ctx || !this.dry || !this.wet) return;
    const t0 = ctx.currentTime + startOffset;
    const len = Math.floor(ctx.sampleRate * 0.16);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1100;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.dry);
    g.connect(this.wet);
    src.start(t0);
    src.stop(t0 + 0.17);
    this.trackSting(src, g);
  }

  /** Deep pitch-dropping 808 sub-bass kick for modern dark-pop twist. */
  private kick808(startOffset: number, startHz = 128, endHz = 44, dur = 0.65, vol = 0.28) {
    const ctx = this.ensureGraph();
    if (!ctx || !this.dry) return;
    const t0 = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, t0);
    osc.frequency.exponentialRampToValueAtTime(endHz, t0 + 0.085);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.dry);
    osc.start(t0);
    osc.stop(t0 + dur + 0.04);
    this.trackSting(osc, g);
  }

  /** Crisp trap/pop hi-hat tick. */
  private hiHat(startOffset: number, vol = 0.045) {
    const ctx = this.ensureGraph();
    if (!ctx || !this.dry) return;
    const t0 = ctx.currentTime + startOffset;
    const len = Math.floor(ctx.sampleRate * 0.04);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.8);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.04);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.dry);
    src.start(t0);
    src.stop(t0 + 0.045);
    this.trackSting(src, g);
  }

  /** Clean synth pad / glassy pluck / sub-bass voice for modern pop stingers. */
  private synthTone(
    freq: number,
    startOffset: number,
    dur: number,
    vol: number,
    type: OscillatorType = 'triangle',
    cutoff = 3200,
    wetGain = 0.28
  ) {
    const ctx = this.ensureGraph();
    if (!ctx || !this.dry || !this.wet) return;
    const t0 = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    const wg = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(cutoff, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    wg.gain.value = wetGain;
    osc.connect(flt);
    flt.connect(g);
    g.connect(this.dry);
    g.connect(wg);
    wg.connect(this.wet);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
    this.trackSting(osc, g);
  }

  /** Crisp pop finger-snap / rhythmic backbeat. */
  private popSnap(startOffset: number, vol = 0.1) {
    const ctx = this.ensureGraph();
    if (!ctx || !this.dry || !this.wet) return;
    const t0 = ctx.currentTime + startOffset;
    const len = Math.floor(ctx.sampleRate * 0.06);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2300;
    bp.Q.value = 2.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.06);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.dry);
    g.connect(this.wet);
    src.start(t0);
    src.stop(t0 + 0.065);
    this.trackSting(src, g);
  }

  /**
   * Tenacious D "Tribute" Vibe Stinger (PURE ROCK — ZERO choir, ZERO church bells!):
   * Driving solo acoustic strums -> snare crack -> blazing electric guitar riff + power chord + stadium crowd!
   */
  tributeStinger(tier = 2) {
    this.stopStings();
    if (this.prefs.organ) {
      // Fast, punchy acoustic rock-ballad strums (Am -> G -> F -> E)
      this.acousticStrum([110.0, 164.81, 220.0, 261.63, 329.63], 0.0, 0.36, 0.15);
      this.acousticStrum([98.0, 146.83, 196.0, 246.94, 293.66], 0.3, 0.34, 0.14);
      this.acousticStrum([87.31, 130.81, 174.61, 220.0, 261.63], 0.58, 0.32, 0.14);
      this.acousticStrum([82.41, 123.47, 164.81, 207.65, 246.94, 329.63], 0.86, 0.45, 0.16);
      // Rock drum fill into electric explosion!
      this.snareHit(1.16, 0.12);
      this.snareHit(1.3, 0.17);
      // Blazing distorted electric guitar + power-chord crunch!
      this.playSample('guitarRiff', { delay: 1.38, gain: 0.72, wet: 0.14, trackAsSting: true });
      this.powerChord([82.41, 123.47, 164.81], 1.38, 0.95, 0.12);
      this.playSample('guitarRiff', { delay: 2.34, gain: 0.58, rate: 1.12, wet: 0.16, trackAsSting: true });
      this.powerChord([110.0, 164.81, 220.0], 2.34, 1.35, 0.13);
    }
    if (this.prefs.crowd) {
      this.playSample(tier >= 1 ? 'clapArena' : 'clapSmall', { delay: 1.45, gain: 0.52, maxDur: 4.8, fadeOut: 1.4, wet: 0.14, trackAsSting: true }, true);
    }
  }

  /** Alias kept for sermon reveal calls. */
  tributeHit(tier = 2) {
    this.tributeStinger(tier);
  }

  /**
   * Taylor Swift "Patient Zero" Vibe Stinger (PURE MODERN SYNTH-POP -> DARK 808 DROP — ZERO choir, ZERO guitars, ZERO church bells!):
   * Bouncy glassy pop plucks + finger snaps -> vinyl glitch -> heavy 808 bass drop + moody dark pop synth + hi-hats!
   */
  patientZeroStinger(_tier = 2) {
    this.stopStings();
    if (this.prefs.organ) {
      // Phase 1: Bouncy bright modern pop synth-pluck hook (0.0s - 1.1s, ZERO choir!)
      const popPlucks: [number, number][] = [
        [523.25, 0.0],   // C5
        [783.99, 0.14],  // G5
        [880.0, 0.28],   // A5
        [1318.51, 0.44], // E6
        [1174.66, 0.62], // D6
        [987.77, 0.78],  // B5
        [1046.5, 0.94],  // C6
      ];
      for (const [f, t] of popPlucks) {
        this.synthTone(f, t, 0.34, 0.088, 'triangle', 5400, 0.25);
        this.synthTone(f * 2, t, 0.16, 0.032, 'sine', 7000, 0.35);
      }
      this.popSnap(0.28, 0.13);
      this.popSnap(0.78, 0.13);

      // Phase 2: DARK POP TWIST — "devil on his shoulder under his halo" (1.16s+)
      this.playSample('scratch', { delay: 1.12, gain: 0.26, maxDur: 0.18, fadeOut: 0.06, trackAsSting: true });
      // Heavy 808 sub-bass drops (A1 -> A1 -> F1 -> E1)
      this.kick808(1.24, 130, 55.0, 0.72, 0.32);
      this.kick808(1.92, 120, 55.0, 0.55, 0.28);
      this.kick808(2.44, 115, 43.65, 0.65, 0.3);
      this.kick808(3.04, 110, 41.2, 1.1, 0.32);
      // Slick minor dark-pop synth stabs + crisp trap hi-hats
      [220.0, 261.63, 329.63, 493.88].forEach((f) => this.synthTone(f, 1.26, 0.62, 0.056, 'sawtooth', 1050, 0.28));
      [174.61, 220.0, 261.63, 329.63].forEach((f) => this.synthTone(f, 2.46, 0.54, 0.056, 'sawtooth', 1000, 0.28));
      [164.81, 207.65, 246.94, 329.63].forEach((f) => this.synthTone(f, 3.06, 1.15, 0.062, 'sawtooth', 1150, 0.32));
      this.popSnap(1.58, 0.12);
      this.popSnap(2.18, 0.12);
      this.popSnap(2.76, 0.12);
      [1.42, 1.74, 2.04, 2.32, 2.6, 2.9, 3.22, 3.4].forEach((t) => this.hiHat(t, 0.048));
      // One sly glassy high pop sparkle floating right over the dark 808 finale!
      this.synthTone(1318.51, 3.16, 0.85, 0.065, 'sine', 6000, 0.45);
    }
  }

  /** Warm celestial choir + ascending cathedral organ + carillon bells (the ONLY stinger with choir & bells!). */
  celestialEnding() {
    this.stopStings();
    if (this.prefs.organ) {
      this.playSample('choirShine', { delay: 0.0, gain: 0.46, maxDur: 4.0, fadeOut: 1.2, wet: 0.36, trackAsSting: true });
      this.praiseChord([174.61, 349.23, 440.0, 523.25], 0.12, 1.15, 0.075, 4);
      this.praiseChord([196.0, 392.0, 493.88, 587.33], 1.15, 1.15, 0.078, 4);
      this.praiseChord([261.63, 523.25, 659.25, 783.99, 1046.5], 2.18, 2.5, 0.092, 4);
    }
    if (this.prefs.bells) {
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => this.churchBell(f, 2.25 + i * 0.16, 1.9, 0.09));
    }
  }

  /** Glitzy empire / showbiz brass fanfare + stadium roar (PURE BRASS — ZERO choir, ZERO organ!). */
  showbizEnding() {
    this.stopStings();
    if (this.prefs.organ) {
      this.playSample('fanfareHorns', { delay: 0.0, gain: 0.48, maxDur: 2.0, fadeOut: 0.4, wet: 0.2, trackAsSting: true });
      this.playSample('brassTriumph', { delay: 0.85, gain: 0.56, maxDur: 3.4, fadeOut: 0.8, wet: 0.24, trackAsSting: true });
    }
    if (this.prefs.crowd) {
      this.playSample('clapArena', { delay: 0.5, gain: 0.54, maxDur: 5.0, fadeOut: 1.4, wet: 0.15, trackAsSting: true }, true);
    }
  }

  /** Play the themed Gatekeeper Reckoning musical finale for any of the 19 endings. */
  endingStinger(ending: EndingId, tier = 3) {
    if (ending === 'headliner') return this.tributeStinger(tier);
    if (ending === 'patient_zero') return this.patientZeroStinger(tier);
    if (ending === 'realdeal' || ending === 'saint' || ending === 'neighborhood_miracle' || ending === 'redeemed') {
      return this.celestialEnding();
    }
    if (
      ending === 'mogul' ||
      ending === 'televangelist' ||
      ending === 'no_whammies' ||
      ending === 'left_at_peak' ||
      ending === 'one_person_revival' ||
      ending === 'comeback_kid'
    ) {
      return this.showbizEnding();
    }
    if (ending === 'mediocrity') {
      this.stopStings();
      if (this.prefs.organ) {
        this.praiseChord([261.63, 392.0, 523.25, 659.25], 0.0, 2.0, 0.07, 2);
      }
      if (this.prefs.crowd) {
        this.playSample('clapPolite', { delay: 0.35, gain: 0.35, maxDur: 4.0, fadeOut: 1.2, wet: 0.2, trackAsSting: true }, true);
      }
      return;
    }
    // Downfall & Dark Empire endings ('fraud', 'indicted', 'foreclosed', 'takeover', 'abandoned', 'overlord')
    this.gameOver();
  }
}

export const sound = new SoundEngine();
