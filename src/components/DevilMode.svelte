<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { cosmetics } from '../game/cosmetics.svelte';
  import { devil, devilDilemmaById, devilUpgradeCost } from '../game/devil.svelte';
  import { archetypeMeta, CONTRACT_YEARS, DEVIL_UPGRADES, EXODUS_STRIKES, type DevilUpgrade, type ExodusStrike } from '../game/devilContent';
  import { fmt, pct, whole } from '../game/format';
  import { shareImageCard, shareOrCopy } from '../game/share';
  import { renderDevilRoastCardPng } from '../game/shareCard';
  import { game } from '../game/state.svelte';
  import { tutorial } from '../game/tutorial.svelte';
  import { ui } from '../game/ui.svelte';

  let tab = $state<'shop' | 'feed'>('shop');
  let floats = $state<{ id: number; x: number; y: number; text: string }[]>([]);
  let scenePops = $state<{ id: number; x: number; y: number; text: string }[]>([]);
  let nextFloat = 0;
  let shared = $state(false);
  let roastCardState = $state<'idle' | 'busy' | 'shared' | 'saved'>('idle');
  let armed = $state(true);
  let hadModal = false;
  let fxCanvas = $state<HTMLCanvasElement | null>(null);
  let strikeFlash = 0;
  let whisperSurge = 0;
  let escalationBurst = 0;
  let stageShake = $state(false);
  let prevEscalation = 0;
  let shakeTimer: ReturnType<typeof setTimeout> | null = null;

  $effect(() => {
    const open = !!s.modal;
    const unprompted = open && !hadModal;
    hadModal = open;
    if (!open) return;
    if (!unprompted) {
      armed = true;
      return;
    }
    armed = false;
    const tm = setTimeout(() => (armed = true), 550);
    return () => clearTimeout(tm);
  });

  const activeTimers = new Set<ReturnType<typeof setTimeout>>();

  onDestroy(() => {
    if (shakeTimer) clearTimeout(shakeTimer);
    for (const tm of activeTimers) clearTimeout(tm);
    activeTimers.clear();
  });

  function spawnScenePop(x: number, y: number, text: string) {
    const id = nextFloat++;
    scenePops.push({ id, x, y, text });
    const tm = setTimeout(() => {
      activeTimers.delete(tm);
      scenePops = scenePops.filter((p) => p.id !== id);
    }, 1100);
    activeTimers.add(tm);
  }

  function onTapOrb(e: MouseEvent | KeyboardEvent) {
    const r = devil.interceptOrb();
    if (!r) return;
    let px = 180;
    let py = 74;
    if ('currentTarget' in e && e.currentTarget instanceof SVGGraphicsElement) {
      const svg = e.currentTarget.ownerSVGElement;
      if (svg && 'clientX' in e) {
        const rect = svg.getBoundingClientRect();
        px = ((e.clientX - rect.left) / rect.width) * 360;
        py = ((e.clientY - rect.top) / rect.height) * 202;
      }
    }
    spawnScenePop(px, py, r.text);
  }

  const s = $derived(devil.s);
  const st = $derived(devil.stats);
  const t = $derived(s.target);
  const arch = $derived(t ? archetypeMeta(t.archetype) : null);
  const backdrop = $derived(`${import.meta.env.BASE_URL}art/devil-stage.jpg`);
  const adversarySprite = `${import.meta.env.BASE_URL}art/adversary.png`;
  const crowdImgs = [0, 1, 2, 3].map((i) => `${import.meta.env.BASE_URL}art/crowd-${i}.png`);
  const heads = $derived(Math.max(2, Math.min(20, Math.round((1 - st.claimedPct) * 20))));
  const forkStroke = $derived(cosmetics.s.fork === 'gold' ? '#f6d57a' : cosmetics.s.fork === 'chrome' ? '#cfd8e6' : '#ff6a57');
  const escalation = $derived(st.claimedPct >= 0.75 ? 3 : st.claimedPct >= 0.5 ? 2 : st.claimedPct >= 0.25 ? 1 : 0);
  const escalationMeta = $derived(
    escalation === 3
      ? { icon: '🌋', label: '75% INFERNO', cls: 'lv3' }
      : escalation === 2
        ? { icon: '⚡', label: '50% FRACTURING', cls: 'lv2' }
        : escalation === 1
          ? { icon: '🔥', label: '25% CORRUPTING', cls: 'lv1' }
          : null
  );

  $effect(() => {
    const esc = escalation;
    if (esc > prevEscalation && !s.ended) {
      strikeFlash = Math.max(strikeFlash, 0.85);
      escalationBurst += 22;
      stageShake = true;
      if (shakeTimer) clearTimeout(shakeTimer);
      shakeTimer = setTimeout(() => (stageShake = false), 420);
      const msg =
        esc === 3
          ? '🌋 75% CLAIMED · INFERNO!'
          : esc === 2
            ? '⚡ 50% CLAIMED · FRACTURING!'
            : '🔥 25% CLAIMED · CORRUPTING!';
      spawnScenePop(180, 96, msg);
    }
    prevEscalation = esc;
  });

  // 60 FPS Canvas FX for Devil Mode: rising glowing embers, dark backstage smoke, crimson lightning flashes!
  onMount(() => {
    const canvas = fxCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = 720;
    const H = 404;
    canvas.width = W;
    canvas.height = H;

    interface Ember {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      life: number;
      maxLife: number;
      gold: boolean;
    }
    interface Smoke {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      alpha: number;
    }
    const embers: Ember[] = [];
    const smokes: Smoke[] = Array.from({ length: 14 }, () => ({
      x: Math.random() * W,
      y: H * 0.45 + Math.random() * H * 0.65,
      vx: (Math.random() - 0.5) * 14,
      vy: -8 - Math.random() * 14,
      r: 45 + Math.random() * 65,
      alpha: 0.06 + Math.random() * 0.08,
    }));

    // Deterministic molten stage fissures unlocked progressively at 25% / 50% / 75% claimed
    const cracks: [number, number][][] = [
      // Stage 1 (25%+): 2 front-stage cracks
      [[94, 404], [116, 372], [148, 356], [176, 336], [202, 326]],
      [[548, 404], [520, 370], [492, 352], [462, 334]],
      // Stage 2 (50%+): 2 deeper branching veins
      [[272, 404], [286, 366], [312, 342], [302, 308], [334, 286]],
      [[420, 404], [404, 364], [430, 336], [412, 300], [446, 276]],
      // Stage 3 (75%+): 2 wide inferno fractures
      [[44, 386], [88, 348], [126, 322], [156, 292], [198, 274]],
      [[634, 384], [590, 344], [552, 316], [516, 288], [486, 266]],
    ];
    let rafterArcLife = 0;
    let rafterArcPts: [number, number][] = [];
    let nextRafterArcIn = 1.8;

    const spawnEmber = (burst = false, speedMult = 1) => {
      embers.push({
        x: burst ? W * 0.52 + (Math.random() - 0.5) * 340 : Math.random() * W,
        y: burst ? H * 0.8 + (Math.random() - 0.5) * 44 : H + 8,
        vx: (Math.random() - 0.5) * (burst ? 110 : 34),
        vy: -(burst ? 105 + Math.random() * 140 : 40 + Math.random() * 78) * speedMult,
        r: burst ? 1.8 + Math.random() * 2.9 : 1.2 + Math.random() * 2.2,
        life: 0,
        maxLife: 1.35 + Math.random() * 2.1,
        gold: Math.random() < (burst ? 0.42 : 0.28),
      });
    };
    for (let i = 0; i < 28; i++) {
      spawnEmber(false);
      embers[embers.length - 1].y = Math.random() * H;
    }

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, W, H);

      const tempt = devil.s.temptation / 100;
      const heat = devil.s.heat / 100;
      const esc = escalation;
      const intensity = Math.max(tempt, heat, esc / 3);
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.0048);

      // 1. Drifting dark crimson backstage smoke clouds
      for (const sm of smokes) {
        sm.x += sm.vx * dt;
        sm.y += sm.vy * dt;
        if (sm.y < -sm.r) {
          sm.y = H + sm.r * 0.8;
          sm.x = Math.random() * W;
        }
        if (sm.x < -sm.r) sm.x = W + sm.r;
        if (sm.x > W + sm.r) sm.x = -sm.r;
        const g = ctx.createRadialGradient(sm.x, sm.y, 4, sm.x, sm.y, sm.r);
        g.addColorStop(0, `rgba(110, 14, 22, ${sm.alpha * (0.75 + intensity * 0.9)})`);
        g.addColorStop(1, 'rgba(30, 5, 10, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Adversary crimson spotlight glow on right foreground + escalating furnace underglow
      const auraR = 135 + intensity * 75 + whisperSurge * 65;
      const ag = ctx.createRadialGradient(W * 0.84, H * 0.72, 10, W * 0.84, H * 0.72, auraR);
      ag.addColorStop(0, `rgba(255, 78, 56, ${0.22 + intensity * 0.22 + whisperSurge * 0.25})`);
      ag.addColorStop(0.55, `rgba(180, 24, 24, ${0.09 + intensity * 0.12})`);
      ag.addColorStop(1, 'rgba(120, 10, 14, 0)');
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = ag;
      ctx.fillRect(0, 0, W, H);

      if (esc >= 1) {
        const floorA = (esc === 1 ? 0.14 : esc === 2 ? 0.24 : 0.36) + pulse * (esc * 0.045);
        const fg = ctx.createLinearGradient(0, H, 0, H * 0.52);
        fg.addColorStop(0, `rgba(255, 72, 34, ${floorA.toFixed(3)})`);
        fg.addColorStop(0.45, `rgba(186, 26, 22, ${(floorA * 0.48).toFixed(3)})`);
        fg.addColorStop(1, 'rgba(90, 10, 12, 0)');
        ctx.fillStyle = fg;
        ctx.fillRect(0, H * 0.52, W, H * 0.48);

        // Glowing Molten Stage Cracks (2 at 25%, 4 at 50%, 6 blazing at 75%+)
        const crackCount = esc === 1 ? 2 : esc === 2 ? 4 : 6;
        const crackGlow = 0.55 + pulse * 0.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let ci = 0; ci < crackCount; ci++) {
          const pts = cracks[ci];
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
          ctx.strokeStyle = `rgba(255, 58, 28, ${(0.28 + esc * 0.11) * crackGlow})`;
          ctx.lineWidth = 6.5 + esc * 1.4;
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 146, 54, ${(0.52 + esc * 0.12) * crackGlow})`;
          ctx.lineWidth = 2.6 + esc * 0.5;
          ctx.stroke();

          if (esc >= 2) {
            ctx.strokeStyle = `rgba(255, 242, 186, ${(esc === 3 ? 0.88 : 0.62) * crackGlow})`;
            ctx.lineWidth = esc === 3 ? 1.6 : 1.1;
            ctx.stroke();
          }
        }
      }

      // 3. Rising glowing embers (scales up cleanly across 25% / 50% / 75% escalation + Whisper surges!)
      const emberSpeed = 1 + esc * 0.22;
      const targetCount = 28 + Math.round(intensity * 42) + esc * 22;
      if (embers.length < targetCount && Math.random() < 0.48 + intensity * 0.45) spawnEmber(false, emberSpeed);
      if (whisperSurge > 0.2 && embers.length < 130) spawnEmber(true, emberSpeed);
      while (escalationBurst > 0 && embers.length < 160) {
        escalationBurst -= 1;
        spawnEmber(true, emberSpeed * 1.15);
      }

      for (let i = embers.length - 1; i >= 0; i--) {
        const p = embers[i];
        p.life += dt;
        if (p.life >= p.maxLife || p.y < -12) {
          embers.splice(i, 1);
          continue;
        }
        p.x += (p.vx + Math.sin(now * 0.004 + i) * (18 + esc * 6)) * dt;
        p.y += p.vy * dt;
        const a = Math.sin((p.life / p.maxLife) * Math.PI);
        ctx.fillStyle = p.gold ? `rgba(255, 218, 118, ${a * 0.92})` : `rgba(255, 92, 62, ${a * 0.94})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Periodic Crimson Rafters Lightning Arcs at 75%+ Inferno!
      if (esc >= 3 && !devil.s.ended) {
        nextRafterArcIn -= dt;
        if (nextRafterArcIn <= 0) {
          nextRafterArcIn = 2.2 + Math.random() * 1.6;
          rafterArcLife = 0.28;
          const startX = 60 + Math.random() * 160;
          const endX = 460 + Math.random() * 200;
          const pts: [number, number][] = [[startX, 14 + Math.random() * 24]];
          for (let sIdx = 1; sIdx <= 6; sIdx++) {
            const frac = sIdx / 6;
            const px = startX + (endX - startX) * frac + (Math.random() - 0.5) * 26;
            const py = 18 + Math.sin(frac * Math.PI) * 95 + (Math.random() - 0.5) * 34;
            pts.push([px, py]);
          }
          rafterArcPts = pts;
        }
      }
      if (rafterArcLife > 0 && rafterArcPts.length > 1) {
        rafterArcLife = Math.max(0, rafterArcLife - dt);
        const aa = Math.min(1, rafterArcLife / 0.22);
        ctx.fillStyle = `rgba(255, 76, 54, ${(aa * 0.16).toFixed(3)})`;
        ctx.fillRect(0, 0, W, H * 0.55);
        ctx.beginPath();
        ctx.moveTo(rafterArcPts[0][0], rafterArcPts[0][1]);
        for (let k = 1; k < rafterArcPts.length; k++) ctx.lineTo(rafterArcPts[k][0], rafterArcPts[k][1]);
        ctx.strokeStyle = `rgba(255, 86, 62, ${(aa * 0.65).toFixed(3)})`;
        ctx.lineWidth = 5.5;
        ctx.stroke();
        ctx.strokeStyle = `rgba(255, 240, 198, ${(aa * 0.95).toFixed(3)})`;
        ctx.lineWidth = 1.9;
        ctx.stroke();
      }

      // 5. Dramatic crimson-gold lightning flash on Exodus Strikes & Escalation Thresholds!
      if (strikeFlash > 0.01) {
        ctx.fillStyle = `rgba(255, 118, 86, ${strikeFlash * 0.45})`;
        ctx.fillRect(0, 0, W, H);
        // Jagged bolt from top backstage rafters down onto the stage
        ctx.strokeStyle = `rgba(255, 236, 178, ${strikeFlash * 0.92})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        let lx = W * 0.34;
        let ly = 0;
        ctx.moveTo(lx, ly);
        for (let seg = 1; seg <= 6; seg++) {
          lx += (seg % 2 === 0 ? -1 : 1) * (18 + Math.random() * 24);
          ly = (H * 0.72 * seg) / 6;
          ctx.lineTo(lx, ly);
        }
        ctx.stroke();
        strikeFlash = Math.max(0, strikeFlash - dt * 2.6);
      }
      ctx.restore();
      whisperSurge = Math.max(0, whisperSurge - dt * 2.4);

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  });

  function spawnFloat(x: number, y: number, text: string) {
    const id = nextFloat++;
    floats.push({ id, x, y, text });
    const tm = setTimeout(() => {
      activeTimers.delete(tm);
      floats = floats.filter((f) => f.id !== id);
    }, 850);
    activeTimers.add(tm);
  }

  function onWhisper(e: PointerEvent) {
    if (e.button !== 0 || s.ended) return;
    e.preventDefault();
    const r = devil.whisper();
    if (!r) return;
    whisperSurge = Math.min(1, whisperSurge + 0.55);
    const btn = e.currentTarget as HTMLElement;
    const box = btn.parentElement!.getBoundingClientRect();
    spawnFloat(e.clientX - box.left + (Math.random() * 44 - 22), e.clientY - box.top - 10, `+${fmt(r.souls)} 🔱`);
  }

  function onWhisperKey(e: KeyboardEvent) {
    if ((e.key !== 'Enter' && e.key !== ' ') || s.ended) return;
    e.preventDefault();
    const r = devil.whisper();
    if (!r) return;
    whisperSurge = Math.min(1, whisperSurge + 0.55);
    spawnFloat(140 + (Math.random() * 44 - 22), 20, `+${fmt(r.souls)} 🔱`);
  }

  function onStrike(strike: ExodusStrike) {
    const r = devil.fireStrike(strike);
    if (r) {
      strikeFlash = 1;
      spawnFloat(140, 24, `${strike.icon} +${fmt(r.claimed)} claimed!`);
    }
  }

  function describeUpgrade(u: DevilUpgrade): string {
    const e = u.effects;
    const out: string[] = [];
    if (e.influencePerSec) out.push(`+${fmt(e.influencePerSec, 1)} inf/s`);
    if (e.whisperPower) out.push(`+${fmt(e.whisperPower, 1)} inf/tap`);
    if (e.autoWhispers) out.push(`${e.autoWhispers} auto-whispers/s`);
    if (e.temptPerSec) out.push(`+${(e.temptPerSec * 10).toFixed(1)} tempt`);
    if (e.heatPerSec) out.push(`+${(e.heatPerSec * 10).toFixed(1)} heat`);
    if (e.faithDrain) out.push(`−faith`);
    if (e.siphonPctPerSec) out.push(`siphons flock`);
    return out.join(' · ');
  }

  function exitToPastor() {
    devil.exitToPastor();
    ui.devilActive = false;
    window.scrollTo({ top: 0 });
  }

  function pickNewMark() {
    devil.exitToPastor();
    ui.devilActive = false;
    ui.devilPickerOpen = true;
    window.scrollTo({ top: 0 });
  }

  async function shareRoast() {
    const txt = devil.buildRoastShareText();
    const res = await shareOrCopy(txt, 'Non-Prophet Devil Mode');
    if (res !== 'failed') {
      shared = true;
      setTimeout(() => (shared = false), 2000);
    }
  }

  async function shareRoastCard() {
    const end = devil.endingData;
    if (!end || !t || roastCardState === 'busy') return;
    roastCardState = 'busy';
    try {
      const blob = await renderDevilRoastCardPng({
        markName: t.name,
        markChurch: t.church,
        archetypeLabel: arch ? `${arch.icon} ${arch.label}` : 'Pastor',
        title: end.title,
        won: end.won,
        winReason: s.winReason,
        soulsClaimed: Math.round(s.soulsClaimed),
        claimedPct: st.claimedPct,
        strikesFired: s.strikesFired,
        countersFaced: s.countersFaced,
        elapsedText: fmtTime(s.ageSeconds),
        roastLine: end.lines[0] ?? devil.buildRoastShareText(),
      });
      const caption = devil.buildRoastShareText();
      const res = await shareImageCard(blob, 'non-prophet-devil-roast.png', 'Non-Prophet Devil Roast', caption);
      roastCardState = res === 'shared' ? 'shared' : res === 'downloaded' ? 'saved' : 'idle';
      if (roastCardState !== 'idle') setTimeout(() => (roastCardState = 'idle'), 2400);
    } catch {
      roastCardState = 'idle';
    }
  }

  function fmtTime(sec: number): string {
    const m = Math.floor(sec / 60);
    const r = Math.floor(sec % 60);
    return `${m}:${r < 10 ? '0' : ''}${r}`;
  }
</script>

<div class="app devil-app theme-{cosmetics.s.theme}">
  <div class="stage">
    <header class="d-header">
      <div class="d-top">
        <span class="d-brand">🔱 THE ADVERSARY <small>vs {t?.name ?? 'Pastor'}</small></span>
        <span class="d-right">
          {#if cosmetics.has('keepsake-thankyou')}
            <button type="button" class="spd" class:fast={game.speed === 2} onclick={() => game.toggleFastSpeed()}>
              {game.speed}×
            </button>
          {/if}
          <span class="d-clock" class:urgent={st.timeLeft <= 20 && !s.ended}>⏱ {fmtTime(st.timeLeft)}</span>
          <button type="button" class="back-btn" onclick={exitToPastor}>← Pastor</button>
        </span>
      </div>

      {#if !tutorial.d.skipped && !tutorial.d.doneDevilIntro && !s.ended}
        <div class="d-coach" role="status">
          <span>🔱 <b>2:00 Devil Heist:</b> Tap <b>WHISPER</b> fast for Influence, fire <b>Exodus Strikes</b>, catch floating <b>Prayer Orbs</b> &amp; claim their flock!</span>
          <button type="button" class="d-coach-ok" onclick={() => tutorial.completeDevilIntro()}>Got it</button>
        </div>
      {/if}

      <div class="d-hero">
        <svg class="d-fork" viewBox="0 0 60 60" aria-hidden="true">
          <path d="M30 58 V22 M18 8 V24 q12 10 24 0 V8 M30 6 V22" fill="none" stroke={forkStroke} stroke-width="4" stroke-linecap="round" />
          <circle cx="30" cy="40" r="11" fill="#5a1d1d" />
          <path d="M22 34 l5 4 M38 34 l-5 4" stroke="#ffb3a7" stroke-width="2" />
        </svg>
        <div>
          <div class="d-big">{whole(s.soulsClaimed)}</div>
          <div class="d-lbl">Souls Claimed · {(st.claimedPct * 100).toFixed(1)}% of {whole(t?.souls ?? 0)}</div>
          <div class="d-sub">+{fmt(st.soulSiphonPerSec, 1)}/s siphoning</div>
        </div>
      </div>

      <div class="d-row">
        <div class="d-stat">
          <div class="k">Influence</div>
          <div class="v">{whole(s.influence)}</div>
          <div class="sub">{st.chilled ? '❄️ chilled · ' : ''}+{fmt(st.influencePerSec, 1)}/s</div>
        </div>
        <div class="d-stat">
          <div class="k">Mark: {t?.church}</div>
          <div class="v">{arch?.icon} {arch?.label}</div>
          <div class="sub">{whole(s.targetSoulsLeft)} souls left</div>
        </div>
      </div>

      <div class="bars three">
        <div class="bar d-tempt" title="Hit 100% for Hostile Takeover victory!">
          Temptation {pct(s.temptation)}
          <div class="track"><div class="fill" style:width="{s.temptation}%"></div></div>
        </div>
        <div class="bar heat" title="Hit 100% for Scandal Collapse victory!">
          Target Heat {pct(s.heat)}
          <div class="track"><div class="fill" style:width="{s.heat}%"></div></div>
        </div>
        <div class="bar faith" title="Lower Target Faith to siphon souls faster!">
          Target Faith {pct(s.faith)}
          <div class="track"><div class="fill" style:width="{s.faith}%"></div></div>
        </div>
      </div>
    </header>

    <!-- Target Church Scene with YOU (the Adversary) in the crimson backstage wings + 60 FPS Canvas FX -->
    <div
      class="d-scene"
      class:hot={s.temptation >= 75 || s.heat >= 75 || escalation >= 2}
      class:inferno={escalation >= 3}
      class:shaking={stageShake}
    >
      <img class="d-bg" src={backdrop} alt="" aria-hidden="true" />
      <canvas class="d-fx" bind:this={fxCanvas} aria-hidden="true"></canvas>
      {#if escalationMeta}
        <div class="esc-pill {escalationMeta.cls}" aria-live="polite">
          {escalationMeta.icon} {escalationMeta.label}
        </div>
      {/if}
      <svg viewBox="0 0 360 202" preserveAspectRatio="xMidYMid slice" aria-label="Target church scene">
        <!-- Subtle corruption vignette scaling with Temptation -->
        <rect x="0" y="0" width="360" height="202" fill="#2c080e" opacity={0.1 + (s.temptation / 100) * 0.28} />

        <!-- Target's shrinking painted congregation sitting in the auditorium -->
        {#each Array(heads) as _, i (i)}
          {@const row = i % 2}
          {@const x = 32 + ((i * 25) % 192)}
          {@const y = 164 + row * 14}
          {@const sc = row === 0 ? 0.68 : 0.84}
          <g transform="translate({x} {y}) scale({sc})" opacity="0.9">
            <image href={crowdImgs[i % 4]} x="-11" y="-22" width="22" height="25" preserveAspectRatio="xMidYMax meet" />
          </g>
        {/each}

        <!-- YOU: The Adversary in a very good suit, commanding the crimson wing -->
        <g transform="translate(306 160) scale({0.95 + (s.temptation / 100) * 0.14})" class="you-devil">
          <image href={adversarySprite} x="-44" y="-86" width="88" height="104" preserveAspectRatio="xMidYMax meet" />
        </g>

        <!-- Floating AI Pastor counter callout over the target sanctuary -->
        {#if s.pastorCallout}
          {#key s.pastorCallout.id}
            <g class="p-callout {s.pastorCallout.tone}" transform="translate(180 56)">
              <rect x="-86" y="-14" width="172" height="24" rx="12" fill={s.pastorCallout.tone === 'gold' ? '#241c0d' : '#2c0e10'} stroke={s.pastorCallout.tone === 'gold' ? '#f6d57a' : '#ff6a57'} stroke-width="1.2" opacity="0.94" />
              <text x="0" y="2" text-anchor="middle" font-size="8.6" font-weight="700" fill={s.pastorCallout.tone === 'gold' ? '#fde59e' : '#ffb8ad'}>{s.pastorCallout.text}</text>
            </g>
          {/key}
        {/if}

        <!-- Interceptable Swooping Golden Prayer Orb (heals Target Faith if missed!) -->
        {#if s.prayerOrb}
          {@const orb = s.prayerOrb}
          {#key orb.id}
            <g
              class="prayer-orb"
              role="button"
              tabindex="0"
              aria-label="Intercept prayer wave before it heals target Faith"
              style:offset-path={`path("${orb.path}")`}
              style:animation-duration="{orb.duration}s"
              onpointerdown={onTapOrb}
              onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && onTapOrb(e)}
            >
              <circle r={cosmetics.has('halo-neon') ? 26 : 21} fill="transparent" />
              <circle r="13" fill="#ffd86b" opacity="0.28" class="orb-aura" />
              <circle r="8.2" fill="#fff7d6" stroke="#e3b341" stroke-width="1.8" />
              <path d="M-5.5,-1 C-3,-4.5 3,-4.5 5.5,-1 C3,1.5 -3,1.5 -5.5,-1 Z" fill="#e3b341" opacity="0.85" />
              <text x="0" y="2.8" text-anchor="middle" font-size="8.5" font-weight="700" fill="#5e3e06">🕊️</text>
            </g>
          {/key}
        {/if}

        {#each scenePops as p (p.id)}
          <text x={p.x} y={p.y} text-anchor="middle" class="scene-pop">{p.text}</text>
        {/each}
      </svg>
      <div class="d-caption">
        <span>{t?.church}</span>
        <span>{s.prayerOrb ? '⚡ TAP GOLDEN ORB TO INTERCEPT!' : 'Goal: 100% Temptation or Heat'}</span>
      </div>
    </div>

    <!-- Whisper Button + 4 Active Exodus Strikes below (button never shifts) -->
    <section class="d-pulpit">
      <button class="whisper-btn" class:chilled={st.chilled} onpointerdown={onWhisper} ontouchstart={(e) => e.preventDefault()} onkeydown={onWhisperKey} disabled={s.ended}>
        Whisper
        <small>{st.chilled ? 'rebuked, keep pushing!' : 'plant doubts in the pews'}</small>
      </button>

      <div class="strikes-grid">
        {#each EXODUS_STRIKES as sk (sk.id)}
          {@const cd = Math.ceil(devil.strikeCooldownLeft(sk))}
          <button
            class="strike-btn"
            disabled={!devil.canFireStrike(sk)}
            onclick={() => onStrike(sk)}
            title="{sk.desc}"
          >
            <span>{sk.icon} {sk.name}</span>
            <small>{cd > 0 ? `${cd}s` : `${whole(devil.strikeCost(sk))} inf`}</small>
          </button>
        {/each}
      </div>

      {#each floats as f (f.id)}
        <span class="d-float" style:left="{f.x}px" style:top="{f.y}px">{f.text}</span>
      {/each}
    </section>
  </div>

  <!-- Right Desk: Temptations Shop & Live Contract Feed -->
  <div class="desk">
    <div class="sticky-top">
      <nav class="tabs">
        <button class:on={tab === 'shop'} onclick={() => (tab = 'shop')}>Temptations</button>
        <button class:on={tab === 'feed'} onclick={() => (tab = 'feed')}>Contract Feed ({s.feed.length})</button>
      </nav>
      <div class="d-wallet">
        <span class="inf">🔱 {whole(s.influence)} Influence</span>
        <span class="inf-rate">+{fmt(st.influencePerSec, 1)}/s</span>
      </div>
    </div>

    <main class="panel">
      {#if tab === 'shop'}
        <p class="cat-note">Spend Influence to corrupt {t?.name}'s church. Break their Faith to siphon souls faster.</p>
        {#each DEVIL_UPGRADES as u (u.id)}
          {@const n = s.owned[u.id] ?? 0}
          <div class="item devil-item" class:owned={n > 0}>
            <div class="icon">{u.icon}</div>
            <div>
              <div class="name">{u.name}{#if n}<span>×{n}</span>{/if}</div>
              <div class="blurb">{u.blurb}</div>
              <div class="truth">{u.truth}</div>
              <div class="fx">{describeUpgrade(u)}</div>
            </div>
            <button class="buy" disabled={!devil.canBuyUpgrade(u)} onclick={() => devil.buyUpgrade(u)}>
              {whole(devilUpgradeCost(u, n))} inf
            </button>
          </div>
        {/each}
      {:else}
        <ul class="d-feed">
          {#each s.feed as item}
            <li class={item.kind}>
              <span class="yr">Yr {Math.max(1, Math.floor(1 + item.t / 60))}</span>
              <span>{item.text}</span>
            </li>
          {/each}
        </ul>
      {/if}
    </main>
  </div>

  <!-- Sinister Devil Dilemma / Result Modal -->
  {#if s.modal && !s.ended}
    <div class="backdrop" class:unarmed={!armed} role="dialog" aria-modal="true">
      <div class="modal devil-modal">
        {#if s.modal.kind === 'dilemma'}
          {@const d = devilDilemmaById(s.modal.id)}
          {#if d}
            <div class="kicker">😈 Back-Alley Opportunity</div>
            <h2>{d.title}</h2>
            <p>{d.text}</p>
            <div class="choices">
              {#each d.options as opt, i}
                <button onclick={() => devil.chooseDilemma(d, i)}>
                  <b>{opt.label}</b>
                </button>
              {/each}
            </div>
          {/if}
        {:else if s.modal.kind === 'result'}
          <div class="kicker">😈 Deal Done</div>
          <h2>{s.modal.title}</h2>
          <p>{s.modal.text}</p>
          {#if s.modal.summary}<p class="sub">{s.modal.summary}</p>{/if}
          <div class="actions">
            <button class="crimson" onclick={() => devil.closeModal()}>Delicious</button>
          </div>
        {/if}
      </div>
    </div>
  {/if}

  <!-- Devil Contract Ending Modal -->
  {#if s.ended && devil.endingData}
    {@const end = devil.endingData}
    <div class="backdrop" role="dialog" aria-modal="true">
      <div class="modal devil-end" class:won={end.won}>
        <div class="kicker">
          🔱 Devil Heist Complete · {fmtTime(s.ageSeconds)} elapsed
        </div>
        <h2>{end.title}</h2>
        {#if end.won && t?.fromBoard}
          <div class="haunt-banner">🔱 Haunted <b>{t.church}</b> on the live Leaderboard for 24h!</div>
        {/if}
        <div class="end-summary">
          <div><b>{whole(s.soulsClaimed)}</b><small>Souls Claimed ({(st.claimedPct * 100).toFixed(1)}%)</small></div>
          <div><b>{s.strikesFired}</b><small>Exodus Strikes</small></div>
          <div><b>{s.countersFaced}</b><small>Pastor Counters</small></div>
        </div>
        <p class="end-target">
          Mark: <b>{t?.name}</b> of <b>{t?.church}</b>
          {#if s.winReason === 'temptation'} · Broken at 100% Temptation!
          {:else if s.winReason === 'heat'} · Collapsed at 100% Heat!
          {:else} · 2:00 Heist Timer Expired{/if}
        </p>
        <div class="lines">
          {#each end.lines as line}<p>{line}</p>{/each}
        </div>
        <div class="actions">
          <button onclick={shareRoastCard} disabled={roastCardState === 'busy'}>
            {roastCardState === 'busy' ? 'Rendering…' : roastCardState === 'shared' ? '✓ Shared!' : roastCardState === 'saved' ? '✓ Card Saved!' : '🖼️ Roast Card'}
          </button>
          <button onclick={shareRoast}>{shared ? '✓ Copied!' : '📋 Copy Roast'}</button>
          <button class="crimson" onclick={pickNewMark}>🎯 Pick Another Mark</button>
          <button class="primary" onclick={exitToPastor}>← Back to Pastor Mode</button>
        </div>
      </div>
    </div>
  {/if}
</div>

<style>
  .devil-app {
    --line: #4d2222;
    --gold-dim: #9e3d32;
  }
  .p-callout {
    pointer-events: none;
    animation: calloutPop 3.6s ease-out forwards;
  }
  @keyframes calloutPop {
    0% { opacity: 0; transform: translate(180px, 68px) scale(0.92); }
    12% { opacity: 1; transform: translate(180px, 54px) scale(1); }
    82% { opacity: 1; transform: translate(180px, 50px) scale(1); }
    100% { opacity: 0; transform: translate(180px, 40px) scale(0.96); }
  }
  .prayer-orb {
    cursor: pointer;
    offset-rotate: 0deg;
    animation: orbFly linear forwards;
  }
  .orb-aura {
    animation: orbPulse 0.7s ease-in-out infinite alternate;
  }
  @keyframes orbFly {
    from { offset-distance: 0%; }
    to { offset-distance: 100%; }
  }
  @keyframes orbPulse {
    from { opacity: 0.2; }
    to { opacity: 0.55; }
  }
  .scene-pop {
    font-size: 9.5px;
    font-weight: 700;
    fill: #ffd86b;
    stroke: #1a0c0c;
    stroke-width: 2px;
    paint-order: stroke;
    pointer-events: none;
    animation: spop 1.05s ease-out forwards;
  }
  @keyframes spop {
    from { opacity: 1; transform: translateY(0); }
    to { opacity: 0; transform: translateY(-22px); }
  }
  .backdrop.unarmed,
  .backdrop.unarmed * {
    pointer-events: none !important;
  }
  .backdrop.unarmed button {
    opacity: 0.5;
  }
  .d-coach {
    margin: 6px 0 4px;
    padding: 7px 10px;
    border-radius: 9px;
    background: linear-gradient(135deg, rgba(84, 18, 22, 0.96), rgba(36, 12, 16, 0.98));
    border: 1.5px solid #ff7a6b;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 0.72rem;
    line-height: 1.3;
    color: #ffe3de;
    text-align: left;
  }
  .d-coach b {
    color: #ffd57a;
  }
  .d-coach-ok {
    background: linear-gradient(180deg, #f3ca60, #c89427);
    border: 0;
    color: #1a1106;
    font-weight: 800;
    font-size: 0.7rem;
    padding: 4px 10px;
    border-radius: 7px;
    white-space: nowrap;
    flex: none;
  }
  .devil-modal {
    border-color: #9e3d32;
    background: linear-gradient(180deg, #251013, #170d0e);
  }
  .devil-modal .kicker {
    color: #ff8e7f;
  }
  .devil-modal h2 {
    color: #ffd86b;
  }
  .devil-modal .choices button {
    border-color: rgba(224, 86, 75, 0.4);
  }
  .devil-modal .choices button:hover {
    border-color: #ff6a57;
    background: rgba(224, 86, 75, 0.14);
  }
  .d-header {
    padding: 8px 12px 10px;
    background: linear-gradient(180deg, #2b1012, #180d0e);
    border-bottom: 1px solid var(--line);
  }
  .d-top {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 4px 8px;
    font-size: 0.72rem;
    letter-spacing: 0.08em;
    color: #ff9c8e;
    margin-bottom: 6px;
  }
  .d-brand small {
    color: var(--muted);
    letter-spacing: 0;
  }
  .d-right {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .d-clock {
    color: var(--gold);
    font-variant-numeric: tabular-nums;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 999px;
    border: 1px solid rgba(227, 179, 65, 0.45);
    background: rgba(24, 10, 12, 0.72);
  }
  .d-clock.urgent {
    color: #fff;
    border-color: #ff5247;
    background: rgba(201, 42, 34, 0.75);
    animation: urgentPulse 0.6s ease-in-out infinite alternate;
  }
  @keyframes urgentPulse {
    from { box-shadow: 0 0 0 rgba(255, 82, 71, 0.2); }
    to { box-shadow: 0 0 12px rgba(255, 82, 71, 0.85); }
  }
  .haunt-banner {
    margin: 4px 0 8px;
    padding: 6px 10px;
    border-radius: 8px;
    background: rgba(201, 42, 34, 0.2);
    border: 1px solid rgba(255, 106, 87, 0.55);
    color: #ffd5cd;
    font-size: 0.78rem;
    text-align: center;
  }
  .back-btn,
  .spd {
    padding: 2px 7px;
    font-size: 0.68rem;
    border-radius: 6px;
  }
  .spd.fast {
    background: var(--gold);
    color: #1a1206;
    border-color: var(--gold);
    font-weight: 700;
  }
  .d-hero {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 12px;
    margin: 4px 0 8px;
  }
  .d-fork {
    width: 42px;
    height: 42px;
    flex: none;
  }
  .d-big {
    font-size: 1.7rem;
    font-weight: 700;
    color: #ff6a57;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  .d-lbl {
    font-size: 0.66rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: #d6a49d;
    margin-top: 2px;
  }
  .d-sub {
    font-size: 0.7rem;
    color: var(--gold);
  }
  .d-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-bottom: 8px;
  }
  .d-stat {
    background: rgba(20, 10, 12, 0.7);
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 6px 8px;
  }
  .d-stat .k {
    font-size: 0.62rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .d-stat .v {
    font-size: 0.96rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  .d-stat .sub {
    font-size: 0.7rem;
    color: var(--muted);
  }
  .d-tempt .fill {
    background: linear-gradient(90deg, #b8291a, #ff6a57);
  }
  .d-scene {
    position: relative;
    border-bottom: 1px solid var(--line);
    background: #140b0c;
    overflow: hidden;
    aspect-ratio: 360 / 202;
    max-height: 210px;
    width: 100%;
  }
  .d-scene.hot {
    box-shadow: inset 0 0 42px rgba(224, 58, 45, 0.65);
  }
  .d-scene.inferno {
    box-shadow: inset 0 0 58px rgba(255, 78, 36, 0.85);
  }
  .d-scene.shaking {
    animation: stageTremor 0.4s ease-out;
  }
  @keyframes stageTremor {
    0%, 100% { transform: translate(0, 0); }
    20% { transform: translate(-3px, 1.5px); }
    40% { transform: translate(3px, -1.5px); }
    60% { transform: translate(-2px, -1px); }
    80% { transform: translate(2px, 1px); }
  }
  .esc-pill {
    position: absolute;
    top: 7px;
    left: 8px;
    z-index: 4;
    pointer-events: none;
    padding: 3px 8px;
    border-radius: 999px;
    font-size: 0.62rem;
    font-weight: 800;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
  }
  .esc-pill.lv1 {
    background: rgba(58, 22, 12, 0.86);
    border: 1px solid rgba(255, 168, 76, 0.72);
    color: #ffd89b;
  }
  .esc-pill.lv2 {
    background: rgba(88, 16, 16, 0.9);
    border: 1px solid rgba(255, 108, 82, 0.85);
    color: #ffd0c4;
    box-shadow: 0 0 12px rgba(255, 86, 56, 0.45);
  }
  .esc-pill.lv3 {
    background: linear-gradient(135deg, rgba(136, 20, 16, 0.94), rgba(82, 14, 12, 0.94));
    border: 1.5px solid #ffd57a;
    color: #fff2c4;
    box-shadow: 0 0 16px rgba(255, 98, 48, 0.72);
    animation: urgentPulse 0.75s ease-in-out infinite alternate;
  }
  .d-bg,
  .d-fx,
  .d-scene svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }
  .d-bg {
    object-fit: cover;
  }
  .d-fx {
    pointer-events: none;
  }
  .d-caption {
    position: absolute;
    left: 10px;
    right: 10px;
    bottom: 5px;
    display: flex;
    justify-content: space-between;
    font-size: 0.62rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: rgba(255, 224, 218, 0.88);
    text-shadow: 0 1px 3px #000;
    pointer-events: none;
  }
  .d-pulpit {
    position: relative;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }
  .whisper-btn {
    touch-action: none !important;
    width: 100%;
    max-width: 440px;
    padding: 16px 20px;
    border-radius: 999px;
    background: radial-gradient(circle at 35% 30%, #ff7a59, #a8241d 60%, #4e0f10);
    border: 2px solid #ff7a6b;
    color: #fff3ee;
    font-size: 1.2rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    display: flex;
    flex-direction: column;
    align-items: center;
    box-shadow: 0 6px 24px rgba(180, 32, 24, 0.45);
  }
  .whisper-btn:active {
    transform: scale(0.97);
  }
  .whisper-btn.chilled {
    border-color: #79b8ff;
    box-shadow: 0 0 16px rgba(121, 184, 255, 0.35);
  }
  .whisper-btn small {
    font-size: 0.68rem;
    font-weight: 500;
    letter-spacing: 0.06em;
    text-transform: none;
    opacity: 0.9;
  }
  .strikes-grid {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 6px;
  }
  .strike-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 7px 6px;
    font-size: 0.74rem;
    border-radius: 8px;
    border: 1px solid rgba(224, 86, 75, 0.5);
    background: rgba(88, 18, 18, 0.45);
    color: #ffece8;
    font-variant-numeric: tabular-nums;
  }
  .strike-btn:hover:not(:disabled) {
    border-color: #ff7a6b;
    background: rgba(140, 28, 28, 0.65);
  }
  .strike-btn small {
    font-size: 0.68rem;
    color: var(--gold);
  }
  .d-float {
    position: absolute;
    pointer-events: none;
    color: #ff8e7a;
    font-weight: 700;
    font-size: 0.88rem;
    animation: dFloat 0.85s ease-out forwards;
  }
  @keyframes dFloat {
    from { opacity: 1; transform: translateY(0); }
    to { opacity: 0; transform: translateY(-28px); }
  }
  .d-wallet {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 12px;
    background: rgba(24, 12, 14, 0.95);
    border-bottom: 1px solid var(--line);
    font-variant-numeric: tabular-nums;
  }
  .inf {
    color: #ff8e7a;
    font-weight: 700;
    font-size: 0.96rem;
  }
  .inf-rate {
    font-size: 0.76rem;
    color: var(--gold);
  }
  .devil-item {
    grid-template-columns: auto 1fr auto;
  }
  .devil-item .icon {
    font-size: 1.45rem;
    width: 34px;
    text-align: center;
  }
  .d-feed {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .d-feed li {
    display: grid;
    grid-template-columns: 38px 1fr;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 8px;
    font-size: 0.8rem;
    background: var(--panel);
    border: 1px solid var(--line);
  }
  .d-feed li.pastor {
    border-color: rgba(111, 191, 115, 0.45);
    background: rgba(111, 191, 115, 0.08);
  }
  .d-feed li.strike {
    border-color: rgba(255, 106, 61, 0.55);
    background: rgba(168, 34, 34, 0.16);
  }
  .d-feed .yr {
    font-size: 0.7rem;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  .devil-end {
    border-color: #c93b2b;
    box-shadow: 0 0 54px rgba(201, 59, 43, 0.4);
  }
  .devil-end.won {
    border-color: var(--gold);
    box-shadow: 0 0 54px rgba(227, 179, 65, 0.35);
  }
  .end-summary {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
    margin: 10px 0;
    text-align: center;
  }
  .end-summary > div {
    background: var(--bg);
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 8px 6px;
  }
  .end-summary b {
    display: block;
    font-size: 1.05rem;
    color: var(--gold);
  }
  .end-summary small {
    font-size: 0.66rem;
    color: var(--muted);
  }
  .end-target {
    font-size: 0.84rem;
    color: var(--muted);
  }
  .crimson {
    background: #7c1f1f;
    border-color: #c9473d;
    color: #fff;
  }
</style>
