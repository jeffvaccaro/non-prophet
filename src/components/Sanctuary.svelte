<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { game } from '../game/state.svelte';
  import { BOOM_MULT } from '../game/content';
  import { ui } from '../game/ui.svelte';
  import { cosmetics } from '../game/cosmetics.svelte';
  import { tutorial } from '../game/tutorial.svelte';
  import { fmt, money } from '../game/format';

  const s = $derived(game.s);
  const st = $derived(game.stats);
  const o = (id: string) => s.owned[id] ?? 0;

  // ---- earned venue tier: 0 Strip mall, 1 Chapel, 2 Sanctuary, 3 Megachurch Arena, 4 Global Mega-Campus
  const tier = $derived(st.buildingTier);
  const base = import.meta.env.BASE_URL;
  const backdrop = $derived(`${base}art/stage${tier}.jpg`);
  const leaderIdleImg = `${base}art/leader-idle.png`;
  const leaderPreachImg = `${base}art/leader-preach.png`;
  const adversaryImg = `${base}art/adversary.png`;
  const vipDonorImg = `${base}art/vip-donor.png`;
  const reporterImg = `${base}art/reporter.png`;
  const flyDoveImg = `${base}art/fly-dove.png`;
  const flyDroneImg = `${base}art/fly-drone.png`;
  const flyCamImg = `${base}art/fly-cam.png`;
  const seatChairsImg = `${base}art/seat-chairs.png`;
  const seatPewImg = `${base}art/seat-pew.png`;
  const seatArenaImg = `${base}art/seat-arena.png`;
  const crowdCalmImgs = [0, 1, 2, 3].map((i) => `${base}art/crowd-${i}.png`);
  const crowdCheerImgs = [0, 1, 2, 3].map((i) => `${base}art/crowd-cheer-${i}.png`);
  const staffImgs = {
    co: `${base}art/staff-co.png`,
    guitar: `${base}art/staff-guitar.png`,
    keys: `${base}art/staff-keys.png`,
    crew: `${base}art/staff-crew.png`,
  } as const;

  // Exact per-tier geometry anchors aligned to stage0.jpg..stage4.jpg (360×202 space)
  const emblemY = $derived([74, 58, 79, 86, 80][tier]);
  const podiumY = $derived([107, 102, 112, 122, 127][tier]);
  const stageY = $derived([137, 134, 136, 141, 145][tier]);
  const leaderScale = $derived([1.12, 1.06, 0.98, 0.88, 0.84][tier]);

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
  const ministry = $derived(
    o('soup') + o('pantry') + o('shelter') + o('recovery') + o('childcare') + o('counsel') + o('clinic') + o('scholarship') + o('hospital')
  );
  const pastoral = $derived(o('watch') + o('parsonage') + o('suvs') + o('jet') + o('yacht'));
  const saintlyAura = $derived(ministry >= 2 && s.ledger >= 75);
  const paparazziActive = $derived(pastoral >= 4 || (pastoral >= 2 && s.heat >= 60));

  // Illustrated stage-wing cast (Associate Pastor, Praise Band / Youth Guitar, Keyboardist, Worship Vocalist)
  const wingStaff = $derived.by(() => {
    const out: { x: number; y: number; role: 'guitar' | 'keys' | 'co' | 'crew'; w: number; h: number }[] = [];
    const footY = stageY - 1;
    if (o('associate') > 0) out.push({ x: 126, y: footY, role: 'co', w: 22, h: 42 });
    if (o('youthpastor') > 0 || o('band') > 0) out.push({ x: 234, y: footY, role: 'guitar', w: 25, h: 42 });
    if (o('guest') > 0 || o('band') >= 3) out.push({ x: 96, y: footY + 2, role: 'keys', w: 28, h: 42 });
    if (o('megacrew') > 0 || o('band') >= 5) out.push({ x: 264, y: footY + 2, role: 'crew', w: 22, h: 42 });
    return out;
  });
  const tel = $derived(s.telethon && st.telethonLeft > 0 ? s.telethon : null);

  const news = $derived(s.heat >= 50);
  const panic = $derived(s.heat >= 85);
  const devil = $derived(game.spotlightUnlocked && s.temptation >= 10 ? 0.8 + (s.temptation / 100) * 0.55 : 0);

  // ---- Dynamic growing seating rows (3 perspective rows × 4 seats left & right of center aisle, 1:1 aligned to painted 4-seat rows!)
  const seatRows = [
    { y: 157, scale: 0.8, lx: 40, lw: 96, rx: 224, rw: 96, slots: 4 },
    { y: 175, scale: 0.96, lx: 18, lw: 112, rx: 230, rw: 112, slots: 4 },
    { y: 194, scale: 1.12, lx: 2, lw: 124, rx: 234, rw: 124, slots: 4 },
  ];

  const visibleSeatSlots = $derived.by(() => {
    const cap = st.capacity;
    if (cap <= 12) return 8;
    if (cap <= 45) return 12;
    if (cap <= 120) return 16;
    if (cap <= 300) return 20;
    return 24;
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
        list.push({
          x: row.lx + row.lw * (1 - frac),
          y: row.y + (((i + r) % 3) - 1) * 0.6,
          scale: row.scale,
          row: r,
          side: 'L',
          idx,
          variant: (idx + r * 3) % 4,
          hScale: 0.94 + ((idx * 13) % 5) * 0.03,
          tilt: (idx + r) % 2 === 0 ? 1 : -1,
        });
        idx++;
        list.push({
          x: row.rx + row.rw * frac,
          y: row.y + (((i + r + 1) % 3) - 1) * 0.6,
          scale: row.scale,
          row: r,
          side: 'R',
          idx,
          variant: (idx + r * 2 + 1) % 4,
          hScale: 0.94 + ((idx * 11) % 5) * 0.03,
          tilt: (idx + r + 1) % 2 === 0 ? 1 : -1,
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
  let openingFlash = 0; // 0..1 golden curtain-lift flash on Venue Grand Opening
  let pendingConfetti = 0;
  let lastOpeningSeq = ui.grandOpening?.seq ?? 0;

  const cheering = $derived(
    st.booming || game.hypeMult >= 2 || s.pulpitEvent?.kind === 'ovation' || afterglow === 'hit' || gesturing
  );
  const megaHype = $derived(st.booming || game.hypeMult >= 3 || s.pulpitEvent?.kind === 'ovation' || afterglow === 'hit');

  $effect(() => {
    const seq = ui.grandOpening?.seq ?? 0;
    if (seq > lastOpeningSeq) {
      lastOpeningSeq = seq;
      openingFlash = 1;
      preachBloom = 1;
      pendingConfetti += 72;
    }
  });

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

  // Preload & decode dynamic sprites (swoopers, VIP, reporter, adversary, cheering crowd, leader preach)
  // so fast 2-second fly-bys never appear as a blank glow before their PNG finishes downloading!
  onMount(() => {
    const urls = [
      leaderIdleImg,
      leaderPreachImg,
      adversaryImg,
      vipDonorImg,
      reporterImg,
      flyDoveImg,
      flyDroneImg,
      flyCamImg,
      seatChairsImg,
      seatPewImg,
      seatArenaImg,
      ...crowdCalmImgs,
      ...crowdCheerImgs,
      ...Object.values(staffImgs),
    ];
    for (const u of urls) {
      const img = new Image();
      img.src = u;
      img.decode?.().catch(() => {});
    }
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
  interface Confetti {
    x: number;
    y: number;
    vx: number;
    vy: number;
    w: number;
    h: number;
    rot: number;
    vrot: number;
    life: number;
    maxLife: number;
    rgb: [number, number, number];
  }
  interface Strobe {
    x: number;
    y: number;
    life: number;
    maxLife: number;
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
    const confetti: Confetti[] = [];
    const strobes: Strobe[] = [];
    const strobeSpots: [number, number][] = [
      [26, 62],
      [56, 54],
      [304, 54],
      [334, 62],
      [42, 114],
      [318, 114],
    ];
    const confettiPalette: [number, number, number][] = [
      [246, 213, 122],
      [255, 244, 206],
      [227, 179, 65],
      [216, 78, 64],
      [250, 224, 148],
    ];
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
    let nextStrobeIn = 1.1;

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
      const isSaintly = saintlyAura;
      const isPaparazzi = paparazziActive;

      // 0. Warm Ministry Sanctuary Halo Radiance (high ledger + active Ministry!)
      if (isSaintly) {
        const pulse = 0.16 + 0.05 * Math.sin(t * 1.9);
        const rad = 76 * S;
        const sg = ctx.createRadialGradient(180 * S, curEmblemY * S, 2 * S, 180 * S, curEmblemY * S, rad);
        sg.addColorStop(0, `rgba(255,244,200,${(pulse * 1.15).toFixed(3)})`);
        sg.addColorStop(0.5, `rgba(246,213,122,${(pulse * 0.45).toFixed(3)})`);
        sg.addColorStop(1, 'rgba(246,213,122,0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(180 * S, curEmblemY * S, rad, 0, Math.PI * 2);
        ctx.fill();
      }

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

      // 6. Pastoral Paparazzi Camera Flashes glinting in upper windows & wings
      if (isPaparazzi) {
        nextStrobeIn -= dt;
        if (nextStrobeIn <= 0) {
          nextStrobeIn = 1.1 + Math.random() * 1.7;
          const spot = strobeSpots[Math.floor(Math.random() * strobeSpots.length)];
          strobes.push({
            x: spot[0] + (Math.random() - 0.5) * 14,
            y: spot[1] + (Math.random() - 0.5) * 10,
            life: 0,
            maxLife: 0.24,
          });
        }
      }
      for (let i = strobes.length - 1; i >= 0; i--) {
        const fl = strobes[i];
        fl.life += dt;
        if (fl.life >= fl.maxLife) {
          strobes.splice(i, 1);
          continue;
        }
        const p = 1 - fl.life / fl.maxLife;
        const a = p * p;
        const fx = fl.x * S;
        const fy = fl.y * S;
        const r = (14 + (1 - p) * 10) * S;
        const fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, r);
        fg.addColorStop(0, `rgba(255,255,255,${(a * 0.92).toFixed(3)})`);
        fg.addColorStop(0.35, `rgba(204,238,255,${(a * 0.52).toFixed(3)})`);
        fg.addColorStop(1, 'rgba(180,225,255,0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(fx, fy, r, 0, Math.PI * 2);
        ctx.fill();
        // Crisp 4-point lens flare star
        ctx.strokeStyle = `rgba(255,255,255,${(a * 0.85).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(fx - r * 0.85, fy);
        ctx.lineTo(fx + r * 0.85, fy);
        ctx.moveTo(fx, fy - r * 0.85);
        ctx.lineTo(fx, fy + r * 0.85);
        ctx.stroke();
      }

      // 7. Venue Grand-Opening Golden Spotlight Sweep & Confetti Celebration!
      if (pendingConfetti > 0) {
        const count = Math.min(pendingConfetti, 72);
        pendingConfetti -= count;
        for (let i = 0; i < count; i++) {
          confetti.push({
            x: 22 + Math.random() * 316,
            y: -4 + Math.random() * 34,
            vx: (Math.random() - 0.5) * 62,
            vy: 28 + Math.random() * 58,
            w: 2.2 + Math.random() * 2.2,
            h: 1.3 + Math.random() * 1.3,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 11,
            life: 0,
            maxLife: 1.7 + Math.random() * 1.0,
            rgb: confettiPalette[i % confettiPalette.length],
          });
        }
      }
      if (openingFlash > 0.01) {
        openingFlash = Math.max(0, openingFlash - dt * 0.85);
        const fa = openingFlash * openingFlash;
        drawSoftBeam(72, 4, -0.35 + (1 - openingFlash) * 0.55, 215, 0.22, [255, 232, 152], fa * 0.42);
        drawSoftBeam(288, 4, 0.35 - (1 - openingFlash) * 0.55, 215, 0.22, [255, 232, 152], fa * 0.42);
        const og = ctx.createRadialGradient(180 * S, 96 * S, 10 * S, 180 * S, 96 * S, 190 * S);
        og.addColorStop(0, `rgba(255,248,215,${(fa * 0.48).toFixed(3)})`);
        og.addColorStop(0.55, `rgba(246,213,122,${(fa * 0.18).toFixed(3)})`);
        og.addColorStop(1, 'rgba(227,179,65,0)');
        ctx.fillStyle = og;
        ctx.fillRect(0, 0, W, H);
      }
      if (confetti.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        for (let i = confetti.length - 1; i >= 0; i--) {
          const c = confetti[i];
          c.life += dt;
          if (c.life >= c.maxLife || c.y > 212) {
            confetti.splice(i, 1);
            continue;
          }
          c.vy += 32 * dt;
          c.vx *= 0.985;
          c.x += (c.vx + Math.sin(t * 6 + i) * 14) * dt;
          c.y += c.vy * dt;
          c.rot += c.vrot * dt;
          const fade = Math.min(1, (1 - c.life / c.maxLife) * 2.2);
          ctx.save();
          ctx.translate(c.x * S, c.y * S);
          ctx.rotate(c.rot);
          ctx.scale(Math.max(0.25, Math.abs(Math.cos(c.rot * 1.4))), 1);
          ctx.fillStyle = `rgba(${c.rgb[0]},${c.rgb[1]},${c.rgb[2]},${(fade * 0.95).toFixed(3)})`;
          ctx.fillRect((-c.w / 2) * S, (-c.h / 2) * S, c.w * S, c.h * S);
          ctx.restore();
        }
        ctx.restore();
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
    pop(Math.max(66, Math.min(294, x)), 142, r ?? '…', r ? 'gold' : 'bad');
  }

  function tapDevil() {
    tutorial.markTipSeen('rebuke');
    const r = game.rebuke();
    pop(272, 108, r ? `−10 Tempt · ${r}` : `Wait ${Math.ceil(game.cooldownLeft('rebuke'))}s`, r ? 'gold' : 'bad');
  }

  function tapPress() {
    tutorial.markTipSeen('press');
    const r = game.pressConference();
    pop(92, 104, r ? `−12 🚨 Heat! ${r}` : (s.heat < 10 ? 'all quiet' : `Press ready in ${Math.ceil(game.cooldownLeft('press'))}s`), r ? 'cyan' : 'bad');
  }

  function tapPlate(e?: PointerEvent | MouseEvent | KeyboardEvent) {
    tutorial.markTipSeen('swooper');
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
    tutorial.markTipSeen('vip');
    const r = game.tapSceneEvent();
    if (r) pop(180, 128, r.text, r.gold ? 'gold' : 'bad');
  }

  $effect(() => {
    if (st.booming && s.boomTaps >= 8) tutorial.markTipSeen('boom');
  });

  const stageTip = $derived.by(() => {
    if (s.modal || s.ended || tutorial.d.skipped) return null;
    if (st.booming && tutorial.shouldShowTip('boom')) {
      return { text: '⚡ STRUM PREACH FAST! 5× Souls while the Boom lasts!', tone: 'gold' as const };
    }
    if (flyer && tutorial.shouldShowTip('swooper')) {
      return { text: '👆 Tap the flying prize for bonus cash, souls, or −🚨 Heat!', tone: 'gold' as const };
    }
    if (sceneEv?.kind === 'donor' && tutorial.shouldShowTip('vip')) {
      return { text: '👆 Tap the VIP! for a big donor gift!', tone: 'gold' as const };
    }
    if (news && game.cooldownLeft('press') === 0 && tutorial.shouldShowTip('press')) {
      return { text: '👆 Tap PRESS in the left aisle to cool 🚨 Heat (−12)!', tone: 'cool' as const };
    }
    if (devil > 0 && game.cooldownLeft('rebuke') === 0 && tutorial.shouldShowTip('rebuke')) {
      return { text: '👆 Tap REBUKE on the right to push back Temptation!', tone: 'warn' as const };
    }
    return null;
  });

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

    <!-- Soul-Reflective Stage Props: Ministry Banners & Care Crates (left/right walls) -->
    {#if ministry >= 2}
      <g style="pointer-events: none" opacity="0.92">
        <!-- Left Community Outreach Banner -->
        <g transform="translate(24 27)">
          <line x1="-10" y1="0" x2="10" y2="0" stroke={GOLD} stroke-width="1.3" stroke-linecap="round" />
          <path d="M-8,1 H8 V28 L0,35 L-8,28 Z" fill="#6b2320" stroke={GOLD} stroke-width="0.9" />
          <path d="M-5.8,3.2 H5.8 V26.2 L0,31.6 L-5.8,26.2 Z" fill="none" stroke="rgba(246,213,122,0.45)" stroke-width="0.5" />
          <text x="0" y="17.5" text-anchor="middle" font-size="8.2" fill="#ffe6c8">♥</text>
          <line x1="-4" y1="22.5" x2="4" y2="22.5" stroke={GOLD_BRIGHT} stroke-width="0.7" opacity="0.8" />
        </g>
        <!-- Right Community Outreach Banner -->
        <g transform="translate(336 27)">
          <line x1="-10" y1="0" x2="10" y2="0" stroke={GOLD} stroke-width="1.3" stroke-linecap="round" />
          <path d="M-8,1 H8 V28 L0,35 L-8,28 Z" fill="#6b2320" stroke={GOLD} stroke-width="0.9" />
          <path d="M-5.8,3.2 H5.8 V26.2 L0,31.6 L-5.8,26.2 Z" fill="none" stroke="rgba(246,213,122,0.45)" stroke-width="0.5" />
          <text x="0" y="17.5" text-anchor="middle" font-size="8.2" fill="#ffe6c8">♥</text>
          <line x1="-4" y1="22.5" x2="4" y2="22.5" stroke={GOLD_BRIGHT} stroke-width="0.7" opacity="0.8" />
        </g>
      </g>
    {/if}

    {#if ministry >= 3}
      <!-- Stacked Community Food-Drive / Care Crates tucked on left stage edge (clear of PRESS & staff) -->
      <g transform="translate(60 {stageY - 1})" style="pointer-events: none" opacity="0.94">
        <ellipse cx="2" cy="1.8" rx="15" ry="2.6" fill="#000" opacity="0.45" />
        <!-- Lower crate -->
        <rect x="-12" y="-11" width="18" height="11" rx="1" fill="#6a4829" stroke="#2c1a0d" stroke-width="0.8" />
        <line x1="-12" y1="-7.2" x2="6" y2="-7.2" stroke="#3d2513" stroke-width="0.6" />
        <line x1="-12" y1="-3.5" x2="6" y2="-3.5" stroke="#3d2513" stroke-width="0.6" />
        <text x="-3" y="-4" text-anchor="middle" font-size="4.4" font-weight="800" fill="#f7dca4" letter-spacing="0.4">CARE</text>
        <!-- Companion pantry box -->
        <rect x="6" y="-8.5" width="10" height="8.5" rx="0.8" fill="#7c5634" stroke="#2c1a0d" stroke-width="0.75" />
        <text x="11" y="-2.8" text-anchor="middle" font-size="5" fill="#ffb8c6">♥</text>
        <!-- Top crate -->
        <rect x="-8" y="-19" width="14" height="8.2" rx="0.9" fill="#825a34" stroke="#2c1a0d" stroke-width="0.75" />
        <line x1="-8" y1="-15" x2="6" y2="-15" stroke="#472b16" stroke-width="0.55" />
      </g>
    {/if}

    <!-- Soul-Reflective Stage Props: Pastoral Velvet VIP Stanchion Ropes (framing front stage wings!) -->
    {#if pastoral >= 2}
      <g transform="translate(0 {stageY + 2})" style="pointer-events: none" opacity="0.95">
        <!-- Left VIP Velvet Rope -->
        <g transform="translate(70 0)">
          <path d="M0,-9 Q21,-1 42,-9" fill="none" stroke="#3d0b12" stroke-width="3.2" stroke-linecap="round" />
          <path d="M0,-9 Q21,-1 42,-9" fill="none" stroke="#b8242e" stroke-width="2" stroke-linecap="round" />
          <path d="M2,-9.3 Q21,-2.2 40,-9.3" fill="none" stroke="#ff9aa2" stroke-width="0.55" opacity="0.6" />
          <!-- Left brass posts -->
          <ellipse cx="0" cy="1.2" rx="3.4" ry="1.1" fill={GOLD} stroke={INK} stroke-width="0.5" />
          <rect x="-0.9" y="-11" width="1.8" height="12" fill={GOLD} stroke={INK} stroke-width="0.4" />
          <circle cx="0" cy="-11.4" r="1.9" fill={GOLD_BRIGHT} stroke={INK} stroke-width="0.45" />
          <ellipse cx="42" cy="1.2" rx="3.4" ry="1.1" fill={GOLD} stroke={INK} stroke-width="0.5" />
          <rect x="41.1" y="-11" width="1.8" height="12" fill={GOLD} stroke={INK} stroke-width="0.4" />
          <circle cx="42" cy="-11.4" r="1.9" fill={GOLD_BRIGHT} stroke={INK} stroke-width="0.45" />
        </g>
        <!-- Right VIP Velvet Rope -->
        <g transform="translate(248 0)">
          <path d="M0,-9 Q21,-1 42,-9" fill="none" stroke="#3d0b12" stroke-width="3.2" stroke-linecap="round" />
          <path d="M0,-9 Q21,-1 42,-9" fill="none" stroke="#b8242e" stroke-width="2" stroke-linecap="round" />
          <path d="M2,-9.3 Q21,-2.2 40,-9.3" fill="none" stroke="#ff9aa2" stroke-width="0.55" opacity="0.6" />
          <!-- Right brass posts -->
          <ellipse cx="0" cy="1.2" rx="3.4" ry="1.1" fill={GOLD} stroke={INK} stroke-width="0.5" />
          <rect x="-0.9" y="-11" width="1.8" height="12" fill={GOLD} stroke={INK} stroke-width="0.4" />
          <circle cx="0" cy="-11.4" r="1.9" fill={GOLD_BRIGHT} stroke={INK} stroke-width="0.45" />
          <ellipse cx="42" cy="1.2" rx="3.4" ry="1.1" fill={GOLD} stroke={INK} stroke-width="0.5" />
          <rect x="41.1" y="-11" width="1.8" height="12" fill={GOLD} stroke={INK} stroke-width="0.4" />
          <circle cx="42" cy="-11.4" r="1.9" fill={GOLD_BRIGHT} stroke={INK} stroke-width="0.45" />
        </g>
      </g>
    {/if}

    <!-- 1. Illustrated Art Deco Stage-Wing Cast (Associate Pastor, Guitarist, Keyboardist, Worship Vocalist) -->
    {#each wingStaff as stf (stf.role)}
      <g transform="translate({stf.x} {stf.y}) scale({leaderScale * 0.9})" style="pointer-events: none" filter="url(#warmRim)">
        <ellipse cx="0" cy="0" rx="10" ry="2.4" fill="#000" opacity="0.46" />
        <g class="wing-staff" style:animation-duration={bob}>
          <image
            href={staffImgs[stf.role]}
            x={-stf.w / 2}
            y={-stf.h + 1}
            width={stf.w}
            height={stf.h}
            preserveAspectRatio="xMidYMax meet"
          />
        </g>
      </g>
    {/each}

    <!-- 2. Illustrated Charismatic Leader at the Center Pulpit (tap to Preach!) -->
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
      <!-- Floating Halo (soft glowing ring or sunburst crown when high integrity or custom halo unlocked) -->
      {#if hasHalo}
        {#if cosmetics.s.halo === 'crown'}
          <path
            d="M-8,-38.5 L-6,-44 L-2.5,-40.5 L0,-45.5 L2.5,-40.5 L6,-44 L8,-38.5 Z"
            fill="rgba(255,216,107,0.28)"
            stroke="#ffd86b"
            stroke-width="1.35"
            stroke-linejoin="round"
            class="leader-halo"
          />
        {:else}
          <ellipse
            cx="0"
            cy="-39.5"
            rx="9"
            ry="2.4"
            fill="none"
            stroke={cosmetics.s.halo === 'neon' ? '#63f5ff' : cosmetics.s.halo === 'prism' ? '#ff9de2' : GOLD_BRIGHT}
            stroke-width="1.5"
            class="leader-halo"
          />
        {/if}
      {/if}

      <!-- Illustrated Art Deco Leader sprite swapping live between Idle (mic) & Preaching (arms wide)! -->
      <g filter="url(#warmRim)" class="leader-sprite-wrap">
        {#if gesturing || megaHype}
          <image href={leaderPreachImg} x="-22.5" y="-37.5" width="45" height="38" preserveAspectRatio="xMidYMax meet" />
        {:else}
          <image href={leaderIdleImg} x="-14.5" y="-37.5" width="29" height="38" preserveAspectRatio="xMidYMax meet" />
        {/if}
        {#if watch}
          <circle cx={gesturing || megaHype ? 16.5 : 8.5} cy={gesturing || megaHype ? -15 : -8} r="1.8" fill={GOLD_BRIGHT} class="glint" />
        {/if}
      </g>

      <!-- Sweat drop when Heat >= 70 -->
      {#if s.heat >= 70}
        <path d="M8.5,-30 Q10,-27.5 8.5,-26.5 Q7,-27.5 8.5,-30 Z" fill="#8ce0ff" class="sweat" />
      {/if}

      <!-- Subtle podium cap lip so leader stands authentically BEHIND the painted lectern (gilded when Pastoral >= 1!) -->
      {#if pastoral >= 1}
        <rect x="-14.2" y="-1.9" width="28.4" height="4.4" rx="1.1" fill="#5b3a12" stroke={GOLD_BRIGHT} stroke-width="0.95" />
        <line x1="-12" y1="0.3" x2="12" y2="0.3" stroke={GOLD_BRIGHT} stroke-width="0.65" opacity="0.9" />
        <polygon points="0,-1.4 2.1,0.3 0,2 -2.1,0.3" fill={GOLD_BRIGHT} />
      {:else}
        <rect x="-13.5" y="-1.5" width="27" height="3.6" rx="1" fill="#3a2314" stroke={GOLD} stroke-width="0.6" opacity="0.94" />
      {/if}
      <!-- Generous tap hitbox -->
      <rect x="-22" y="-38" width="44" height="42" fill="transparent" />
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

    <!-- 4. Dynamic Growing Painted Floor Seating & Illustrated Rear-View Congregation (Back-to-Front Perspective!) -->
    {#each seatRows as row, rIdx}
      {@const rowSeats = seatList.filter((seat) => seat.row === rIdx && seat.idx < visibleSeatSlots)}
      {#if rowSeats.length > 0}
        {@const leftRowHas = rowSeats.some((x) => x.side === 'L')}
        {@const rightRowHas = rowSeats.some((x) => x.side === 'R')}
        {@const seatImg = hasArenaSeats ? seatArenaImg : hasPews ? seatPewImg : seatChairsImg}
        {@const seatH = (hasArenaSeats ? 26 : hasPews ? 23 : 27) * row.scale}

        <!-- Grounded floor shadows beneath each seating row -->
        {#if leftRowHas}
          <ellipse cx={row.lx + row.lw / 2} cy={row.y + 8 * row.scale} rx={row.lw * 0.52} ry={3.2 * row.scale} fill="#000" opacity="0.42" style="pointer-events: none" />
        {/if}
        {#if rightRowHas}
          <ellipse cx={row.rx + row.rw / 2} cy={row.y + 8 * row.scale} rx={row.rw * 0.52} ry={3.2 * row.scale} fill="#000" opacity="0.42" style="pointer-events: none" />
        {/if}

        <!-- Painted Rear-View Congregants seated right behind each backrest (heads & raised arms rise cleanly above!) -->
        {#each rowSeats as seat (seat.idx)}
          {#if seat.idx < occupiedSlots}
            {@const raiseHands = megaHype || (cheering && seat.idx % 2 === 0)}
            {@const checkPhone = afterglow === 'flop' && seat.idx % 2 === 1}
            {@const spriteHref = raiseHands ? crowdCheerImgs[seat.variant % 4] : crowdCalmImgs[seat.variant % 4]}
            {@const spW = raiseHands ? 28 : 22}
            {@const spH = raiseHands ? 30 : 25}
            <g
              class="hot"
              transform="translate({seat.x} {seat.y}) scale({seat.scale} {seat.scale * seat.hScale})"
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
                <g transform="scale({seat.tilt} 1)">
                  <image
                    href={spriteHref}
                    x={-spW / 2}
                    y={raiseHands ? -25.5 : -20.5}
                    width={spW}
                    height={spH}
                    preserveAspectRatio="xMidYMax meet"
                  />
                </g>
                <!-- Glowing blue phone screen during a Flop sermon -->
                {#if checkPhone}
                  <rect x="4.2" y="-11.5" width="3.2" height="4.6" rx="0.7" fill="#9ee6ff" stroke={INK} stroke-width="0.45" />
                {/if}
              </g>
            </g>
          {/if}
        {/each}

        <!-- Painted Art Deco Seating Backrests in front of lower waists so congregants sit authentically IN the seats! -->
        {#if leftRowHas}
          <image
            href={seatImg}
            x={row.lx}
            y={row.y - seatH * 0.52}
            width={row.lw}
            height={seatH}
            preserveAspectRatio="none"
            style="pointer-events: none"
          />
        {/if}
        {#if rightRowHas}
          <image
            href={seatImg}
            x={row.rx}
            y={row.y - seatH * 0.52}
            width={row.rw}
            height={seatH}
            preserveAspectRatio="none"
            style="pointer-events: none"
          />
        {/if}
      {/if}
    {/each}

    <!-- Greet ready pill tucked cleanly above the left crowd (shifts right when Press is in the left aisle!) -->
    {#if greetReady && s.congregation >= 4 && !s.ended}
      {@const gx = news ? 70 : 34}
      <g class="hot" onpointerdown={(e) => { e.preventDefault(); tapCrowd(gx + 22); }} role="button" tabindex="0" aria-label="Greet the room" onkeydown={key(() => tapCrowd(gx + 22))}>
        <rect x={gx - 6} y="126" width="56" height="24" fill="transparent" />
        <rect x={gx} y="132" width="44" height="12.5" rx="6.2" fill="rgba(18,11,14,0.86)" stroke={GOLD} stroke-width="0.75" />
        <text x={gx + 22} y="140.8" text-anchor="middle" font-size="6.2" font-weight="700" fill={GOLD_BRIGHT}>👋 Greet</text>
      </g>
    {/if}

    <!-- 5. High-Heat Sneaky Press Photographer in the Left Aisle (single-tap to host Press Conference: −12 Heat!) -->
    {#if news}
      {@const pressCd = Math.ceil(game.cooldownLeft('press'))}
      <g class="hot press-cam" transform="translate(34 130)" onpointerdown={(e) => { e.preventDefault(); tapPress(); }} role="button" tabindex="0" aria-label="Host press conference" onkeydown={key(tapPress)}>
        <rect x="-24" y="-36" width="48" height="54" fill="transparent" />
        <ellipse cx="0" cy="14" rx="13" ry="3" fill="#000" opacity="0.52" />
        <image href={reporterImg} x="-17" y="-22" width="34" height="38" preserveAspectRatio="xMidYMax meet" opacity={pressCd > 0 ? 0.65 : 1} />
        <circle cx="9.5" cy="-10" r="2.6" fill="#e0f2fe" class="cam-flash" />
        {#if pressCd === 0}
          <rect x="-22" y="-32" width="44" height="10.5" rx="5" fill={CRIMSON} stroke="#ffb3a7" stroke-width="0.8" />
          <text x="0" y="-24.8" text-anchor="middle" font-size="5.2" font-weight="800" fill="#fff">PRESS −12🚨</text>
        {:else}
          <rect x="-20" y="-32" width="40" height="10" rx="5" fill="rgba(26,18,18,0.86)" stroke="#7a5250" stroke-width="0.7" />
          <text x="0" y="-25.2" text-anchor="middle" font-size="5.1" font-weight="700" fill="#c9a8a4">PRESS {pressCd}s</text>
        {/if}
      </g>
    {/if}

    <!-- 6. The Adversary lurking in the right shadowed wing (single-tap to Rebuke!) -->
    {#if devil > 0}
      {@const rebCd = Math.ceil(game.cooldownLeft('rebuke'))}
      <g
        class="hot devil"
        transform="translate(324 132) scale({Math.min(1.08, devil * 0.85)})"
        onpointerdown={(e) => { e.preventDefault(); tapDevil(); }}
        role="button"
        tabindex="0"
        aria-label="Rebuke the Adversary"
        onkeydown={key(tapDevil)}
      >
        <rect x="-24" y="-40" width="48" height="58" fill="transparent" />
        <ellipse cx="0" cy="14" rx="14" ry="3.2" fill="#000" opacity="0.56" />
        <circle cx="0" cy="-6" r="21" fill="#c92a22" opacity="0.24" />
        <image href={adversaryImg} x="-19" y="-28" width="38" height="44" preserveAspectRatio="xMidYMax meet" />
        {#if rebCd === 0}
          <rect x="-20" y="-38" width="40" height="10" rx="5" fill="#2b0c10" stroke="#ff7a6b" stroke-width="0.7" />
          <text x="0" y="-31.2" text-anchor="middle" font-size="5.3" font-weight="800" fill="#ffd2cc">REBUKE</text>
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
            <g transform="translate(0 134) scale({sceneEv.reverse ? -1 : 1} 1)">
              <circle cx="0" cy="-4" r="22" fill={GOLD} opacity="0.22" />
              <image href={vipDonorImg} x="-20" y="-26" width="40" height="42" preserveAspectRatio="xMidYMax meet" />
              <g transform="scale({sceneEv.reverse ? -1 : 1} 1)">
                <rect x="-15" y="-34" width="30" height="10" rx="5" fill={GOLD} stroke={INK} stroke-width="0.7" />
                <text x="0" y="-27.2" text-anchor="middle" font-size="6" font-weight="900" fill={INK}>VIP!</text>
              </g>
            </g>
          {:else if sceneEv.kind === 'reporter'}
            <g transform="translate(0 136) scale({sceneEv.reverse ? -1 : 1} 1)">
              <circle cx="0" cy="-4" r="20" fill="#ff5533" opacity="0.22" />
              <image href={reporterImg} x="-19" y="-25" width="38" height="40" preserveAspectRatio="xMidYMax meet" />
              <circle cx="10" cy="-12" r="2.6" fill="#fff" class="cam-flash" />
              <g transform="scale({sceneEv.reverse ? -1 : 1} 1)">
                <rect x="-24" y="-34" width="48" height="10.5" rx="5" fill={CRIMSON} stroke="#ffb3a7" stroke-width="0.7" />
                <text x="0" y="-26.8" text-anchor="middle" font-size="5.5" font-weight="800" fill="#fff">TAP! PRESS</text>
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

    <!-- Pre-warm SVG image pipeline for fast-spawning dynamic sprites (0ms render on first fly-by!) -->
    <g opacity="0" style="pointer-events: none" aria-hidden="true">
      <image href={leaderPreachImg} x="0" y="0" width="1" height="1" />
      <image href={adversaryImg} x="0" y="0" width="1" height="1" />
      <image href={vipDonorImg} x="0" y="0" width="1" height="1" />
      <image href={reporterImg} x="0" y="0" width="1" height="1" />
      <image href={flyDoveImg} x="0" y="0" width="1" height="1" />
      <image href={flyDroneImg} x="0" y="0" width="1" height="1" />
      <image href={flyCamImg} x="0" y="0" width="1" height="1" />
      {#each crowdCheerImgs as href}
        <image {href} x="0" y="0" width="1" height="1" />
      {/each}
      {#each Object.values(staffImgs) as href}
        <image {href} x="0" y="0" width="1" height="1" />
      {/each}
    </g>

    <!-- 8. Fast Swooping Indoor Fly-Bys (Illustrated Dove, Offering Drone, Broadcast Spider-Cam!) -->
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
          <circle cx="0" cy="0" r={cosmetics.has('halo-neon') ? 36 : 26} fill="transparent" />
          <circle cx="0" cy="0" r={flyer.elite ? 19 : 16.5} fill={auraColor} opacity={fReward === 'cash' ? 0.22 : 0.34} class="flyer-aura" />

          <g transform="scale({flyer.dir ?? (flyer.x1 >= flyer.x0 ? 1 : -1)} 1)">
            {#if fSprite === 'drone'}
              <image href={flyDroneImg} x="-22" y="-17" width="44" height="32" preserveAspectRatio="xMidYMid meet" />
            {:else if fSprite === 'cam'}
              <image href={flyCamImg} x="-21" y="-17" width="42" height="34" preserveAspectRatio="xMidYMid meet" />
            {:else}
              <image href={flyDoveImg} x="-21" y="-18" width="42" height="36" preserveAspectRatio="xMidYMid meet" />
            {/if}
          </g>

          <g transform="translate(0 17)">
            <circle cx="0" cy="0" r="6.2" fill={fReward === 'heat' ? '#177e99' : GOLD} stroke={INK} stroke-width="0.9" />
            <text x="0" y="2.3" text-anchor="middle" font-size="6.4" font-weight="900" fill={fReward === 'heat' ? '#fff' : INK}>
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

  <!-- Layer D: Unobstructed High-Stage Jumbotron HUD during Soul Booms & Live Telethons (always above your strumming hand!) -->
  {#if st.booming}
    <div class="stage-hud boom-hud" aria-live="polite">
      <div class="sh-top">
        <b>⚡ SOUL BOOM ×{BOOM_MULT}</b>
        <span class="sh-time">{(st.boomLeft / game.speed).toFixed(1)}s</span>
      </div>
      <div class="sh-pills">
        <span class="sh-now">🔥 <b>{s.boomTaps}</b> clicks</span>
        <span class="sh-rec" class:beaten={game.boomBeatPb}>
          {#if game.boomBeatPb}
            🏆 <b>NEW RECORD!</b>{#if game.boomPrevRecord > 0} (was {game.boomPrevRecord}){/if}
          {:else if game.boomPrevRecord > 0}
            🏆 Beat: <b>{game.boomPrevRecord}</b>
          {:else}
            🏆 First Record!
          {/if}
        </span>
      </div>
      <div class="sh-msg">{s.boomText}</div>
      <div class="sh-bar"><div style:width="{Math.min(100, (st.boomLeft / (game.boomDuration * game.speed)) * 100)}%"></div></div>
    </div>
  {:else if tel}
    <div class="stage-hud tel-hud" aria-live="polite">
      <div class="sh-top">
        <b>📺 LIVE TELETHON · PLEDGE MATCH!</b>
        <span class="sh-time">{tel.taps}/{tel.goal} · {(st.telethonLeft / game.speed).toFixed(1)}s</span>
      </div>
      <div class="sh-bar tel"><div style:width="{Math.min(100, (tel.taps / Math.max(1, tel.goal)) * 100)}%"></div></div>
    </div>
  {/if}

  {#if stageTip}
    <div class="stage-tip {stageTip.tone}" aria-live="polite">{stageTip.text}</div>
  {/if}

  <!-- Layer E: 2.5s Ceremonial Venue Grand-Opening Reveal (non-blocking!) -->
  {#if ui.grandOpening}
    {@const op = ui.grandOpening}
    {#key op.seq}
      <div class="grand-opening" aria-live="polite">
        <div class="ribbon-stage" aria-hidden="true">
          <div class="ribbon-half left"></div>
          <div class="ribbon-half right"></div>
          <div class="ribbon-snip">✂️</div>
        </div>
        <div class="go-marquee">
          <div class="go-kicker">✨ GRAND OPENING ✨</div>
          <div class="go-title">{op.icon} {op.name}</div>
        </div>
      </div>
    {/key}
  {/if}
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
  .stage-tip {
    position: absolute;
    left: 50%;
    bottom: 6px;
    transform: translateX(-50%);
    max-width: 92%;
    pointer-events: none;
    z-index: 6;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 0.68rem;
    font-weight: 700;
    line-height: 1.25;
    text-align: center;
    white-space: normal;
    background: rgba(20, 15, 10, 0.92);
    border: 1px solid rgba(246, 213, 122, 0.75);
    color: #fff3cf;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.6);
    animation: tipBob 1.3s ease-in-out infinite;
  }
  .stage-tip.cool {
    background: rgba(12, 24, 34, 0.92);
    border-color: rgba(110, 225, 255, 0.8);
    color: #c8f6ff;
  }
  .stage-tip.warn {
    background: rgba(42, 12, 14, 0.92);
    border-color: rgba(255, 120, 105, 0.8);
    color: #ffd0c7;
  }
  @keyframes tipBob {
    0%, 100% { transform: translate(-50%, 0); }
    50% { transform: translate(-50%, -2px); }
  }
  .fx-canvas {
    pointer-events: none;
    mix-blend-mode: screen;
  }
  .hot {
    cursor: pointer;
    outline: none;
  }

  /* Animated illustrated leader pose lift */
  .leader-sprite-wrap {
    transform-origin: 0px 0px;
    transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .leader-group.gesturing .leader-sprite-wrap {
    transform: translateY(-1.5px) scale(1.04);
  }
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

  /* Unobstructed High-Stage Jumbotron HUD (sits way above the Preach button so strumming fingers never block it!) */
  .stage-hud {
    position: absolute;
    top: 6px;
    left: 8px;
    right: 8px;
    z-index: 6;
    pointer-events: none;
    padding: 6px 10px 7px;
    border-radius: 10px;
    backdrop-filter: blur(5px);
    -webkit-backdrop-filter: blur(5px);
  }
  .boom-hud {
    background: linear-gradient(180deg, rgba(24, 16, 8, 0.88), rgba(18, 12, 6, 0.82));
    border: 1.5px solid #f6d57a;
    box-shadow: 0 4px 18px rgba(0, 0, 0, 0.65), 0 0 18px rgba(246, 206, 98, 0.38);
  }
  .tel-hud {
    background: linear-gradient(180deg, rgba(14, 46, 28, 0.9), rgba(10, 30, 20, 0.84));
    border: 1.5px solid #7ee39b;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.6), 0 0 16px rgba(108, 232, 156, 0.35);
  }
  .sh-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    font-size: 0.74rem;
    letter-spacing: 0.08em;
    color: #ffe488;
  }
  .tel-hud .sh-top { color: #9effc2; }
  .sh-time {
    font-size: 0.84rem;
    font-weight: 800;
    color: #fff6cf;
    font-variant-numeric: tabular-nums;
  }
  .sh-pills {
    display: flex;
    gap: 6px;
    margin: 4px 0 3px;
  }
  .sh-now,
  .sh-rec {
    flex: 1;
    text-align: center;
    padding: 3px 7px;
    border-radius: 7px;
    font-size: 0.78rem;
    font-variant-numeric: tabular-nums;
    background: rgba(12, 8, 5, 0.78);
    border: 1px solid rgba(246, 213, 122, 0.42);
    color: #fff3c9;
  }
  .sh-now b {
    font-size: 1rem;
    color: #ffe380;
  }
  .sh-rec b {
    font-size: 0.88rem;
    color: #ffe380;
  }
  .sh-rec.beaten {
    background: rgba(28, 108, 58, 0.85);
    border-color: #8bf0a8;
    color: #e8ffef;
    box-shadow: 0 0 12px rgba(126, 227, 155, 0.5);
  }
  .sh-rec.beaten b { color: #a6ffc5; }
  .sh-msg {
    font-size: 0.66rem;
    color: #f3e4c2;
    opacity: 0.9;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .sh-bar {
    height: 4px;
    margin-top: 4px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.16);
    overflow: hidden;
  }
  .sh-bar div {
    height: 100%;
    background: linear-gradient(90deg, #e3b341, #fff3b8);
    transition: width 0.08s linear;
  }
  .sh-bar.tel div {
    background: linear-gradient(90deg, #5ce08e, #ffe07a);
  }

  /* Ceremonial 2.5s Venue Grand-Opening Reveal (non-blocking) */
  .grand-opening {
    position: absolute;
    inset: 0;
    z-index: 8;
    pointer-events: none;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    animation: goFade 2.55s ease-out forwards;
  }
  .ribbon-stage {
    position: absolute;
    left: 0;
    right: 0;
    top: 56%;
    height: 16px;
    transform: translateY(-50%);
    overflow: hidden;
  }
  .ribbon-half {
    position: absolute;
    top: 2px;
    width: 50%;
    height: 12px;
    background: linear-gradient(180deg, #c9332b, #8c1c19 65%, #5c100f);
    border-top: 1.5px solid #f6d57a;
    border-bottom: 1.5px solid #f6d57a;
    box-shadow: 0 3px 10px rgba(0, 0, 0, 0.55);
  }
  .ribbon-half.left {
    left: 0;
    transform-origin: left center;
    animation: ribbonLeft 1.25s cubic-bezier(0.22, 1, 0.36, 1) 0.14s forwards;
  }
  .ribbon-half.right {
    right: 0;
    transform-origin: right center;
    animation: ribbonRight 1.25s cubic-bezier(0.22, 1, 0.36, 1) 0.14s forwards;
  }
  .ribbon-snip {
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%) scale(0.7);
    font-size: 1.15rem;
    filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.8));
    animation: snipPop 0.7s ease-out forwards;
  }
  .go-marquee {
    position: relative;
    padding: 8px 18px 9px;
    border-radius: 10px;
    background: linear-gradient(180deg, rgba(30, 20, 12, 0.94), rgba(16, 11, 8, 0.92));
    border: 1.5px solid #f6d57a;
    box-shadow:
      0 6px 24px rgba(0, 0, 0, 0.72),
      0 0 26px rgba(246, 213, 122, 0.48),
      inset 0 0 0 2px rgba(246, 213, 122, 0.16);
    text-align: center;
    animation: marqueePop 2.5s cubic-bezier(0.18, 0.95, 0.3, 1) forwards;
  }
  .go-kicker {
    font-size: 0.6rem;
    font-weight: 800;
    letter-spacing: 0.22em;
    color: #ffe48f;
    text-transform: uppercase;
  }
  .go-title {
    margin-top: 2px;
    font-size: 0.98rem;
    font-weight: 800;
    letter-spacing: 0.04em;
    color: #fff8e2;
    text-shadow: 0 2px 8px rgba(0, 0, 0, 0.75);
  }
  @keyframes ribbonLeft {
    0% { transform: translateX(0) rotate(0deg); opacity: 1; }
    35% { transform: translateX(-18%) rotate(-6deg); opacity: 0.95; }
    100% { transform: translateX(-108%) rotate(-14deg); opacity: 0; }
  }
  @keyframes ribbonRight {
    0% { transform: translateX(0) rotate(0deg); opacity: 1; }
    35% { transform: translateX(18%) rotate(6deg); opacity: 0.95; }
    100% { transform: translateX(108%) rotate(14deg); opacity: 0; }
  }
  @keyframes snipPop {
    0% { opacity: 0; transform: translate(-50%, -50%) scale(0.5) rotate(-25deg); }
    25% { opacity: 1; transform: translate(-50%, -50%) scale(1.25) rotate(0deg); }
    65% { opacity: 1; transform: translate(-50%, -50%) scale(1.05) rotate(10deg); }
    100% { opacity: 0; transform: translate(-50%, -65%) scale(0.8); }
  }
  @keyframes marqueePop {
    0% { opacity: 0; transform: translateY(12px) scale(0.86); }
    14% { opacity: 1; transform: translateY(0) scale(1.03); }
    22% { opacity: 1; transform: translateY(0) scale(1); }
    82% { opacity: 1; transform: translateY(0) scale(1); }
    100% { opacity: 0; transform: translateY(-8px) scale(0.96); }
  }
  @keyframes goFade {
    0%, 84% { opacity: 1; }
    100% { opacity: 0; }
  }
</style>
