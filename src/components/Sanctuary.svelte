<script lang="ts">
  import { onDestroy } from 'svelte';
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

  // Exact per-tier geometry anchors aligned to stage0.jpg..stage4.jpg (360×202 coordinate space)
  const emblemY = $derived([74, 58, 79, 86, 80][tier]);
  const podiumY = $derived([107, 102, 112, 122, 127][tier]);
  const stageY = $derived([137, 134, 136, 141, 145][tier]);
  const leaderScale = $derived([1.0, 0.94, 0.86, 0.72, 0.68][tier]);

  // Visual upgrades reflected directly inside the room
  const lights = $derived(o('lights'));
  const hasPyro = $derived(o('pyro') > 0);
  const hasFog = $derived(o('fog') > 0 || lights >= 2 || st.booming);
  const hasBroadcast = $derived(o('podcast') > 0 || o('tv') > 0 || o('network') > 0);
  const hasPews = $derived(o('pews') > 0 || tier >= 1);
  const hasArenaSeats = $derived(tier >= 3 || o('overflow') > 0 || o('balcony') > 0);
  const hasBalconyRoom = $derived(tier >= 2);
  const watch = $derived(o('watch') > 0);
  const hasHalo = $derived(s.ledger >= 55 || cosmetics.s.halo !== 'classic');
  const ministry = $derived(o('soup') + o('pantry') + o('shelter') + o('recovery') + o('childcare') + o('counsel') + o('clinic') + o('hospital'));

  // Staff on stage wings (Associate, Youth, Guest, Mega-Crew)
  const wingStaff = $derived.by(() => {
    const out: { x: number; y: number; role: 'guitar' | 'keys' | 'co' | 'crew'; dir: number }[] = [];
    const baseY = stageY - 12;
    if (o('associate') > 0) out.push({ x: 132, y: baseY, role: 'co', dir: 1 });
    if (o('youthpastor') > 0) out.push({ x: 228, y: baseY, role: 'guitar', dir: -1 });
    if (o('guest') > 0) out.push({ x: 108, y: baseY + 2, role: 'keys', dir: 1 });
    if (o('megacrew') > 0) out.push({ x: 252, y: baseY + 2, role: 'crew', dir: -1 });
    return out;
  });

  const news = $derived(s.heat >= 50);
  const panic = $derived(s.heat >= 85);
  const devil = $derived(game.spotlightUnlocked && s.temptation >= 10 ? 0.8 + (s.temptation / 100) * 0.55 : 0);

  // ---- Dynamic growing seating rows (3 perspective rows on left + right of center aisle)
  // Row 0 = front (closest to stage), Row 1 = mid, Row 2 = foreground (closest to viewer)
  const seatRows = [
    { y: 155, scale: 0.78, lx: 46, lw: 92, rx: 222, rw: 92, slots: 5 },
    { y: 173, scale: 0.94, lx: 24, lw: 106, rx: 230, rw: 106, slots: 6 },
    { y: 193, scale: 1.12, lx: 4, lw: 118, rx: 238, rw: 118, slots: 6 },
  ];

  // How many floor seat slots exist based on capacity purchases (12 chairs -> ~6 slots; grows to all 34 floor slots!)
  const visibleSeatSlots = $derived.by(() => {
    const cap = st.capacity;
    if (cap <= 12) return 6;
    if (cap <= 35) return 10;
    if (cap <= 80) return 16;
    if (cap <= 220) return 22;
    if (cap <= 700) return 28;
    return 34;
  });

  // How many people actually occupy the seats right now
  const occupiedSlots = $derived.by(() => {
    if (s.congregation < 1) return 0;
    const fillRatio = Math.min(1, s.congregation / Math.max(st.capacity, 1));
    const minVisible = Math.min(visibleSeatSlots, Math.max(1, Math.floor(s.congregation)));
    return Math.max(minVisible, Math.min(visibleSeatSlots, Math.round(fillRatio * visibleSeatSlots)));
  });

  // Balcony crowd silhouettes in Tier 2-4
  const balconyHeads = $derived.by(() => {
    if (!hasBalconyRoom) return 0;
    const ratio = Math.min(1, s.congregation / Math.max(st.capacity, 1));
    const bonus = o('balcony') > 0 ? 4 : 0;
    return Math.min(12, Math.floor(ratio * 8) + bonus);
  });

  // Build deterministic list of seat coordinates (front-to-back, alternating left & right of aisle)
  const seatList = $derived.by(() => {
    const list: { x: number; y: number; scale: number; row: number; side: 'L' | 'R'; idx: number }[] = [];
    let idx = 0;
    for (let r = 0; r < seatRows.length; r++) {
      const row = seatRows[r];
      for (let i = 0; i < row.slots; i++) {
        const frac = (i + 0.5) / row.slots;
        // Left side fills from aisle outward, Right side fills from aisle outward
        list.push({ x: row.lx + row.lw * (1 - frac), y: row.y, scale: row.scale, row: r, side: 'L', idx: idx++ });
        list.push({ x: row.rx + row.rw * frac, y: row.y, scale: row.scale, row: r, side: 'R', idx: idx++ });
      }
    }
    return list;
  });

  // Quantized bob speed so tapping Preach never resets CSS animations on every click
  const bob = $derived(s.faith >= 75 ? '0.85s' : s.faith >= 40 ? '1.45s' : '2.25s');

  // Pulse & leader gesture trigger on manual + auto preaches (throttled for smooth 60fps)
  let pulseKey = $state(0);
  let gesturing = $state(false);
  let lastPulseAt = 0;
  let lastPulseCount = game.s.taps + game.s.autoPreaches;
  let gestureTimer: ReturnType<typeof setTimeout> | null = null;

  $effect(() => {
    const n = s.taps + s.autoPreaches;
    if (n > lastPulseCount) {
      const now = performance.now();
      if (now - lastPulseAt >= 260) {
        pulseKey++;
        lastPulseAt = now;
        gesturing = true;
        if (gestureTimer) clearTimeout(gestureTimer);
        gestureTimer = setTimeout(() => (gesturing = false), 340);
      }
    }
    lastPulseCount = n;
  });

  const sign = $derived(s.churchName.toUpperCase().slice(0, 26));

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

  const flyer = $derived(s.flyer && st.plateLeft > 0 ? s.flyer : null);
  const sceneEv = $derived(s.sceneEvent && st.sceneEventLeft > 0 ? s.sceneEvent : null);
  const greetReady = $derived(game.cooldownLeft('greet') === 0);
  const sinceSunday = $derived(s.ageSeconds - s.lastSundayAt);
  const afterglow = $derived(sinceSunday >= 0 && sinceSunday < 6 ? s.lastQuality : null);
  const cheering = $derived(
    st.booming || game.hypeMult >= 2 || s.pulpitEvent?.kind === 'ovation' || afterglow === 'hit' || gesturing
  );
  const megaHype = $derived(st.booming || game.hypeMult >= 3 || s.pulpitEvent?.kind === 'ovation' || afterglow === 'hit');

  // Cohesive Art Deco warm stage palette
  const INK = '#16100c';
  const GOLD = '#e3b341';
  const GOLD_BRIGHT = '#fae094';
  const CREAM = '#efe4cf';
  const CRIMSON = '#8c2a22';
  const HAIR = ['#1d1510', '#4a3222', '#8a6842', '#d2c6b6', '#2c1c18', '#613825', '#3a2b20'];
  const COAT = ['#4c2c46', '#2e4054', '#7a572a', '#6e3430', '#395241', '#5a4634', '#41355c', '#7c4c38'];
  const SKIN = ['#f0d6b8', '#d4a373', '#a67249', '#6e472d', '#e8c49e', '#8c5a3c'];
  const hairAt = (i: number) => HAIR[(i * 5 + 1) % HAIR.length];
  const coatAt = (i: number) => COAT[(i * 3 + 2) % COAT.length];
  const skinAt = (i: number) => SKIN[(i * 7) % SKIN.length];
