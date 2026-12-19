<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { game } from '../game/state.svelte';
  import { ui } from '../game/ui.svelte';
  import { cosmetics } from '../game/cosmetics.svelte';
  import { fmt, money } from '../game/format';

  const s = $derived(game.s);
  const st = $derived(game.stats);
  const o = (id: string) => s.owned[id] ?? 0;

  // ---- earned venue tier: 0 Strip mall, 1 Chapel, 2 Sanctuary, 3 Megachurch Arena, 4 Global Mega-Campus
  const tier = $derived(st.buildingTier);
  const backdrop = $derived(`${import.meta.env.BASE_URL}art/stage${tier}.jpg`);

  // Exact per-tier geometry anchors aligned to stage0.jpg..stage4.jpg (360×202 space)
  const emblemY = $derived([74, 58, 79, 86, 80][tier]);
  const podiumY = $derived([107, 102, 112, 122, 127][tier]);
  const stageY = $derived([137, 134, 136, 141, 145][tier]);
  const leaderScale = $derived([1.0, 0.94, 0.86, 0.72, 0.68][tier]);

  // Live room upgrades
  const lights = $derived(o('lights'));
  const pyroCount = $derived(o('pyro'));
  const hasPyro = $derived(pyroCount > 0);
  const hasFog = $derived(o('fog') > 0 || lights >= 2 || st.booming);
  const hasBroadcast = $derived(o('podcast') > 0 || o('tv') > 0 || o('network') > 0);
  const hasPews = $derived(o('pews') > 0 || tier >= 1);
  const hasArenaSeats = $derived(tier >= 3 || o('overflow') > 0 || o('balcony') > 0);
  const hasBalconyRoom = $derived(tier >= 2);
  const watch = $derived(o('watch') > 0);
  const hasHalo = $derived(s.ledger >= 55 || cosmetics.s.halo !== 'classic');
  const ministry = $derived(o('soup') + o('pantry') + o('shelter') + o('recovery') + o('childcare') + o('counsel') + o('clinic') + o('hospital'));

  // Staff silhouettes on stage wings (Associate, Youth Guitar, Keys, Worship Crew)
  const wingStaff = $derived.by(() => {
    const out: { x: number; y: number; role: 'guitar' | 'keys' | 'co' | 'crew'; dir: number }[] = [];
    const baseY = stageY - 12;
    if (o('associate') > 0) out.push({ x: 132, y: baseY, role: 'co', dir: 1 });
    if (o('youthpastor') > 0) out.push({ x: 228, y: baseY, role: 'guitar', dir: -1 });
    if (o('guest') > 0) out.push({ x: 106, y: baseY + 2, role: 'keys', dir: 1 });
    if (o('megacrew') > 0) out.push({ x: 254, y: baseY + 2, role: 'crew', dir: -1 });
    return out;
  });

  const news = $derived(s.heat >= 50);
  const panic = $derived(s.heat >= 85);
  const devil = $derived(game.spotlightUnlocked && s.temptation >= 10 ? 0.8 + (s.temptation / 100) * 0.55 : 0);

  // ---- Dynamic growing seating rows (organic staggered spacing, 3 perspective rows left & right of aisle)
  const seatRows = [
    { y: 158, scale: 0.76, lx: 44, lw: 92, rx: 224, rw: 92, slots: 5 },
    { y: 176, scale: 0.94, lx: 20, lw: 108, rx: 232, rw: 108, slots: 6 },
    { y: 196, scale: 1.15, lx: 2, lw: 120, rx: 238, rw: 120, slots: 6 },
  ];

  const visibleSeatSlots = $derived.by(() => {
    const cap = st.capacity;
    if (cap <= 12) return 6;
    if (cap <= 35) return 10;
    if (cap <= 80) return 16;
    if (cap <= 220) return 22;
    if (cap <= 700) return 28;
    return 34;
  });

  const occupiedSlots = $derived.by(() => {
    if (s.congregation < 1) return 0;
    const fillRatio = Math.min(1, s.congregation / Math.max(st.capacity, 1));
    const minVisible = Math.min(visibleSeatSlots, Math.max(1, Math.floor(s.congregation)));
    return Math.max(minVisible, Math.min(visibleSeatSlots, Math.round(fillRatio * visibleSeatSlots)));
  });

  const balconyHeads = $derived.by(() => {
    if (!hasBalconyRoom) return 0;
    const ratio = Math.min(1, s.congregation / Math.max(st.capacity, 1));
    const bonus = o('balcony') > 0 ? 4 : 0;
    return Math.min(12, Math.floor(ratio * 8) + bonus);
  });

  // Natural staggered seat coordinates + varied silhouette profiles (height, shoulder width, hair style)
  const seatList = $derived.by(() => {
    const list: {
      x: number;
      y: number;
      scale: number;
      row: number;
      side: 'L' | 'R';
      idx: number;
      variant: number;
      hScale: number;
      tilt: number;
    }[] = [];
    let idx = 0;
    for (let r = 0; r < seatRows.length; r++) {
      const row = seatRows[r];
      for (let i = 0; i < row.slots; i++) {
        const frac = (i + 0.5) / row.slots;
        const jL = (((i * 17 + r * 31) % 7) - 3) * 0.85;
        const jR = (((i * 23 + r * 19) % 7) - 3) * 0.85;
        list.push({
          x: row.lx + row.lw * (1 - frac) + jL,
          y: row.y + (((i + r) % 3) - 1) * 1.1,
          scale: row.scale,
          row: r,
          side: 'L',
          idx,
          variant: idx % 5,
          hScale: 0.92 + ((idx * 13) % 5) * 0.04,
          tilt: ((idx * 7) % 5) - 2,
        });
        idx++;
        list.push({
          x: row.rx + row.rw * frac + jR,
          y: row.y + (((i + r + 1) % 3) - 1) * 1.1,
          scale: row.scale,
          row: r,
          side: 'R',
          idx,
          variant: idx % 5,
          hScale: 0.92 + ((idx * 11) % 5) * 0.04,
          tilt: ((idx * 9) % 5) - 2,
        });
        idx++;
      }
    }
    return list;
  });

  const bob = $derived(s.faith >= 75 ? '0.9s' : s.faith >= 40 ? '1.5s' : '2.3s');
  const sign = $derived(s.churchName.toUpperCase().slice(0, 26));
  const flyer = $derived(s.flyer && st.plateLeft > 0 ? s.flyer : null);
  const sceneEv = $derived(s.sceneEvent && st.sceneEventLeft > 0 ? s.sceneEvent : null);
  const greetReady = $derived(game.cooldownLeft('greet') === 0);
  const sinceSunday = $derived(s.ageSeconds - s.lastSundayAt);
  const afterglow = $derived(sinceSunday >= 0 && sinceSunday < 6 ? s.lastQuality : null);

  let gesturing = $state(false);
  let lastPulseAt = 0;
  let lastPulseCount = game.s.taps + game.s.autoPreaches;
  let gestureTimer: ReturnType<typeof setTimeout> | null = null;
  let preachBloom = 0; // 0..1 luminous burst driven on the Canvas

  const cheering = $derived(
    st.booming || game.hypeMult >= 2 || s.pulpitEvent?.kind === 'ovation' || afterglow === 'hit' || gesturing
  );
  const megaHype = $derived(st.booming || game.hypeMult >= 3 || s.pulpitEvent?.kind === 'ovation' || afterglow === 'hit');

  $effect(() => {
    const n = s.taps + s.autoPreaches;
    if (n > lastPulseCount) {
      const now = performance.now();
      if (now - lastPulseAt >= 200) {
        lastPulseAt = now;
        preachBloom = Math.min(1, preachBloom + 0.85);
        gesturing = true;
        if (gestureTimer) clearTimeout(gestureTimer);
        gestureTimer = setTimeout(() => (gesturing = false), 340);
      }
    }
    lastPulseCount = n;
  });

  // ---- 60 FPS Canvas Volumetric Lighting, Stage Mist & Spark-Particle Pyro Engine ----
  let fxCanvas = $state<HTMLCanvasElement | null>(null);
  interface Spark {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    size: number;
    hue: 'gold' | 'white' | 'amber';
  }
  interface Mote {
    x: number;
    y: number;
    vx: number;
    vy: number;
    r: number;
    phase: number;
  }

  onMount(() => {
    const canvas = fxCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 720;
    const H = 404;
    canvas.width = W;
    canvas.height = H;
    const S = 2; // 2x crisp internal resolution over 360×202 coordinate space

    const sparks: Spark[] = [];
    const motes: Mote[] = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 53 + Math.random() * 40) % 360,
      y: 25 + Math.random() * 145,
      vx: (Math.random() - 0.5) * 4,
      vy: -3 - Math.random() * 6,
      r: 0.7 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    let lastTs = performance.now();
    let pyroAcc = 0;

    function drawSoftBeam(
      ox: number,
      oy: number,
      angle: number,
      length: number,
      spread: number,
      rgb: [number, number, number],
      alpha: number
    ) {
      if (!ctx || alpha <= 0.004) return;
      ctx.save();
      ctx.translate(ox * S, oy * S);
      ctx.rotate(angle);
      const len = length * S;
      const halfW = Math.tan(spread) * len;

      // Soft multi-layer feathered volumetric cone (zero hard geometric edges!)
      const layers = [
        { wMult: 1.35, aMult: 0.28 },
        { wMult: 0.85, aMult: 0.48 },
        { wMult: 0.42, aMult: 0.55 },
      ];
      for (const l of layers) {
        const w = halfW * l.wMult;
        const grad = ctx.createLinearGradient(0, 0, 0, len);
        grad.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(alpha * l.aMult * 1.35).toFixed(3)})`);
        grad.addColorStop(0.28, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(alpha * l.aMult * 0.75).toFixed(3)})`);
        grad.addColorStop(0.72, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(alpha * l.aMult * 0.22).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(-2.5 * S, 0);
        ctx.lineTo(2.5 * S, 0);
        ctx.lineTo(w, len);
        ctx.lineTo(-w, len);
        ctx.closePath();
        ctx.fill();
      }

      // Bright soft lamp flare at the truss fixture source
      const flare = ctx.createRadialGradient(0, 0, 0, 0, 0, 14 * S);
      flare.addColorStop(0, `rgba(255,250,230,${Math.min(0.85, alpha * 2.1).toFixed(3)})`);
      flare.addColorStop(0.35, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(alpha * 0.7).toFixed(3)})`);
      flare.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
      ctx.fillStyle = flare;
      ctx.beginPath();
      ctx.arc(0, 0, 14 * S, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    function tick(now: number) {
      rafId = requestAnimationFrame(tick);
      if (document.hidden || !ctx) {
        lastTs = now;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const t = now * 0.001;

      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';

      const curLights = lights;
      const curPyro = pyroCount;
      const curStageY = stageY;
      const curEmblemY = emblemY;
      const isBoom = st.booming;
      const isMega = megaHype;
      const isFog = hasFog;

      // 1. Preach luminous sunburst bloom (smooth silky radial light, no harsh ring)
      if (preachBloom > 0.01 || isMega) {
        preachBloom = Math.max(0, preachBloom - dt * 1.9);
        const b = Math.max(preachBloom * 0.42, isMega ? 0.2 + 0.08 * Math.sin(t * 5) : 0);
        const rad = (52 + (1 - preachBloom) * 38) * S;
        const g = ctx.createRadialGradient(180 * S, curEmblemY * S, 0, 180 * S, curEmblemY * S, rad);
        g.addColorStop(0, `rgba(255,244,196,${(b * 1.2).toFixed(3)})`);
        g.addColorStop(0.42, `rgba(227,179,65,${(b * 0.55).toFixed(3)})`);
        g.addColorStop(1, 'rgba(227,179,65,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(180 * S, curEmblemY * S, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Soft feathered volumetric concert spotlights (zero hard geometric triangles!)
      if (curLights > 0 || isBoom) {
        const baseA = Math.min(0.26, 0.1 + curLights * 0.028 + (isBoom ? 0.07 : 0));
        drawSoftBeam(92, 12, -0.32 + Math.sin(t * 0.65) * 0.28, 178, 0.14, [186, 146, 255], baseA);
        drawSoftBeam(268, 12, 0.32 - Math.sin(t * 0.58 + 0.7) * 0.28, 178, 0.14, [252, 218, 122], baseA);
        if (curLights >= 2 || isBoom) {
          drawSoftBeam(180, 8, Math.sin(t * 0.45) * 0.16, 170, 0.17, [255, 240, 185], baseA * 0.9);
        }
        if (curLights >= 4 || isBoom) {
          drawSoftBeam(48, 20, -0.58 + Math.sin(t * 0.52 + 1.4) * 0.2, 195, 0.12, [238, 188, 72], baseA * 0.75);
          drawSoftBeam(312, 20, 0.58 - Math.sin(t * 0.49 + 2.1) * 0.2, 195, 0.12, [178, 134, 255], baseA * 0.75);
        }
      }

      // 3. Soft glowing stage mist rolling along the stage apron
      if (isFog) {
        for (let i = 0; i < 3; i++) {
          const fx = (110 + i * 70 + Math.sin(t * 0.35 + i * 2.1) * 26) * S;
          const fy = (curStageY - 2) * S;
          const rx = (74 + i * 10) * S;
          const ry = 18 * S;
          ctx.save();
          ctx.translate(fx, fy);
          ctx.scale(1, ry / rx);
          const fg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
          fg.addColorStop(0, isBoom ? 'rgba(255,232,168,0.16)' : 'rgba(218,196,255,0.11)');
          fg.addColorStop(0.6, 'rgba(227,179,65,0.04)');
          fg.addColorStop(1, 'rgba(227,179,65,0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 4. Real Spark-Particle Pyro Fountains (zero orange traffic cones!)
      if (curPyro > 0) {
        const nozzles = curPyro >= 2 || isMega ? [96, 134, 226, 264] : [108, 252];
        const spawnRate = (isMega ? 155 : 88) * (nozzles.length / 2);
        pyroAcc += spawnRate * dt;
        while (pyroAcc >= 1) {
          pyroAcc -= 1;
          if (sparks.length < 220) {
            const nx = nozzles[Math.floor(Math.random() * nozzles.length)];
            const power = isMega ? 1.25 : 0.92;
            sparks.push({
              x: nx + (Math.random() - 0.5) * 3,
              y: curStageY - 1,
              vx: (Math.random() - 0.5) * 26 * power,
              vy: -(48 + Math.random() * 54) * power,
              life: 0,
              maxLife: 0.42 + Math.random() * 0.42,
              size: 0.9 + Math.random() * 1.4,
              hue: Math.random() < 0.35 ? 'white' : Math.random() < 0.78 ? 'gold' : 'amber',
            });
          }
        }
        // Subtle warm ignition glow right at each nozzle
        for (const nx of nozzles) {
          const ng = ctx.createRadialGradient(nx * S, (curStageY - 2) * S, 0, nx * S, (curStageY - 2) * S, (isMega ? 18 : 13) * S);
          ng.addColorStop(0, 'rgba(255,246,205,0.58)');
          ng.addColorStop(0.45, 'rgba(255,168,46,0.24)');
          ng.addColorStop(1, 'rgba(255,110,20,0)');
          ctx.fillStyle = ng;
          ctx.beginPath();
          ctx.arc(nx * S, (curStageY - 2) * S, (isMega ? 18 : 13) * S, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Update & draw sparks with glowing velocity streak tails
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        const prevX = p.x;
        const prevY = p.y;
        p.vy += 98 * dt; // natural gravity arc
        p.vx *= 0.985;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const a = Math.pow(1 - p.life / p.maxLife, 1.35);
        const col =
          p.hue === 'white'
            ? `rgba(255,252,235,${a.toFixed(3)})`
            : p.hue === 'gold'
              ? `rgba(255,214,98,${a.toFixed(3)})`
              : `rgba(255,126,38,${a.toFixed(3)})`;
        ctx.strokeStyle = col;
        ctx.lineWidth = p.size * S;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(prevX * S, prevY * S);
        ctx.lineTo(p.x * S, p.y * S);
        ctx.stroke();
      }

      // 5. Drifting golden dust motes in the room air
      if (st.net > 0 || isMega || curLights > 0) {
        const mBoost = isMega ? 1.45 : 0.78;
        for (const m of motes) {
          m.x += (m.vx + Math.sin(t + m.phase) * 2.5) * dt;
          m.y += m.vy * dt * (isMega ? 1.6 : 1);
          if (m.y < 14) {
            m.y = 165;
            m.x = 20 + Math.random() * 320;
          }
          if (m.x < 8) m.x = 352;
          if (m.x > 352) m.x = 8;
          const tw = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.6 + m.phase))) * mBoost;
          const mg = ctx.createRadialGradient(m.x * S, m.y * S, 0, m.x * S, m.y * S, m.r * 3.4 * S);
          mg.addColorStop(0, `rgba(255,244,194,${Math.min(0.95, tw).toFixed(3)})`);
          mg.addColorStop(0.5, `rgba(227,179,65,${(tw * 0.32).toFixed(3)})`);
          mg.addColorStop(1, 'rgba(227,179,65,0)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(m.x * S, m.y * S, m.r * 3.4 * S, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  });

  // ---- interaction: tap things in the scene
  let pops = $state<{ id: number; x: number; y: number; text: string; tone?: 'gold' | 'cyan' | 'soul' | 'bad' }[]>([]);
  let popId = 0;
  const popTimers = new Set<ReturnType<typeof setTimeout>>();

  onDestroy(() => {
    if (gestureTimer) clearTimeout(gestureTimer);
    for (const t of popTimers) clearTimeout(t);
    popTimers.clear();
  });

  function pop(x: number, y: number, text: string, tone: 'gold' | 'cyan' | 'soul' | 'bad' = 'gold') {
    const id = popId++;
    pops.push({ id, x: Math.max(44, Math.min(316, x)), y: Math.max(22, Math.min(182, y)), text, tone });
    const tm = setTimeout(() => {
      popTimers.delete(tm);
      pops = pops.filter((p) => p.id !== id);
    }, 1250);
    popTimers.add(tm);
  }

  function tapPastor() {
    const r = game.preach();
    if (!r) return;
    if (r.penalty) pop(180, podiumY - 22, r.penalty, 'bad');
    else pop(180, podiumY - 22, `+${fmt(r.souls)}`, 'gold');
  }

  function tapCrowd(x: number) {
    const r = game.greet();
    pop(x, 152, r ?? '…', r ? 'gold' : 'bad');
  }

  function tapDevil() {
    const r = game.rebuke();
    pop(316, 118, r ?? `${Math.ceil(game.cooldownLeft('rebuke'))}s`, r ? 'gold' : 'bad');
  }

  function tapPress() {
    const r = game.pressConference();
    pop(54, 134, r ?? (s.heat < 10 ? 'all quiet' : `${Math.ceil(game.cooldownLeft('press'))}s`), r ? 'cyan' : 'bad');
  }

  function tapPlate(e?: PointerEvent | MouseEvent | KeyboardEvent) {
    const f = game.s.flyer;
    const r = game.collectPlate();
    if (!r) return;
    let px = f ? (f.x0 + f.cx + f.x1) / 3 : 180;
    let py = f ? (f.y0 + f.cy + f.y1) / 3 : 56;
    if (e && 'currentTarget' in e && e.currentTarget instanceof SVGGraphicsElement) {
      const svg = e.currentTarget.ownerSVGElement;
      if (svg && 'clientX' in e) {
        const rect = svg.getBoundingClientRect();
        px = ((e.clientX - rect.left) / rect.width) * 360;
        py = ((e.clientY - rect.top) / rect.height) * 202;
      }
    }
    if (r.reward === 'heat' && r.heatDrop > 0) {
      pop(px, py, `🧊 −${r.heatDrop} Heat · +${money(r.cash)}`, 'cyan');
    } else if (r.reward === 'souls') {
      pop(px, py, `✦ +${fmt(r.souls)} Souls · +${money(r.cash)}`, 'soul');
    } else {
      const label =
        r.tier === 'jackpot'
          ? `🏆 JACKPOT! +${money(r.cash)}`
          : r.tier === 'huge'
            ? `💰 HUGE! +${money(r.cash)}`
            : r.tier === 'big'
              ? `${r.elite ? '⚡' : '✨'} +${money(r.cash)}`
              : `+${money(r.cash)}`;
      pop(px, py, label, 'gold');
    }
  }

  function tapSceneEv() {
    const r = game.tapSceneEvent();
    if (r) pop(180, 128, r.text, r.gold ? 'gold' : 'bad');
  }

  const key = (fn: () => void) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fn();
    }
  };

  // Unified theatrical silhouette palette (blends seamlessly into the painted Art Deco rooms!)
  const INK = '#120b0e';
  const SIL = '#1e1318';
  const SIL_MID = '#2a1b22';
  const RIM = '#f6d57a';
  const GOLD = '#e3b341';
  const GOLD_BRIGHT = '#fae094';
  const CREAM = '#efe4cf';
  const CRIMSON = '#8c2a22';
</script>

<div class="scene" class:panic class:boom={st.booming} class:hit={afterglow === 'hit'} class:flop={afterglow === 'flop'}>
  <!-- Layer A: Painted Art Deco Interior Stage Backdrop -->
  <img class="stage-bg" src={backdrop} alt="" draggable="false" />

  <!-- Layer B: Real 60 FPS Canvas Volumetric Spotlights, Stage Mist, Dust Motes & Spark-Particle Pyro -->
  <canvas class="fx-canvas" bind:this={fxCanvas} aria-hidden="true"></canvas>

  <!-- Layer C: Theatrical Backlit Silhouettes, Growing Seating, Interactive Hotspots & Indoor Fly-Bys -->
  <svg class="stage-svg" viewBox="0 0 360 202" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Inside your sanctuary">
    <defs>
      <linearGradient id="crowdVignette" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#120b0e" stop-opacity="0" />
        <stop offset="68%" stop-color="#120b0e" stop-opacity="0.22" />
        <stop offset="100%" stop-color="#0d080a" stop-opacity="0.62" />
      </linearGradient>
      <linearGradient id="silBody" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#35232b" />
        <stop offset="45%" stop-color="#1f1419" />
        <stop offset="100%" stop-color="#120b0e" />
      </linearGradient>
      <linearGradient id="leaderSuit" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#3b2922" />
        <stop offset="100%" stop-color="#1a110e" />
      </linearGradient>
      <filter id="warmRim" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="-0.8" stdDeviation="0.9" flood-color="#f6d57a" flood-opacity="0.55" />
      </filter>
    </defs>

    <!-- Subtle moody room-atmosphere tint on Flop / High Heat + lower vignette grounding the silhouettes -->
    {#if afterglow === 'flop'}
      <rect width="360" height="202" fill="#0c0e1c" opacity="0.28" style="pointer-events: none" />
    {:else if panic}
      <rect width="360" height="202" fill="#2b0808" opacity="0.22" style="pointer-events: none" />
    {/if}
    <rect x="0" y="128" width="360" height="74" fill="url(#crowdVignette)" style="pointer-events: none" />

    <!-- Stage backdrop hotspot → Build → Venue -->
    <rect x="64" y="18" width="232" height={stageY - 22} fill="transparent" class="hot" onclick={() => ui.show('church')} role="button" tabindex="0" aria-label="Venue upgrades" onkeydown={key(() => ui.show('church'))} />

    <!-- 1. Backlit Theatrical Stage Wing Staff (Co-Leader, Guitarist, Keys, Worship Crew) -->
    {#each wingStaff as stf (stf.role)}
      <g transform="translate({stf.x} {stf.y}) scale({leaderScale * 0.88})" style="pointer-events: none" filter="url(#warmRim)">
        <g class="wing-staff" style:animation-duration={bob}>
          <ellipse cx="0" cy="14" rx="9" ry="2.2" fill="#000" opacity="0.45" />
          <!-- Organic tailored silhouette -->
          <path d="M-7,13 L-6.5,2 C-6,-1.5 -3.5,-2.5 0,-2.5 C3.5,-2.5 6,-1.5 6.5,2 L7,13 Z" fill="url(#silBody)" />
          <path d="M-3,-2.5 C-3,-5 -3.5,-6.5 -3,-8.5 C-2,-11 2,-11 3,-8.5 C3.5,-6.5 3,-5 3,-2.5 Z" fill={SIL} />
          {#if stf.role === 'guitar'}
            <path d="M-7,2 L3,7" stroke="#c9853b" stroke-width="1.5" stroke-linecap="round" />
            <ellipse cx="3" cy="8" rx="4.2" ry="3" fill="#4a2b16" stroke={GOLD} stroke-width="0.55" />
          {:else if stf.role === 'keys'}
            <rect x="-10" y="5.5" width="20" height="2.8" rx="0.8" fill="#181316" stroke={GOLD} stroke-width="0.55" />
            <line x1="-6" y1="8.3" x2="-4" y2="14" stroke="#2c2228" stroke-width="1.1" />
            <line x1="6" y1="8.3" x2="4" y2="14" stroke="#2c2228" stroke-width="1.1" />
          {:else}
            <path d="M{stf.dir * 5.5},1 Q{stf.dir * 10},-2 {stf.dir * 9.5},-7" fill="none" stroke={SIL} stroke-width="2.1" stroke-linecap="round" />
          {/if}
        </g>
      </g>
    {/each}

    <!-- 2. Dramatic Backlit Leader at the Center Pulpit (tap to Preach!) -->
    <g
      class="hot leader-group"
      class:gesturing={gesturing || megaHype}
      transform="translate(180 {podiumY}) scale({leaderScale})"
      onpointerdown={(e) => { e.preventDefault(); tapPastor(); }}
      role="button"
      tabindex="0"
      aria-label="Preach from the pulpit"
      onkeydown={key(tapPastor)}
    >
      <!-- Floating Halo (soft glowing ring when high integrity or custom halo unlocked) -->
      {#if hasHalo}
        <ellipse
          cx="0"
          cy="-28.5"
          rx="8"
          ry="2.2"
          fill="none"
          stroke={cosmetics.s.halo === 'neon' ? '#63f5ff' : cosmetics.s.halo === 'prism' ? '#ff9de2' : GOLD_BRIGHT}
          stroke-width="1.4"
          class="leader-halo"
        />
      {/if}

      <!-- Backlit rim-lit silhouette of charismatic preacher (seamless theatrical concert look!) -->
      <g filter="url(#warmRim)">
        <!-- Left gesturing arm (bent elbow + open orator hand) -->
        <g class="leader-arm-l">
          <path d="M-7.5,-8.5 Q-14,-11 -16.5,-18.5" fill="none" stroke="url(#leaderSuit)" stroke-width="3.6" stroke-linecap="round" />
          <path d="M-7.5,-8.5 Q-14,-11 -16.5,-18.5" fill="none" stroke={RIM} stroke-width="0.65" stroke-linecap="round" opacity="0.6" />
          <path d="M-16.5,-18.5 l-2.2,-2.2 M-16.5,-18.5 l-0.6,-2.8 M-16.5,-18.5 l1.2,-2.4" stroke={RIM} stroke-width="0.9" stroke-linecap="round" opacity="0.85" />
        </g>
        <!-- Right gesturing arm (with gold watch glint!) -->
        <g class="leader-arm-r">
          <path d="M7.5,-8.5 Q14,-11 16.5,-18.5" fill="none" stroke="url(#leaderSuit)" stroke-width="3.6" stroke-linecap="round" />
          <path d="M7.5,-8.5 Q14,-11 16.5,-18.5" fill="none" stroke={RIM} stroke-width="0.65" stroke-linecap="round" opacity="0.6" />
          <path d="M16.5,-18.5 l2.2,-2.2 M16.5,-18.5 l0.6,-2.8 M16.5,-18.5 l-1.2,-2.4" stroke={RIM} stroke-width="0.9" stroke-linecap="round" opacity="0.85" />
          {#if watch}
            <circle cx="15.2" cy="-16.2" r="1.7" fill={GOLD_BRIGHT} class="glint" />
          {/if}
        </g>

        <!-- Tailored blazer shoulders + crisp gold V-lapel accent -->
        <path d="M-10.5,2 L-9.5,-8.5 C-7.5,-12.5 -3.5,-13.2 0,-13.2 C3.5,-13.2 7.5,-12.5 9.5,-8.5 L10.5,2 Z" fill="url(#leaderSuit)" stroke={RIM} stroke-width="0.55" stroke-opacity="0.55" />
        <polygon points="-2.4,-12.5 2.4,-12.5 0,-3.5" fill="#e8cfa0" opacity="0.72" />
        <polygon points="-0.8,-12 0.8,-12 0.5,-5 0,-3.5 -0.5,-5" fill={GOLD} />

        <!-- Sculpted head & styled televangelist hair silhouette -->
        <path d="M-4.6,-17.5 C-4.8,-22.2 -3.2,-25.2 0.2,-25.2 C3.8,-25.2 5.2,-22.5 4.8,-18 C4.6,-15.2 2.8,-13.2 0,-13.2 C-2.8,-13.2 -4.5,-15 -4.6,-17.5 Z" fill="#231614" stroke={RIM} stroke-width="0.6" stroke-opacity="0.7" />
        <!-- Swept coif highlight -->
        <path d="M-4.2,-21 C-2.5,-24.6 3,-24.8 4.6,-21.4" fill="none" stroke={GOLD_BRIGHT} stroke-width="0.85" opacity="0.75" stroke-linecap="round" />
      </g>

      <!-- Sweat drop when Heat >= 70 -->
      {#if s.heat >= 70}
        <path d="M7.5,-20.5 Q9,-18 7.5,-17 Q6,-18 7.5,-20.5 Z" fill="#8ce0ff" class="sweat" />
      {/if}

      <!-- Subtle podium cap lip so leader stands authentically BEHIND the painted lectern -->
      <rect x="-12" y="-1" width="24" height="3.2" rx="0.9" fill="#3a2314" stroke={GOLD} stroke-width="0.55" opacity="0.92" />
      <!-- Generous tap hitbox -->
      <rect x="-18" y="-26" width="36" height="30" fill="transparent" />
    </g>

    <!-- 3. Upper Balcony Crowd Silhouettes (Tier 2–4 as congregation fills up) -->
    {#if hasBalconyRoom && balconyHeads > 0}
      <g style="pointer-events: none" opacity="0.88">
        {#each Array(balconyHeads) as _, i}
          {@const leftSide = i % 2 === 0}
          {@const idx = Math.floor(i / 2)}
          {@const bx = leftSide ? 12 + idx * 11.5 : 348 - idx * 11.5}
          {@const by = tier === 2 ? 79 + (idx % 2) * 3 : tier === 3 ? 87 + (idx % 3) * 14 : 93 + (idx % 3) * 13}
          <g class="balcony-person" style:animation-duration={bob} style:animation-delay="{(i * 0.21) % 1.2}s">
            <path d="M{bx - 4.2},{by + 4} C{bx - 4},{by - 0.5} {bx + 4},{by - 0.5} {bx + 4.2},{by + 4} Z" fill={INK} />
            <ellipse cx={bx} cy={by - 2.6} rx="2.3" ry="2.7" fill={SIL} stroke={RIM} stroke-width="0.35" stroke-opacity="0.55" />
            {#if megaHype && i % 2 === 0}
              <path d="M{bx + (leftSide ? 2 : -2)},{by + 1} Q{bx + (leftSide ? 4.5 : -4.5)},{by - 3} {bx + (leftSide ? 3.5 : -3.5)},{by - 7.5}" fill="none" stroke={RIM} stroke-width="0.9" stroke-linecap="round" opacity="0.7" />
            {/if}
          </g>
        {/each}
      </g>
    {/if}

    <!-- Subtle community warmth hearts when ministry items are active -->
    {#if ministry > 0}
      <g style="pointer-events: none" opacity="0.7">
        <text x="30" y="130" font-size="6.5" fill="#ff9bb3" class="mote" style:animation-delay="0.4s">♥</text>
        <text x="330" y="130" font-size="6.5" fill="#ff9bb3" class="mote" style:animation-delay="1.4s">♥</text>
      </g>
    {/if}

    <!-- 4. Dynamic Growing Floor Seating & Atmospheric Rim-Lit Audience Silhouettes (Option 3 Silhouette Craft!) -->
    {#each seatRows as row, rIdx}
      {@const rowSeats = seatList.filter((seat) => seat.row === rIdx && seat.idx < visibleSeatSlots)}
      {#if rowSeats.length > 0}
        <!-- Seating furniture: dark grounded shadows + subtle gold trim so it blends natively with the room -->
        {#if hasPews || hasArenaSeats}
          {@const leftRowHas = rowSeats.some((x) => x.side === 'L')}
          {@const rightRowHas = rowSeats.some((x) => x.side === 'R')}
          {@const benchFill = hasArenaSeats ? '#36141d' : '#3d2415'}
          {@const benchEdge = hasArenaSeats ? '#6e2a39' : '#6e4526'}
          {#if leftRowHas}
            <g style="pointer-events: none">
              <ellipse cx={row.lx + row.lw / 2} cy={row.y + 4 * row.scale} rx={row.lw * 0.52} ry={2.4 * row.scale} fill="#000" opacity="0.42" />
              <rect x={row.lx} y={row.y - 4.5} width={row.lw} height={7.2 * row.scale} rx="1.8" fill={benchFill} stroke={INK} stroke-width="0.8" />
              <line x1={row.lx + 2} y1={row.y - 4.2} x2={row.lx + row.lw - 2} y2={row.y - 4.2} stroke={benchEdge} stroke-width="1.3" />
              <line x1={row.lx + 3} y1={row.y - 4.5} x2={row.lx + row.lw - 3} y2={row.y - 4.5} stroke={GOLD} stroke-width="0.45" opacity="0.48" />
            </g>
          {/if}
          {#if rightRowHas}
            <g style="pointer-events: none">
              <ellipse cx={row.rx + row.rw / 2} cy={row.y + 4 * row.scale} rx={row.rw * 0.52} ry={2.4 * row.scale} fill="#000" opacity="0.42" />
              <rect x={row.rx} y={row.y - 4.5} width={row.rw} height={7.2 * row.scale} rx="1.8" fill={benchFill} stroke={INK} stroke-width="0.8" />
              <line x1={row.rx + 2} y1={row.y - 4.2} x2={row.rx + row.rw - 2} y2={row.y - 4.2} stroke={benchEdge} stroke-width="1.3" />
              <line x1={row.rx + 3} y1={row.y - 4.5} x2={row.rx + row.rw - 3} y2={row.y - 4.5} stroke={GOLD} stroke-width="0.45" opacity="0.48" />
            </g>
          {/if}
        {:else}
          <!-- Humble folding chairs (subtle dark steel frames that visibly multiply as you buy Folding Chairs!) -->
          {#each rowSeats as seat (seat.idx)}
            <g transform="translate({seat.x} {seat.y}) scale({seat.scale})" style="pointer-events: none">
              <ellipse cx="0" cy="4.2" rx="6.2" ry="1.6" fill="#000" opacity="0.34" />
              <line x1="-4.6" y1="-5.5" x2="-5.5" y2="4.2" stroke="#454446" stroke-width="1.1" />
              <line x1="4.6" y1="-5.5" x2="5.5" y2="4.2" stroke="#454446" stroke-width="1.1" />
              <rect x="-5.4" y="-6.2" width="10.8" height="5.2" rx="1.4" fill="#595452" stroke={INK} stroke-width="0.7" />
              <line x1="-4.4" y1="-5.8" x2="4.4" y2="-5.8" stroke={RIM} stroke-width="0.55" opacity="0.38" />
            </g>
          {/each}
        {/if}

        <!-- Organic Rim-Lit Audience Silhouettes (5 varied hairstyles & shoulder builds + curved raised arms!) -->
        {#each rowSeats as seat (seat.idx)}
          {#if seat.idx < occupiedSlots}
            {@const raiseHands = megaHype || (cheering && seat.idx % 2 === 0)}
            {@const checkPhone = afterglow === 'flop' && seat.idx % 2 === 1}
            {@const armDir = seat.side === 'L' ? 1 : -1}
            <g
              class="hot"
              transform="translate({seat.x} {seat.y - 1.5}) scale({seat.scale} {seat.scale * seat.hScale})"
              onclick={() => tapCrowd(seat.x)}
              role="button"
              tabindex="0"
              aria-label="Greet congregation"
              onkeydown={key(() => tapCrowd(seat.x))}
            >
              <g
                class="attendee"
                class:cheering={raiseHands}
                style:animation-duration={bob}
                style:animation-delay="{(seat.idx * 0.14) % 1.3}s"
              >
                <!-- Curved organic raised cheering arms with open hand silhouette! -->
                {#if raiseHands}
                  <path
                    d="M{-5.6 * armDir},-2 Q{-9.2 * armDir},-7.5 {-7.6 * armDir},-15.5"
                    fill="none"
                    stroke={SIL_MID}
                    stroke-width="2.1"
                    stroke-linecap="round"
                  />
                  <path
                    d="M{-5.6 * armDir},-2 Q{-9.2 * armDir},-7.5 {-7.6 * armDir},-15.5"
                    fill="none"
                    stroke={RIM}
                    stroke-width="0.45"
                    stroke-linecap="round"
                    opacity="0.55"
                  />
                  {#if seat.idx % 3 === 0 || megaHype}
                    <path
                      d="M{5.6 * armDir},-2 Q{8.8 * armDir},-7 {7.2 * armDir},-14.5"
                      fill="none"
                      stroke={SIL_MID}
                      stroke-width="2"
                      stroke-linecap="round"
                    />
                    <path
                      d="M{5.6 * armDir},-2 Q{8.8 * armDir},-7 {7.2 * armDir},-14.5"
                      fill="none"
                      stroke={RIM}
                      stroke-width="0.45"
                      stroke-linecap="round"
                      opacity="0.5"
                    />
                  {/if}
                {/if}

                <!-- Organic tapered shoulders + warm golden stage rim-light -->
                <path
                  d={seat.variant === 0 || seat.variant === 3
                    ? 'M-7.8,6.5 L-7.2,-1.5 C-6.5,-5.2 -3.4,-6.4 0,-6.4 C3.4,-6.4 6.5,-5.2 7.2,-1.5 L7.8,6.5 Z'
                    : 'M-6.8,6.5 L-6.2,-1.8 C-5.5,-5 -2.8,-6 0,-6 C2.8,-6 5.5,-5 6.2,-1.8 L6.8,6.5 Z'}
                  fill="url(#silBody)"
                  stroke={INK}
                  stroke-width="0.55"
                />
                <path
                  d="M-5.8,-4.3 C-3.2,-6.1 3.2,-6.1 5.8,-4.3"
                  fill="none"
                  stroke={RIM}
                  stroke-width="0.7"
                  opacity={megaHype ? 0.72 : 0.45}
                  stroke-linecap="round"
                />

                <!-- Varied organic head & hair silhouettes (no bowling-pin circles!) -->
                <g transform="rotate({seat.tilt} 0 -9.5)">
                  {#if seat.variant === 1}
                    <!-- Shoulder-length wavy hair silhouette -->
                    <path d="M-4.6,-6.2 C-5.4,-9.8 -4.6,-13.6 0,-13.8 C4.6,-13.6 5.4,-9.8 4.6,-6.2 C3.4,-5.4 -3.4,-5.4 -4.6,-6.2 Z" fill={SIL} stroke={RIM} stroke-width="0.48" stroke-opacity="0.5" />
                  {:else if seat.variant === 2}
                    <!-- High bun / updo silhouette -->
                    <circle cx="0" cy="-14.2" r="2.1" fill={SIL} stroke={RIM} stroke-width="0.45" stroke-opacity="0.55" />
                    <ellipse cx="0" cy="-9.8" rx="3.7" ry="4.1" fill={SIL} stroke={RIM} stroke-width="0.48" stroke-opacity="0.5" />
                  {:else if seat.variant === 4}
                    <!-- Full curly halo hair silhouette -->
                    <path d="M-4.8,-8.8 C-5.4,-12.5 -3,-14.6 0,-14.4 C3,-14.6 5.4,-12.5 4.8,-8.8 C4.4,-6.2 -4.4,-6.2 -4.8,-8.8 Z" fill={SIL} stroke={RIM} stroke-width="0.48" stroke-opacity="0.5" />
                  {:else}
                    <!-- Classic tapered short-cut head & neck -->
                    <rect x="-1.5" y="-7.2" width="3" height="2.4" fill={SIL} />
                    <path d="M-3.7,-9.6 C-3.9,-13.2 -2.2,-14.4 0.3,-14.3 C2.8,-14.2 4.1,-12.8 3.7,-9.4 C3.4,-6.8 2,-5.8 0,-5.8 C-2,-5.8 -3.5,-6.9 -3.7,-9.6 Z" fill={SIL} stroke={RIM} stroke-width="0.48" stroke-opacity="0.5" />
                  {/if}
                </g>

                <!-- Glowing blue phone screen during a Flop sermon -->
                {#if checkPhone}
                  <rect x="3.2" y="-6.2" width="3" height="4.2" rx="0.6" fill="#9ee6ff" stroke={INK} stroke-width="0.4" />
                {/if}
              </g>
            </g>
          {/if}
        {/each}
      {/if}
    {/each}

    <!-- Greet ready pill tucked cleanly above the left crowd -->
    {#if greetReady && s.congregation >= 4 && !s.ended}
      <g class="hot" onclick={() => tapCrowd(78)} role="button" tabindex="0" aria-label="Greet the room" onkeydown={key(() => tapCrowd(78))}>
        <rect x="34" y="132" width="44" height="12.5" rx="6.2" fill="rgba(18,11,14,0.86)" stroke={GOLD} stroke-width="0.75" />
        <text x="56" y="140.8" text-anchor="middle" font-size="6.2" font-weight="700" fill={GOLD_BRIGHT}>👋 Greet</text>
      </g>
    {/if}

    <!-- 5. High-Heat Sneaky Press Photographer in the Left Aisle (tap to hold Press Conference!) -->
    {#if news}
      <g class="hot press-cam" transform="translate(34 126)" onclick={tapPress} role="button" tabindex="0" aria-label="Hold press conference" onkeydown={key(tapPress)}>
        <ellipse cx="0" cy="14" rx="10" ry="2.4" fill="#000" opacity="0.48" />
        <path d="M-6,12 L-5,0 C-4,-3 4,-3 5,0 L6,12 Z" fill={SIL} stroke={RIM} stroke-width="0.45" stroke-opacity="0.45" />
        <ellipse cx="0" cy="-6" rx="3.8" ry="4.2" fill={SIL} stroke={RIM} stroke-width="0.45" stroke-opacity="0.45" />
        <rect x="3" y="-7.5" width="8.5" height="5.8" rx="1" fill="#18181b" stroke="#9ca3af" stroke-width="0.6" />
        <circle cx="11.5" cy="-4.6" r="2.2" fill="#e0f2fe" class="cam-flash" />
        <rect x="-15" y="-21" width="32" height="9.5" rx="4.5" fill={CRIMSON} stroke="#ffb3a7" stroke-width="0.7" />
        <text x="1" y="-14.3" text-anchor="middle" font-size="5.3" font-weight="800" fill="#fff">PRESS</text>
      </g>
    {/if}

    <!-- 6. The Adversary lurking in the right shadowed wing (tap to Rebuke!) -->
    {#if devil > 0}
      <g
        class="hot devil"
        transform="translate(326 128) scale({Math.min(1.12, devil * 0.85)})"
        onclick={tapDevil}
        role="button"
        tabindex="0"
        aria-label="Rebuke the Adversary"
        onkeydown={key(tapDevil)}
      >
        <circle cx="0" cy="-6" r="17" fill="#c92a22" opacity="0.22" />
        <path d="M-6,12 L-5.5,-3 C-4.5,-6 4.5,-6 5.5,-3 L6,12 Z" fill="#140c10" stroke="#ff6a57" stroke-width="0.75" />
        <polygon points="-1.5,-5 1.5,-5 0,2" fill={CREAM} opacity="0.85" />
        <line x1="0" y1="-4.5" x2="0" y2="1.5" stroke={CRIMSON} stroke-width="1.2" />
        <ellipse cx="0" cy="-11" rx="4.3" ry="5" fill="#140c10" stroke="#ff6a57" stroke-width="0.65" />
        <path d="M-3,-15 C-5.5,-21 -6.5,-21.5 -3.5,-22.5 C-2.5,-19.5 -1.2,-17 -1.2,-15.5 Z" fill="#e03a2d" />
        <path d="M3,-15 C5.5,-21 6.5,-21.5 3.5,-22.5 C2.5,-19.5 1.2,-17 1.2,-15.5 Z" fill="#e03a2d" />
        <circle cx="-1.6" cy="-11.5" r="1.05" fill={GOLD_BRIGHT} />
        <circle cx="1.6" cy="-11.5" r="1.05" fill={GOLD_BRIGHT} />
        {#if game.cooldownLeft('rebuke') === 0}
          <rect x="-20" y="-33" width="40" height="10" rx="5" fill="#2b0c10" stroke="#ff7a6b" stroke-width="0.7" />
          <text x="0" y="-26.2" text-anchor="middle" font-size="5.3" font-weight="800" fill="#ffd2cc">REBUKE</text>
        {/if}
      </g>
    {/if}

    <!-- 7. Passing Auditorium Events (VIP Donor, Ambush Reporter, Smoky Bait Envelope) -->
    {#if sceneEv}
      {#key sceneEv.until}
        <g
          class="hot scene-ev {sceneEv.kind}"
          class:rev={sceneEv.reverse}
          style:animation-duration="{sceneEv.duration}s"
          onpointerdown={(e) => { e.preventDefault(); tapSceneEv(); }}
          role="button"
          tabindex="0"
          aria-label={sceneEv.kind === 'donor' ? 'Greet VIP donor' : sceneEv.kind === 'reporter' ? 'Dismiss reporter' : 'Inspect mysterious envelope'}
          onkeydown={key(tapSceneEv)}
        >
          {#if sceneEv.kind === 'donor'}
            <g transform="translate(0 132) scale({sceneEv.reverse ? -1 : 1} 1)">
              <circle cx="0" cy="0" r="18" fill={GOLD} opacity="0.18" />
              <path d="M-6.5,12 L-5.8,-2 C-4,-5 4,-5 5.8,-2 L6.5,12 Z" fill={SIL} stroke={GOLD_BRIGHT} stroke-width="0.85" />
              <ellipse cx="0" cy="-9" rx="4.2" ry="4.5" fill={SIL} stroke={GOLD_BRIGHT} stroke-width="0.7" />
              <rect x="6" y="2" width="11" height="8" rx="1.4" fill={GOLD} stroke="#614209" stroke-width="0.8" />
              <text x="11.5" y="8" text-anchor="middle" font-size="5.8" font-weight="900" fill={INK}>$</text>
              <g transform="scale({sceneEv.reverse ? -1 : 1} 1)">
                <rect x="-15" y="-24" width="30" height="10" rx="5" fill={GOLD} stroke={INK} stroke-width="0.7" />
                <text x="0" y="-17.2" text-anchor="middle" font-size="6" font-weight="900" fill={INK}>VIP!</text>
              </g>
            </g>
          {:else if sceneEv.kind === 'reporter'}
            <g transform="translate(0 134) scale({sceneEv.reverse ? -1 : 1} 1)">
              <circle cx="0" cy="0" r="16" fill="#ff5533" opacity="0.2" />
              <path d="M-6,12 L-5,-2 C-4,-5 4,-5 5,-2 L6,12 Z" fill={SIL} stroke="#ff9482" stroke-width="0.75" />
              <ellipse cx="0" cy="-9" rx="4" ry="4.3" fill={SIL} stroke="#ff9482" stroke-width="0.65" />
              <rect x="4" y="-8" width="8" height="5.5" rx="1" fill="#18181b" stroke="#cbd5e1" stroke-width="0.6" />
              <circle cx="12" cy="-5.2" r="2.2" fill="#fff" class="cam-flash" />
              <g transform="scale({sceneEv.reverse ? -1 : 1} 1)">
                <rect x="-24" y="-25" width="48" height="10.5" rx="5" fill={CRIMSON} stroke="#ffb3a7" stroke-width="0.7" />
                <text x="0" y="-17.8" text-anchor="middle" font-size="5.5" font-weight="800" fill="#fff">TAP! PRESS</text>
              </g>
            </g>
          {:else}
            <g transform="translate(0 108)">
              <circle cx="0" cy="0" r="17" fill="#c92a22" opacity="0.22" />
              <rect x="-12" y="-7.5" width="24" height="15" rx="2" fill="#f3e6cc" stroke="#8c2a22" stroke-width="1.2" />
              <polyline points="-12,-7.5 0,2 12,-7.5" fill="none" stroke="#8c2a22" stroke-width="1.1" />
              <circle cx="0" cy="2" r="2.6" fill="#b3261e" />
              <text x="0" y="-11" text-anchor="middle" font-size="5.5" font-weight="800" fill="#ffb8ad">DON'T TOUCH?</text>
            </g>
          {/if}
        </g>
      {/key}
    {/if}

    <!-- 8. Fast Swooping Indoor Fly-Bys (Release Dove, Golden Offering Drone, Broadcast Spider-Cam) -->
    {#if flyer}
      {#key flyer.id}
        {@const fSprite = flyer.sprite ?? (flyer.elite ? 'drone' : 'dove')}
        {@const fReward = flyer.reward ?? 'cash'}
        {@const auraColor = fReward === 'heat' ? '#5ae4ff' : fReward === 'souls' ? '#fff3b0' : flyer.elite ? '#ffe066' : GOLD}
        <g
          class="hot flyer"
          class:elite={flyer.elite}
          style:offset-path="path('{flyer.path ?? `M ${flyer.x0} ${flyer.y0} Q ${flyer.cx} ${flyer.cy} ${flyer.x1} ${flyer.y1}`}')"
          style:animation-duration="{flyer.duration}s"
          style:animation-timing-function={flyer.easing ?? 'linear'}
          onpointerdown={(e) => { e.preventDefault(); tapPlate(e); }}
          role="button"
          tabindex="0"
          aria-label="Catch flying bonus"
          onkeydown={key(() => tapPlate())}
        >
          <circle cx="0" cy="0" r="22" fill="transparent" />
          <circle cx="0" cy="0" r={flyer.elite ? 15.5 : 13.5} fill={auraColor} opacity={fReward === 'cash' ? 0.24 : 0.36} class="flyer-aura" />
          <circle cx="0" cy="0" r={flyer.elite ? 14 : 12} fill="none" stroke={auraColor} stroke-width={fReward === 'cash' ? 0.9 : 1.35} opacity="0.88" />

          <g transform="scale({flyer.dir ?? (flyer.x1 >= flyer.x0 ? 1 : -1)} 1)">
            {#if fSprite === 'drone'}
              <line x1="-13" y1="-4.5" x2="13" y2="-4.5" stroke="#2c241c" stroke-width="1.8" stroke-linecap="round" />
              <ellipse cx="-12.5" cy="-6.2" rx="5.5" ry="1.3" fill={auraColor} opacity="0.9" class="rotor" />
              <ellipse cx="12.5" cy="-6.2" rx="5.5" ry="1.3" fill={auraColor} opacity="0.9" class="rotor" />
              <rect x="-7.5" y="-4" width="15" height="6" rx="2.8" fill={CREAM} stroke={INK} stroke-width="0.9" />
              <circle cx="0" cy="-1" r="2" fill={auraColor} />
              <line x1="0" y1="2" x2="0" y2="6.5" stroke={GOLD} stroke-width="1" />
              <rect x="-5.5" y="6" width="11" height="8" rx="2" fill={fReward === 'heat' ? '#177e99' : GOLD} stroke={INK} stroke-width="0.8" />
            {:else if fSprite === 'cam'}
              <line x1="-14" y1="-9" x2="0" y2="-4" stroke="#9ca3af" stroke-width="0.7" opacity="0.75" />
              <line x1="14" y1="-9" x2="0" y2="-4" stroke="#9ca3af" stroke-width="0.7" opacity="0.75" />
              <rect x="-8.5" y="-5.5" width="15" height="10" rx="2.2" fill="#23252b" stroke={auraColor} stroke-width="1.1" />
              <polygon points="6.5,-3 12,-5.5 12,4.5 6.5,2" fill="#18191e" stroke={auraColor} stroke-width="0.8" />
              <circle cx="11.5" cy="-0.5" r="2.2" fill="#9ee6ff" />
              <circle cx="-4.5" cy="-2.2" r="1.5" fill="#ff3b30" class="live-dot" />
            {:else}
              <path d="M-11,1 C-6,-4 3,-4 9,-1 C12,-1 13,1 10,3 C4,5 -5,5 -11,1 Z" fill="#fffdf7" stroke={INK} stroke-width="0.8" />
              <path d="M-3,-2 C-8,-14 2,-15 5,-3 Z" fill="#fff6e0" stroke={INK} stroke-width="0.75" class="dove-wing" />
              <polygon points="10,-1 14,0.2 10,1.5" fill={GOLD} />
              <circle cx="8" cy="-0.6" r="0.85" fill={INK} />
              <circle cx="0" cy="7.5" r="4" fill={fReward === 'heat' ? '#38bdf8' : GOLD} stroke={INK} stroke-width="0.75" />
            {/if}
          </g>

          <g transform="translate(0 {fSprite === 'drone' ? 10 : 8})">
            <text x="0" y="2.2" text-anchor="middle" font-size="6.4" font-weight="900" fill={INK}>
              {fReward === 'heat' ? '🧊' : fReward === 'souls' ? '✦' : '$'}
            </text>
          </g>
        </g>
      {/key}
    {/if}

    <!-- 9. Clean Studio Header & ● LIVE Broadcast Overlay -->
    <g style="pointer-events: none">
      <rect x="8" y="7" width={Math.min(182, sign.length * 4.9 + 18)} height="13.5" rx="6.5" fill="rgba(16,12,9,0.74)" stroke="rgba(227,179,65,0.45)" stroke-width="0.75" />
      <text x="16" y="16" font-size="6.1" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-weight="700" letter-spacing="0.6" fill={GOLD_BRIGHT}>{sign}</text>
    </g>

    {#if hasBroadcast}
      <g class="hot" onclick={() => ui.show('generator')} role="button" tabindex="0" aria-label="Broadcast upgrades" onkeydown={key(() => ui.show('generator'))}>
        <path d="M8,28 V18 M352,28 V18 M8,194 H18 M8,194 V184 M352,194 H342 M352,194 V184" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="1.1" style="pointer-events: none" />
        <rect x="308" y="7" width="44" height="14" rx="4" fill="rgba(24,10,12,0.86)" stroke="#ff5247" stroke-width="0.9" />
        <circle cx="317" cy="14" r="2.7" fill="#ff3b30" class="live-dot" />
        <text x="336" y="16.4" text-anchor="middle" font-size="6.8" font-family="system-ui, -apple-system, sans-serif" font-weight="800" letter-spacing="0.7" fill="#fff">LIVE</text>
      </g>
    {/if}

    <!-- 10. Floating Pop Text Feedback -->
    {#each pops as p (p.id)}
      <text
        x={p.x}
        y={p.y}
        text-anchor="middle"
        class="pop"
        class:gold={p.tone === 'gold'}
        class:cyan={p.tone === 'cyan'}
        class:soul={p.tone === 'soul'}
        class:bad={p.tone === 'bad'}
      >
        {p.text}
      </text>
    {/each}
  </svg>
</div>

<style>
  .scene {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 9;
    max-height: 215px;
    background: #14100d;
    border-bottom: 1px solid var(--line);
    overflow: hidden;
    user-select: none;
    -webkit-user-select: none;
  }
  .stage-bg,
  .fx-canvas,
  .stage-svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }
  .stage-bg {
    object-fit: cover;
  }
  .fx-canvas {
    pointer-events: none;
    mix-blend-mode: screen;
  }
  .hot {
    cursor: pointer;
    outline: none;
  }

  /* Animated leader gestures */
  .leader-arm-l, .leader-arm-r {
    transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .leader-arm-l { transform-origin: -7.5px -8.5px; transform: rotate(24deg); }
  .leader-arm-r { transform-origin: 7.5px -8.5px; transform: rotate(-24deg); }
  .leader-group.gesturing .leader-arm-l { transform: rotate(-18deg) translateY(-1px); }
  .leader-group.gesturing .leader-arm-r { transform: rotate(18deg) translateY(-1px); }
  .leader-halo { animation: haloFloat 2.4s ease-in-out infinite alternate; }
  @keyframes haloFloat {
    from { transform: translateY(0); opacity: 0.78; }
    to { transform: translateY(-2px); opacity: 1; }
  }
  .glint { animation: glintPulse 1.3s ease-in-out infinite; }
  @keyframes glintPulse {
    0%, 100% { opacity: 0.55; }
    50% { opacity: 1; }
  }
  .sweat { animation: sweatDrop 1.1s ease-in infinite; }
  @keyframes sweatDrop {
    from { transform: translateY(-2px); opacity: 0.95; }
    to { transform: translateY(7px); opacity: 0; }
  }

  /* Staff & crowd rhythmic motion */
  .wing-staff, .attendee, .balcony-person { animation: gentleBob 1.5s ease-in-out infinite alternate; }
  .attendee.cheering { animation: cheerJump 0.44s ease-in-out infinite alternate !important; }
  @keyframes gentleBob {
    from { transform: translateY(0); }
    to { transform: translateY(-1.2px); }
  }
  @keyframes cheerJump {
    from { transform: translateY(0); }
    to { transform: translateY(-2.8px); }
  }

  .mote { animation: moteFloat 3.6s ease-in-out infinite; }
  @keyframes moteFloat {
    0% { transform: translateY(6px); opacity: 0; }
    25% { opacity: 0.85; }
    100% { transform: translateY(-26px); opacity: 0; }
  }

  .cam-flash { animation: flashPulse 1.3s ease-in-out infinite; }
  @keyframes flashPulse {
    0%, 76%, 100% { opacity: 0.25; }
    82% { opacity: 1; }
  }
  .live-dot { animation: liveBlink 1.1s ease-in-out infinite; }
  @keyframes liveBlink {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.35; }
  }
  .devil { animation: devilLurk 2.4s ease-in-out infinite alternate; }
  @keyframes devilLurk {
    from { filter: drop-shadow(0 0 3px rgba(224, 58, 45, 0.35)); }
    to { filter: drop-shadow(0 0 8px rgba(224, 58, 45, 0.75)); }
  }

  .scene-ev { animation: aislePass linear forwards; }
  .scene-ev.rev { animation-name: aislePassRev; }
  @keyframes aislePass {
    from { transform: translateX(-28px); }
    to { transform: translateX(388px); }
  }
  @keyframes aislePassRev {
    from { transform: translateX(388px); }
    to { transform: translateX(-28px); }
  }

  .flyer {
    offset-rotate: 0deg;
    animation: swoop linear forwards;
  }
  @keyframes swoop {
    from { offset-distance: 0%; }
    to { offset-distance: 100%; }
  }
  .flyer-aura { animation: auraPulse 0.7s ease-in-out infinite alternate; }
  @keyframes auraPulse {
    from { opacity: 0.2; }
    to { opacity: 0.45; }
  }
  .dove-wing {
    transform-origin: 0 -2px;
    animation: wingFlap 0.22s ease-in-out infinite alternate;
  }
  @keyframes wingFlap {
    from { transform: scaleY(1); }
    to { transform: scaleY(-0.65); }
  }
  .rotor { animation: rotorSpin 0.1s linear infinite alternate; }
  @keyframes rotorSpin {
    from { opacity: 0.45; }
    to { opacity: 0.95; }
  }

  .pop {
    font-size: 9.5px;
    font-weight: 800;
    font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
    stroke: #120c08;
    stroke-width: 2.6px;
    paint-order: stroke;
    pointer-events: none;
    animation: popRise 1.2s ease-out forwards;
  }
  .pop.gold { fill: #ffe694; }
  .pop.cyan { fill: #7ceeff; }
  .pop.soul { fill: #fff9db; }
  .pop.bad { fill: #ff7a6b; }
  @keyframes popRise {
    from { transform: translateY(0); opacity: 1; }
    to { transform: translateY(-22px); opacity: 0; }
  }

  .scene.boom { box-shadow: inset 0 0 24px rgba(250, 212, 108, 0.34); }
  .scene.hit { box-shadow: inset 0 0 18px rgba(250, 212, 108, 0.25); }
  .scene.panic { box-shadow: inset 0 0 22px rgba(220, 48, 38, 0.35); }
</style>