</script>

<div class="scene" class:panic class:boom={st.booming} class:hit={afterglow === 'hit'} class:flop={afterglow === 'flop'}>
  <svg viewBox="0 0 360 202" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Inside your sanctuary">
    <defs>
      <radialGradient id="stageBoomGlow" cx="0.5" cy="0.38" r="0.62">
        <stop offset="0%" stop-color="#ffe89c" stop-opacity="0.36" />
        <stop offset="60%" stop-color="#e3b341" stop-opacity="0.1" />
        <stop offset="100%" stop-color="#e3b341" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="stageFogGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#efe4cf" stop-opacity="0" />
        <stop offset="50%" stop-color="#d8c3ff" stop-opacity="0.28" />
        <stop offset="100%" stop-color="#fae094" stop-opacity="0" />
      </linearGradient>
      <linearGradient id="pyroGrad" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stop-color="#fff4c4" stop-opacity="0.98" />
        <stop offset="45%" stop-color="#ffb638" stop-opacity="0.88" />
        <stop offset="100%" stop-color="#ff4d1a" stop-opacity="0" />
      </linearGradient>
      <radialGradient id="spotFloor" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0%" stop-color="#fff2b8" stop-opacity="0.4" />
        <stop offset="100%" stop-color="#e3b341" stop-opacity="0" />
      </radialGradient>
    </defs>

    <!-- 1. Painted Art Deco Interior Stage Backdrop (stage0..stage4) -->
    <image href={backdrop} x="0" y="0" width="360" height="202" preserveAspectRatio="xMidYMid slice" />

    <!-- Subtle lighting atmosphere wash (dims slightly on flop/scandal, warms radiantly on Booms & Hits) -->
    {#if afterglow === 'flop'}
      <rect width="360" height="202" fill="#0d0e1a" opacity="0.26" style="pointer-events: none" />
    {:else if panic}
      <rect width="360" height="202" fill="#2a0808" opacity="0.22" style="pointer-events: none" />
    {/if}
    {#if st.booming || game.hypeMult >= 3}
      <rect width="360" height="202" fill="url(#stageBoomGlow)" style="pointer-events: none" />
    {/if}

    <!-- Stage backdrop hotspot → Build → Venue -->
    <rect x="64" y="18" width="232" height={stageY - 22} fill="transparent" class="hot" onclick={() => ui.show('church')} role="button" tabindex="0" aria-label="Venue upgrades" onkeydown={key(() => ui.show('church'))} />

    <!-- 2. Sweeping Volumetric Concert Spotlights (lights > 0) -->
    {#if lights > 0 || st.booming}
      {@const beamAlpha = Math.min(0.55, 0.2 + lights * 0.06 + (st.booming ? 0.14 : 0))}
      <g class="beams" style="mix-blend-mode: screen; pointer-events: none" opacity={beamAlpha}>
        <polygon points="86,10 156,158 214,158" fill="#c39bff" class="beam b1" />
        <polygon points="274,10 146,158 204,158" fill="#fae094" class="beam b2" />
        {#if lights >= 2 || st.booming}
          <polygon points="180,8 128,158 232,158" fill="#fff2b8" class="beam b3" />
        {/if}
        {#if lights >= 4 || st.booming}
          <polygon points="44,18 228,162 284,162" fill="#e3b341" class="beam b4" />
          <polygon points="316,18 76,162 132,162" fill="#b48cff" class="beam b5" />
        {/if}
      </g>
    {/if}

    <!-- 3. Sunburst Preach Pulse & Broadcast Signal Rings behind the stage emblem -->
    {#if hasBroadcast}
      <g transform="translate(180 {emblemY})" style="pointer-events: none">
        <circle r="10" fill="none" stroke={GOLD} stroke-width="1.2" class="sig-wave w1" />
        <circle r="10" fill="none" stroke="#c39bff" stroke-width="0.9" class="sig-wave w2" />
      </g>
    {/if}
    {#key pulseKey}
      {#if pulseKey > 0}
        <circle cx="180" cy={emblemY} r="8" fill="none" stroke={GOLD_BRIGHT} stroke-width="1.8" class="pulse" />
      {/if}
    {/key}

    <!-- 4. Stage Wing Staff (Co-Leader, Youth Guitar, Keys, Worship Crew) -->
    {#each wingStaff as stf (stf.role)}
      <g transform="translate({stf.x} {stf.y}) scale({leaderScale * 0.88})" style="pointer-events: none">
        <g class="wing-staff" style:animation-duration={bob}>
          <ellipse cx="0" cy="14" rx="8" ry="2.2" fill="#000" opacity="0.35" />
          <!-- Shoulders & blazer -->
          <path d="M-7,1 C-6,-2 6,-2 7,1 L8,13 H-8 Z" fill={stf.role === 'guitar' ? '#3b4a5e' : stf.role === 'keys' ? '#4e3552' : '#3a2d24'} stroke={INK} stroke-width="0.8" />
          <circle cx="0" cy="-6" r="4.2" fill={stf.role === 'guitar' ? '#e8c49e' : '#d4a373'} stroke={INK} stroke-width="0.7" />
          <path d="M-4,-7.5 C-3,-11.5 3,-11.5 4,-7.5 Z" fill="#2a1c15" />
          {#if stf.role === 'guitar'}
            <!-- Acoustic guitar across chest -->
            <ellipse cx="2" cy="7" rx="4.2" ry="3.2" fill="#c9853b" stroke={INK} stroke-width="0.7" />
            <line x1="-8" y1="1" x2="3" y2="6.5" stroke="#5a3519" stroke-width="1.6" />
          {:else if stf.role === 'keys'}
            <!-- Stage keyboard stand -->
            <rect x="-9" y="6" width="18" height="3.2" rx="0.8" fill="#1e1a18" stroke={GOLD} stroke-width="0.5" />
            <line x1="-7" y1="7.5" x2="7" y2="7.5" stroke={CREAM} stroke-width="1" stroke-dasharray="1.4 0.8" />
          {:else}
            <!-- Raised hand + lapel mic -->
            <line x1={stf.dir * 6} y1="2" x2={stf.dir * 10} y2="-5" stroke={CREAM} stroke-width="1.8" stroke-linecap="round" />
          {/if}
        </g>
      </g>
    {/each}

    <!-- 5. Animated Leader at the Center Pulpit (tap to Preach!) -->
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
      <!-- Spotlight halo behind leader during Booms / Fervor -->
      {#if megaHype}
        <circle cx="0" cy="-12" r="24" fill="url(#spotFloor)" style="pointer-events: none" />
      {/if}

      <!-- Floating Halo (when high integrity or custom halo unlocked) -->
      {#if hasHalo}
        <ellipse
          cx="0"
          cy="-29"
          rx="8.5"
          ry="2.5"
          fill="none"
          stroke={cosmetics.s.halo === 'neon' ? '#63f5ff' : cosmetics.s.halo === 'prism' ? '#ff9de2' : GOLD_BRIGHT}
          stroke-width="1.6"
          class="leader-halo"
        />
      {/if}

      <!-- Animated preaching arms (throw up triumphantly on taps, Booms, Ovations!) -->
      <g class="leader-arm-l">
        <path d="M-7,-7 L-17,-18" stroke={CREAM} stroke-width="3.6" stroke-linecap="round" />
        <path d="M-7,-7 L-17,-18" stroke={INK} stroke-width="0.7" fill="none" />
        <circle cx="-18" cy="-19" r="2.2" fill="#e8c49e" stroke={INK} stroke-width="0.6" />
      </g>
      <g class="leader-arm-r">
        <path d="M7,-7 L17,-18" stroke={CREAM} stroke-width="3.6" stroke-linecap="round" />
        <circle cx="18" cy="-19" r="2.2" fill="#e8c49e" stroke={INK} stroke-width="0.6" />
        {#if watch}
          <!-- Gleaming gold watch on raised wrist! -->
          <circle cx="15.5" cy="-16.5" r="1.7" fill={GOLD_BRIGHT} stroke="#7a520d" stroke-width="0.5" class="glint" />
        {/if}
      </g>

      <!-- Cream-and-gold tailored suit torso -->
      <path d="M-10,-9 C-8.5,-13 8.5,-13 10,-9 L11,2 H-11 Z" fill={CREAM} stroke={INK} stroke-width="0.9" />
      <!-- Gold vest & tie -->
      <polygon points="-3.2,-11 3.2,-11 2.2,1 -2.2,1" fill={GOLD} stroke="#8a6216" stroke-width="0.5" />
      <polygon points="-1.1,-11 1.1,-11 0.8,-3 0,-1 -0.8,-3" fill="#c99322" />
      <!-- Head & expressive hair -->
      <ellipse cx="0" cy="-18.5" rx="5.6" ry="6.2" fill="#e8c49e" stroke={INK} stroke-width="0.85" />
      <path d="M-5.6,-19.5 C-5.8,-25.5 5.8,-25.5 5.6,-19.5 C3.5,-22 -3.5,-22 -5.6,-19.5 Z" fill="#2c221c" />
      <!-- Megawatt smile & eyes -->
      <circle cx="-2" cy="-18.5" r="0.85" fill={INK} />
      <circle cx="2" cy="-18.5" r="0.85" fill={INK} />
      {#if s.pulpitEvent?.kind === 'hotmic' || panic}
        <!-- Wide-eyed 'uh oh' mouth on Hot Mic or high Heat! -->
        <ellipse cx="0" cy="-14.8" rx="1.6" ry="1.8" fill="#5a1814" />
      {:else}
        <path d="M-2.4,-15.5 Q0,-13.4 2.4,-15.5" fill="#fff" stroke={INK} stroke-width="0.65" />
      {/if}

      <!-- Sweat drops when Heat >= 70 -->
      {#if s.heat >= 70}
        <path d="M7.5,-21 Q9,-18.5 7.5,-17.5 Q6,-18.5 7.5,-21 Z" fill="#8ce0ff" class="sweat" />
      {/if}

      <!-- Crisp podium top cap so the leader stands authentically BEHIND the painted lectern -->
      <rect x="-13" y="-1" width="26" height="4" rx="1" fill="#5e3b1f" stroke={GOLD} stroke-width="0.7" />
      <rect x="-15" y="-20" width="30" height="24" fill="transparent" />
    </g>

    <!-- 6. Drifting Stage Fog / Mist -->
    {#if hasFog}
      <rect x="30" y={stageY - 12} width="300" height="22" fill="url(#stageFogGrad)" class="fog-drift" style="pointer-events: none" />
    {/if}

    <!-- 7. Stage Pyro Spark Fountains (pyro > 0) -->
    {#if hasPyro}
      {@const pyroScale = megaHype ? 1.45 : 1}
      {#each [96, 134, 226, 264] as px, idx}
        {#if idx === 0 || idx === 3 || o('pyro') >= 2 || megaHype}
          <g transform="translate({px} {stageY - 1}) scale(1 {pyroScale})" style="pointer-events: none">
            <ellipse cx="0" cy="0" rx="5.5" ry="1.8" fill="#ff9e2c" opacity="0.75" />
            <polygon points="-4,0 0,-28 4,0" fill="url(#pyroGrad)" class="pyro-plume" style:animation-delay="{idx * 0.14}s" />
            <circle cx="-3" cy="-14" r="1.1" fill="#fff7cc" class="pyro-spark" style:animation-delay="{idx * 0.18}s" />
            <circle cx="2.5" cy="-20" r="1.2" fill="#ffd25a" class="pyro-spark" style:animation-delay="{idx * 0.27 + 0.1}s" />
            <circle cx="0" cy="-26" r="0.95" fill="#fff" class="pyro-spark" style:animation-delay="{idx * 0.22 + 0.25}s" />
          </g>
        {/if}
      {/each}
    {/if}

    <!-- 8. Upper Balcony Crowd Silhouettes (Tier 2–4 as congregation grows) -->
    {#if hasBalconyRoom && balconyHeads > 0}
      <g style="pointer-events: none" opacity="0.88">
        {#each Array(balconyHeads) as _, i}
          {@const leftSide = i % 2 === 0}
          {@const idx = Math.floor(i / 2)}
          {@const bx = leftSide ? 14 + idx * 12 : 346 - idx * 12}
          {@const by = tier === 2 ? 78 + (idx % 2) * 4 : tier === 3 ? 86 + (idx % 3) * 14 : 92 + (idx % 3) * 13}
          <g class="balcony-person" style:animation-duration={bob} style:animation-delay="{(i * 0.19) % 1.2}s">
            <circle cx={bx} cy={by - 3} r="2.6" fill="#231822" stroke={GOLD} stroke-width="0.45" />
            <path d="M{bx - 3.6},{by + 4} C{bx - 3.6},{by} {bx + 3.6},{by} {bx + 3.6},{by + 4} Z" fill="#1b121a" />
            {#if megaHype && i % 2 === 0}
              <line x1={bx + (leftSide ? 2 : -2)} y1={by + 1} x2={bx + (leftSide ? 4 : -4)} y2={by - 7} stroke={GOLD_BRIGHT} stroke-width="1" stroke-linecap="round" />
            {/if}
          </g>
        {/each}
      </g>
    {/if}

    <!-- 9. Rising Golden Energy Motes & Community Hearts -->
    {#if st.net > 0 || megaHype || ministry > 0}
      <g style="pointer-events: none" opacity={megaHype ? 0.95 : 0.6}>
        {#each [64, 112, 152, 208, 248, 296] as mx, idx}
          <circle cx={mx} cy={144 - (idx % 3) * 16} r={idx % 2 === 0 ? 1.6 : 1.1} fill={GOLD_BRIGHT} class="mote" style:animation-delay="{idx * 0.55}s" />
        {/each}
        {#if ministry > 0}
          <text x="34" y="132" font-size="6.5" fill="#ff9bb3" class="mote" style:animation-delay="0.4s">♥</text>
          <text x="326" y="132" font-size="6.5" fill="#ff9bb3" class="mote" style:animation-delay="1.4s">♥</text>
        {/if}
      </g>
    {/if}

    <!-- 10. Dynamic Growing Floor Seating & Animated Crowd (Back-to-Front Perspective Rows!) -->
    {#each seatRows as row, rIdx}
      {@const rowSeats = seatList.filter((seat) => seat.row === rIdx && seat.idx < visibleSeatSlots)}
      {#if rowSeats.length > 0}
        <!-- Draw Wooden Pews or Plush Arena Benches if owned; otherwise individual Folding Chairs! -->
        {#if hasPews || hasArenaSeats}
          {@const leftRowHas = rowSeats.some((x) => x.side === 'L')}
          {@const rightRowHas = rowSeats.some((x) => x.side === 'R')}
          {@const benchFill = hasArenaSeats ? '#5d212b' : '#6c4223'}
          {@const benchTop = hasArenaSeats ? '#8a3441' : '#8e5a31'}
          {#if leftRowHas}
            <g style="pointer-events: none">
              <rect x={row.lx} y={row.y - 4} width={row.lw} height={7 * row.scale} rx="1.6" fill={benchFill} stroke={INK} stroke-width="0.9" />
              <rect x={row.lx + 1} y={row.y - 4} width={row.lw - 2} height={2.3 * row.scale} rx="0.8" fill={benchTop} />
              <line x1={row.lx + 2} y1={row.y - 4} x2={row.lx + row.lw - 2} y2={row.y - 4} stroke={GOLD} stroke-width="0.55" opacity="0.65" />
            </g>
          {/if}
          {#if rightRowHas}
            <g style="pointer-events: none">
              <rect x={row.rx} y={row.y - 4} width={row.rw} height={7 * row.scale} rx="1.6" fill={benchFill} stroke={INK} stroke-width="0.9" />
              <rect x={row.rx + 1} y={row.y - 4} width={row.rw - 2} height={2.3 * row.scale} rx="0.8" fill={benchTop} />
              <line x1={row.rx + 2} y1={row.y - 4} x2={row.rx + row.rw - 2} y2={row.y - 4} stroke={GOLD} stroke-width="0.55" opacity="0.65" />
            </g>
          {/if}
        {:else}
          <!-- Humble metal Folding Chairs (Tier 0 early game — visibly multiplies as you buy Chairs!) -->
          {#each rowSeats as seat (seat.idx)}
            <g transform="translate({seat.x} {seat.y}) scale({seat.scale})" style="pointer-events: none">
              <line x1="-5" y1="-6" x2="-6" y2="5" stroke="#6f7378" stroke-width="1.2" />
              <line x1="5" y1="-6" x2="6" y2="5" stroke="#6f7378" stroke-width="1.2" />
              <rect x="-5.5" y="-6.5" width="11" height="5.5" rx="1.4" fill="#9a9da1" stroke={INK} stroke-width="0.7" />
              <rect x="-4.5" y="-5.5" width="9" height="1.5" fill="#c7cacd" opacity="0.6" />
            </g>
          {/each}
        {/if}

        <!-- Animated Seated Attendees filling the row -->
        {#each rowSeats as seat (seat.idx)}
          {#if seat.idx < occupiedSlots}
            {@const raiseHands = megaHype || (cheering && seat.idx % 2 === 0)}
            {@const checkPhone = afterglow === 'flop' && seat.idx % 2 === 1}
            <g
              class="hot"
              transform="translate({seat.x} {seat.y - 2}) scale({seat.scale})"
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
                style:animation-delay="{(seat.idx * 0.13) % 1.3}s"
              >
                <!-- Raised cheering hands! -->
                {#if raiseHands}
                  <line x1="-5.5" y1="-3" x2="-8.2" y2="-13" stroke={skinAt(seat.idx)} stroke-width="2" stroke-linecap="round" />
                  {#if seat.idx % 3 !== 0}
                    <line x1="5.5" y1="-3" x2="8.2" y2="-13.5" stroke={skinAt(seat.idx)} stroke-width="2" stroke-linecap="round" />
                  {/if}
                {/if}
                <!-- Shoulders / back of jacket (warm rim-light from stage) -->
                <path d="M-6.5,5 L-5.8,-3.5 C-4,-6.5 4,-6.5 5.8,-3.5 L6.5,5 Z" fill={coatAt(seat.idx)} stroke={INK} stroke-width="0.75" />
                <path d="M-5.2,-3.8 C-3.2,-6.1 3.2,-6.1 5.2,-3.8" fill="none" stroke={GOLD_BRIGHT} stroke-width="0.6" opacity="0.45" />
                <!-- Head & Hair (back-3/4 silhouette) -->
                <circle cx="0" cy="-9" r="4.1" fill={skinAt(seat.idx)} stroke={INK} stroke-width="0.7" />
                <path d="M-4.2,-8.8 C-4.4,-14 4.4,-14 4.2,-8.8 C3.6,-5.8 -3.6,-5.8 -4.2,-8.8 Z" fill={hairAt(seat.idx)} />
                <!-- Glowing phone screen during a Flop sermon! -->
                {#if checkPhone}
                  <rect x="3.5" y="-6.5" width="3" height="4.2" rx="0.5" fill="#9ee6ff" stroke={INK} stroke-width="0.4" />
                {/if}
              </g>
            </g>
          {/if}
        {/each}
      {/if}
    {/each}

    <!-- Greet ready indicator above front crowd -->
    {#if greetReady && s.congregation >= 4 && !s.ended}
      <g class="hot" onclick={() => tapCrowd(78)} role="button" tabindex="0" aria-label="Greet the room" onkeydown={key(() => tapCrowd(78))}>
        <rect x="44" y="132" width="44" height="12" rx="6" fill={INK} opacity="0.82" stroke={GOLD} stroke-width="0.8" />
        <text x="66" y="140.5" text-anchor="middle" font-size="6.4" font-weight="700" fill={GOLD_BRIGHT}>👋 Greet</text>
      </g>
    {/if}

    <!-- 11. High-Heat Sneaky Press Photographer in the Left Aisle (tap to spin Press Conference!) -->
    {#if news}
      <g class="hot press-cam" transform="translate(36 126)" onclick={tapPress} role="button" tabindex="0" aria-label="Hold press conference" onkeydown={key(tapPress)}>
        <ellipse cx="0" cy="14" rx="10" ry="2.6" fill="#000" opacity="0.45" />
        <path d="M-6,12 L-5,0 C-4,-3 4,-3 5,0 L6,12 Z" fill="#2c333d" stroke={INK} stroke-width="0.8" />
        <circle cx="0" cy="-6" r="4.2" fill="#e8c49e" stroke={INK} stroke-width="0.75" />
        <rect x="-5" y="-10.5" width="10" height="2.4" rx="0.8" fill="#4f4337" stroke={INK} stroke-width="0.6" />
        <!-- Big press camera + pulsing flashbulb -->
        <rect x="3" y="-7.5" width="8.5" height="6" rx="1" fill="#18181b" stroke="#9ca3af" stroke-width="0.6" />
        <circle cx="11.5" cy="-4.5" r="2.2" fill="#e0f2fe" class="cam-flash" />
        <rect x="-15" y="-21" width="32" height="9.5" rx="4.5" fill={CRIMSON} stroke="#ffb3a7" stroke-width="0.7" />
        <text x="1" y="-14.3" text-anchor="middle" font-size="5.3" font-weight="800" fill="#fff">PRESS</text>
      </g>
    {/if}

    <!-- 12. The Adversary lurking in the right shadowed wing (tap to Rebuke!) -->
    {#if devil > 0}
      <g
        class="hot devil"
        transform="translate(324 128) scale({Math.min(1.15, devil * 0.85)})"
        onclick={tapDevil}
        role="button"
        tabindex="0"
        aria-label="Rebuke the Adversary"
        onkeydown={key(tapDevil)}
      >
        <circle cx="0" cy="-6" r="17" fill="#c92a22" opacity="0.2" />
        <path d="M-6,12 L-5.5,-3 C-4.5,-6 4.5,-6 5.5,-3 L6,12 Z" fill="#171014" stroke="#ff6a57" stroke-width="0.8" />
        <polygon points="-1.5,-5 1.5,-5 0,2" fill={CREAM} />
        <line x1="0" y1="-4.5" x2="0" y2="1.5" stroke={CRIMSON} stroke-width="1.2" />
        <ellipse cx="0" cy="-11" rx="4.5" ry="5.2" fill="#171014" stroke="#ff6a57" stroke-width="0.7" />
        <path d="M-3,-15 C-5.5,-21 -6.5,-21.5 -3.5,-22.5 C-2.5,-19.5 -1.2,-17 -1.2,-15.5 Z" fill="#e03a2d" />
        <path d="M3,-15 C5.5,-21 6.5,-21.5 3.5,-22.5 C2.5,-19.5 1.2,-17 1.2,-15.5 Z" fill="#e03a2d" />
        <circle cx="-1.6" cy="-11.5" r="1.1" fill={GOLD_BRIGHT} />
        <circle cx="1.6" cy="-11.5" r="1.1" fill={GOLD_BRIGHT} />
        {#if game.cooldownLeft('rebuke') === 0}
          <rect x="-20" y="-33" width="40" height="10" rx="5" fill="#2b0c10" stroke="#ff7a6b" stroke-width="0.7" />
          <text x="0" y="-26.2" text-anchor="middle" font-size="5.3" font-weight="800" fill="#ffd2cc">REBUKE</text>
        {/if}
      </g>
    {/if}

    <!-- 13. Passing Aisle / Auditorium Events (VIP Donor, Ambush Reporter, Smoky Bait Envelope) -->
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
            <!-- VIP Major Donor striding down the front aisle with gleaming golden briefcase -->
            <g transform="translate(0 132) scale({sceneEv.reverse ? -1 : 1} 1)">
              <circle cx="0" cy="0" r="18" fill={GOLD} opacity="0.16" />
              <path d="M-7,12 L-6,-2 C-4,-5 4,-5 6,-2 L7,12 Z" fill="#1b1c22" stroke={GOLD_BRIGHT} stroke-width="0.9" />
              <circle cx="0" cy="-9" r="4.5" fill="#f0d6b8" stroke={INK} stroke-width="0.7" />
              <rect x="6" y="2" width="11" height="8" rx="1.4" fill={GOLD} stroke="#614209" stroke-width="0.8" />
              <text x="11.5" y="8" text-anchor="middle" font-size="5.8" font-weight="900" fill={INK}>$</text>
              <g transform="scale({sceneEv.reverse ? -1 : 1} 1)">
                <rect x="-15" y="-24" width="30" height="10" rx="5" fill={GOLD} stroke={INK} stroke-width="0.7" />
                <text x="0" y="-17.2" text-anchor="middle" font-size="6" font-weight="900" fill={INK}>VIP!</text>
              </g>
            </g>
          {:else if sceneEv.kind === 'reporter'}
            <!-- Ambush Reporter sprinting across the front aisle with flashing lens -->
            <g transform="translate(0 134) scale({sceneEv.reverse ? -1 : 1} 1)">
              <circle cx="0" cy="0" r="16" fill="#ff5533" opacity="0.18" />
              <path d="M-6,12 L-5,-2 C-4,-5 4,-5 5,-2 L6,12 Z" fill="#8c6d46" stroke={INK} stroke-width="0.8" />
              <circle cx="0" cy="-9" r="4.2" fill="#e8c49e" stroke={INK} stroke-width="0.7" />
              <rect x="4" y="-8" width="8" height="5.5" rx="1" fill="#18181b" stroke="#cbd5e1" stroke-width="0.6" />
              <circle cx="12" cy="-5.2" r="2.2" fill="#fff" class="cam-flash" />
              <g transform="scale({sceneEv.reverse ? -1 : 1} 1)">
                <rect x="-24" y="-25" width="48" height="10.5" rx="5" fill={CRIMSON} stroke="#ffb3a7" stroke-width="0.7" />
                <text x="0" y="-17.8" text-anchor="middle" font-size="5.5" font-weight="800" fill="#fff">TAP! PRESS</text>
              </g>
            </g>
          {:else}
            <!-- Mysterious crimson wax-sealed envelope drifting past -->
            <g transform="translate(0 108)">
              <circle cx="0" cy="0" r="17" fill="#c92a22" opacity="0.2" />
              <rect x="-12" y="-7.5" width="24" height="15" rx="2" fill="#f3e6cc" stroke="#8c2a22" stroke-width="1.2" />
              <polyline points="-12,-7.5 0,2 12,-7.5" fill="none" stroke="#8c2a22" stroke-width="1.1" />
              <circle cx="0" cy="2" r="2.6" fill="#b3261e" />
              <text x="0" y="-11" text-anchor="middle" font-size="5.5" font-weight="800" fill="#ffb8ad">DON'T TOUCH?</text>
            </g>
          {/if}
        </g>
      {/key}
    {/if}

    <!-- 14. Fast Swooping Indoor Fly-Bys (Release Dove, Golden Offering Drone, Broadcast Spider-Cam) -->
    <!-- Reward Glow Cues: Gold = Cash, Cool Cyan = Remove Heat + Cash, Ivory Starburst = Souls Surge + Cash -->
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
          <!-- Generous tap hitbox + glowing reward halo -->
          <circle cx="0" cy="0" r="22" fill="transparent" />
          <circle cx="0" cy="0" r={flyer.elite ? 15.5 : 13.5} fill={auraColor} opacity={fReward === 'cash' ? 0.24 : 0.34} class="flyer-aura" />
          <circle cx="0" cy="0" r={flyer.elite ? 14 : 12} fill="none" stroke={auraColor} stroke-width={fReward === 'cash' ? 0.9 : 1.35} opacity="0.85" />

          <g transform="scale({flyer.dir ?? (flyer.x1 >= flyer.x0 ? 1 : -1)} 1)">
            {#if fSprite === 'drone'}
              <!-- Golden Offering Quadcopter Drone with dangling cash/reward satchel -->
              <line x1="-13" y1="-4.5" x2="13" y2="-4.5" stroke="#2c241c" stroke-width="1.8" stroke-linecap="round" />
              <ellipse cx="-12.5" cy="-6.2" rx="5.5" ry="1.3" fill={auraColor} opacity="0.9" class="rotor" />
              <ellipse cx="12.5" cy="-6.2" rx="5.5" ry="1.3" fill={auraColor} opacity="0.9" class="rotor" />
              <rect x="-7.5" y="-4" width="15" height="6" rx="2.8" fill={CREAM} stroke={INK} stroke-width="0.9" />
              <circle cx="0" cy="-1" r="2" fill={auraColor} />
              <line x1="0" y1="2" x2="0" y2="6.5" stroke={GOLD} stroke-width="1" />
              <rect x="-5.5" y="6" width="11" height="8" rx="2" fill={fReward === 'heat' ? '#177e99' : GOLD} stroke={INK} stroke-width="0.8" />
            {:else if fSprite === 'cam'}
              <!-- Overhead Broadcast Spider-Cam gliding on studio rig -->
              <line x1="-14" y1="-9" x2="0" y2="-4" stroke="#9ca3af" stroke-width="0.7" opacity="0.75" />
              <line x1="14" y1="-9" x2="0" y2="-4" stroke="#9ca3af" stroke-width="0.7" opacity="0.75" />
              <rect x="-8.5" y="-5.5" width="15" height="10" rx="2.2" fill="#23252b" stroke={auraColor} stroke-width="1.1" />
              <polygon points="6.5,-3 12,-5.5 12,4.5 6.5,2" fill="#18191e" stroke={auraColor} stroke-width="0.8" />
              <circle cx="11.5" cy="-0.5" r="2.2" fill="#9ee6ff" />
              <!-- Blinking red tally light -->
              <circle cx="-4.5" cy="-2.2" r="1.5" fill="#ff3b30" class="live-dot" />
            {:else}
              <!-- Stylized Indoor Release Dove with flapping wings -->
              <path d="M-11,1 C-6,-4 3,-4 9,-1 C12,-1 13,1 10,3 C4,5 -5,5 -11,1 Z" fill="#fffdf7" stroke={INK} stroke-width="0.8" />
              <path d="M-3,-2 C-8,-14 2,-15 5,-3 Z" fill="#fff6e0" stroke={INK} stroke-width="0.75" class="dove-wing" />
              <polygon points="10,-1 14,0.2 10,1.5" fill={GOLD} />
              <circle cx="8" cy="-0.6" r="0.85" fill={INK} />
              <!-- Dangling offering tag -->
              <circle cx="0" cy="7.5" r="4" fill={fReward === 'heat' ? '#38bdf8' : GOLD} stroke={INK} stroke-width="0.75" />
            {/if}
          </g>

          <!-- Crisp tiny reward icon badge so player instantly spots PR Heat-Drop vs Souls vs Cash -->
          <g transform="translate(0 {fSprite === 'drone' ? 10 : 8})">
            <text x="0" y="2.2" text-anchor="middle" font-size="6.4" font-weight="900" fill={INK}>
              {fReward === 'heat' ? '🧊' : fReward === 'souls' ? '✦' : '$'}
            </text>
          </g>
        </g>
      {/key}
    {/if}

    <!-- 15. Clean Studio Header & Live Broadcast Overlay -->
    <!-- Venue name pill top-left -->
    <g style="pointer-events: none">
      <rect x="8" y="7" width={Math.min(182, sign.length * 4.9 + 18)} height="13.5" rx="6.5" fill="rgba(16,12,9,0.72)" stroke="rgba(227,179,65,0.45)" stroke-width="0.75" />
      <text x="16" y="16" font-size="6.1" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-weight="700" letter-spacing="0.6" fill={GOLD_BRIGHT}>{sign}</text>
    </g>

    <!-- ● LIVE Broadcast Bug & Subtle Viewfinder Corners when Podcast / TV / Network is owned -->
    {#if hasBroadcast}
      <g class="hot" onclick={() => ui.show('generator')} role="button" tabindex="0" aria-label="Broadcast upgrades" onkeydown={key(() => ui.show('generator'))}>
        <!-- Viewfinder corner ticks -->
        <path d="M8,28 V18 M352,28 V18 M8,194 H18 M8,194 V184 M352,194 H342 M352,194 V184" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="1.1" style="pointer-events: none" />
        <!-- ● LIVE badge -->
        <rect x="308" y="7" width="44" height="14" rx="4" fill="rgba(24,10,12,0.85)" stroke="#ff5247" stroke-width="0.9" />
        <circle cx="317" cy="14" r="2.7" fill="#ff3b30" class="live-dot" />
        <text x="336" y="16.4" text-anchor="middle" font-size="6.8" font-family="system-ui, -apple-system, sans-serif" font-weight="800" letter-spacing="0.7" fill="#fff">LIVE</text>
      </g>
    {/if}

    <!-- 16. Floating Pop Text Feedback (Cash, Souls, −Heat, Greet, Rebuke) -->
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
  svg {
    display: block;
    width: 100%;
    height: 100%;
  }
  .hot {
    cursor: pointer;
    outline: none;
  }

  /* Volumetric stage spotlights */
  .beam {
    transform-origin: 180px 10px;
  }
  .b1 { transform-origin: 86px 10px; animation: sweepA 6.4s ease-in-out infinite alternate; }
  .b2 { transform-origin: 274px 10px; animation: sweepB 7.2s ease-in-out infinite alternate; }
  .b3 { transform-origin: 180px 8px; animation: sweepC 5.2s ease-in-out infinite alternate; }
  .b4 { transform-origin: 44px 18px; animation: sweepA 8.1s ease-in-out infinite alternate-reverse; }
  .b5 { transform-origin: 316px 18px; animation: sweepB 7.8s ease-in-out infinite alternate-reverse; }
  @keyframes sweepA { from { transform: rotate(-13deg); } to { transform: rotate(15deg); } }
  @keyframes sweepB { from { transform: rotate(13deg); } to { transform: rotate(-15deg); } }
  @keyframes sweepC { from { transform: rotate(-7deg); opacity: 0.5; } to { transform: rotate(7deg); opacity: 0.9; } }

  /* Sunburst preach pulse & broadcast signal waves */
  .pulse {
    animation: pulseRing 0.55s ease-out forwards;
    transform-box: fill-box;
    transform-origin: center;
  }
  @keyframes pulseRing {
    from { r: 8; opacity: 0.95; stroke-width: 2.2; }
    to { r: 58; opacity: 0; stroke-width: 0.4; }
  }
  .sig-wave {
    animation: sigOut 2.8s ease-out infinite;
  }
  .sig-wave.w2 { animation-delay: 1.4s; }
  @keyframes sigOut {
    from { r: 10; opacity: 0.65; }
    to { r: 52; opacity: 0; }
  }

  /* Animated leader at pulpit */
  .leader-arm-l, .leader-arm-r {
    transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .leader-arm-l { transform-origin: -7px -7px; transform: rotate(22deg); }
  .leader-arm-r { transform-origin: 7px -7px; transform: rotate(-22deg); }
  .leader-group.gesturing .leader-arm-l { transform: rotate(-16deg) translateY(-1px); }
  .leader-group.gesturing .leader-arm-r { transform: rotate(16deg) translateY(-1px); }
  .leader-halo { animation: haloFloat 2.4s ease-in-out infinite alternate; }
  @keyframes haloFloat {
    from { transform: translateY(0); opacity: 0.82; }
    to { transform: translateY(-2.2px); opacity: 1; }
  }
  .glint { animation: glintPulse 1.4s ease-in-out infinite; }
  @keyframes glintPulse {
    0%, 100% { opacity: 0.65; }
    50% { opacity: 1; }
  }
  .sweat { animation: sweatDrop 1.1s ease-in infinite; }
  @keyframes sweatDrop {
    from { transform: translateY(-2px); opacity: 0.95; }
    to { transform: translateY(7px); opacity: 0; }
  }

  /* Staff & crowd rhythmic motion */
  .wing-staff { animation: gentleBob 1.5s ease-in-out infinite alternate; }
  .attendee { animation: gentleBob 1.5s ease-in-out infinite alternate; }
  .attendee.cheering { animation: cheerJump 0.42s ease-in-out infinite alternate !important; }
  .balcony-person { animation: gentleBob 1.6s ease-in-out infinite alternate; }
  @keyframes gentleBob {
    from { transform: translateY(0); }
    to { transform: translateY(-1.3px); }
  }
  @keyframes cheerJump {
    from { transform: translateY(0); }
    to { transform: translateY(-3px); }
  }

  /* Stage fog & pyro fountains */
  .fog-drift { animation: fogSlide 6.5s ease-in-out infinite alternate; }
  @keyframes fogSlide {
    from { transform: translateX(-14px); opacity: 0.45; }
    to { transform: translateX(14px); opacity: 0.8; }
  }
  .pyro-plume {
    transform-origin: 0 0;
    animation: pyroFlame 0.24s ease-in-out infinite alternate;
  }
  @keyframes pyroFlame {
    from { transform: scaleY(0.84) scaleX(0.92); opacity: 0.8; }
    to { transform: scaleY(1.16) scaleX(1.08); opacity: 1; }
  }
  .pyro-spark { animation: sparkRise 0.65s ease-out infinite; }
  @keyframes sparkRise {
    from { transform: translateY(8px); opacity: 1; }
    to { transform: translateY(-14px); opacity: 0; }
  }

  /* Rising golden motes */
  .mote { animation: moteFloat 3.6s ease-in-out infinite; }
  @keyframes moteFloat {
    0% { transform: translateY(6px); opacity: 0; }
    25% { opacity: 0.9; }
    100% { transform: translateY(-28px); opacity: 0; }
  }

  /* Press flash, LIVE dot, Adversary */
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

  /* Passing aisle events */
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

  /* Indoor swooping flyers */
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

  /* Floating reward popups */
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

  /* Hit / Boom / Panic subtle frame accents */
  .scene.boom { box-shadow: inset 0 0 24px rgba(250, 212, 108, 0.32); }
  .scene.hit { box-shadow: inset 0 0 18px rgba(250, 212, 108, 0.25); }
  .scene.panic { box-shadow: inset 0 0 22px rgba(220, 48, 38, 0.35); }
</style>
