<script lang="ts">
  import { onDestroy } from 'svelte';
  import { game } from '../game/state.svelte';
  import { ui } from '../game/ui.svelte';
  import { cosmetics } from '../game/cosmetics.svelte';
  import { SECONDS_PER_YEAR } from '../game/content';
  import { fmt, money, whole } from '../game/format';

  const s = $derived(game.s);
  const st = $derived(game.stats);
  const o = (id: string) => s.owned[id] ?? 0;

  // ---- time of day: one game-year is one day. 0 = dawn, 0.25 = noon, 0.5 = dusk, 0.75 = midnight.
  const tod = $derived((s.ageSeconds % SECONDS_PER_YEAR) / SECONDS_PER_YEAR);
  const daylight = $derived(Math.max(0, Math.min(1, 0.5 + 0.7 * Math.cos((tod - 0.25) * Math.PI * 2))));
  const night = $derived(1 - daylight);

  // ---- earned venue tier: 0 Strip mall, 1 Chapel, 2 Church, 3 Megachurch, 4 Campus
  const tier = $derived(st.buildingTier);
  const backdrop = $derived(`${import.meta.env.BASE_URL}art/tier${tier}.jpg`);
  const crossY = $derived([46, 36, 20, 22, 24][tier]);

  const lights = $derived(o('lights'));
  const hasCoffee = $derived(o('coffee') > 0);
  const hasParking = $derived(o('parking') > 0);
  const hasSuvs = $derived(o('suvs') > 0);
  const hasSign = $derived(o('flyers') >= 3 || o('jumbotron') > 0);
  const hasBroadcast = $derived(o('podcast') > 0 || o('tv') > 0 || o('network') > 0);
  const hasPyro = $derived(o('pyro') > 0);
  const ministry = $derived(o('soup') + o('pantry') + o('shelter') + o('recovery') + o('childcare') + o('counsel') + o('clinic') + o('hospital'));
  const jet = $derived(o('jet') > 0);
  const yacht = $derived(o('yacht') > 0);
  const watch = $derived(o('watch') > 0);
  const hasYouth = $derived(o('youthpastor') > 0);
  const staff = $derived(Math.min(4, (o('associate') > 0 ? 1 : 0) + (o('youthpastor') > 0 ? 1 : 0) + (o('guest') > 0 ? 1 : 0) + (o('megacrew') > 0 ? 1 : 0)));
  const news = $derived(s.heat >= 50);
  const panic = $derived(s.heat >= 85);
  const devil = $derived(game.spotlightUnlocked && s.temptation >= 10 ? 0.8 + (s.temptation / 100) * 0.55 : 0);

  const heads = $derived(Math.max(s.congregation >= 1 ? 1 : 0, Math.min(26, Math.floor((s.congregation / Math.max(st.capacity, 1)) * 26))));
  // Quantized bob speed so tapping Preach never resets CSS animations on every click.
  const bob = $derived(s.faith >= 75 ? '0.9s' : s.faith >= 40 ? '1.5s' : '2.3s');
  // Throttle steeple pulse animation so high-rate staff auto-preaches don't churn the SVG DOM 10×/s.
  let pulseKey = $state(0);
  let lastPulseAt = 0;
  let lastPulseCount = game.s.taps + game.s.autoPreaches;
  $effect(() => {
    const n = s.taps + s.autoPreaches;
    if (n > lastPulseCount) {
      const now = performance.now();
      if (now - lastPulseAt >= 320) {
        pulseKey++;
        lastPulseAt = now;
      }
    }
    lastPulseCount = n;
  });
  const autoRate = $derived(st.autoTaps);
  const sign = $derived(s.churchName.toUpperCase().slice(0, 24));

  // ---- interaction: tap things in the picture
  let pops = $state<{ id: number; x: number; y: number; text: string; gold?: boolean }[]>([]);
  let popId = 0;
  const popTimers = new Set<ReturnType<typeof setTimeout>>();

  onDestroy(() => {
    for (const t of popTimers) clearTimeout(t);
    popTimers.clear();
  });

  function pop(x: number, y: number, text: string, gold = false) {
    const id = popId++;
    pops.push({ id, x, y, text, gold });
    const tm = setTimeout(() => {
      popTimers.delete(tm);
      pops = pops.filter((p) => p.id !== id);
    }, 1100);
    popTimers.add(tm);
  }
  function tapPastor() {
    const r = game.preach();
    if (!r) return;
    if (r.penalty) pop(180, 136, r.penalty, false);
    else pop(180, 136, `+${fmt(r.souls)}`, true);
  }
  function tapCrowd(x: number) {
    const r = game.greet();
    pop(x, 148, r ?? '…', !!r);
  }
  function tapDevil() {
    const r = game.rebuke();
    pop(324, 132, r ?? `${Math.ceil(game.cooldownLeft('rebuke'))}s`, !!r);
  }
  function tapVan() {
    const r = game.pressConference();
    pop(58, 152, r ?? (s.heat < 10 ? 'nothing to say' : `${Math.ceil(game.cooldownLeft('press'))}s`), !!r);
  }
  function tapPlate(e?: MouseEvent | KeyboardEvent) {
    const f = game.s.flyer;
    const r = game.collectPlate();
    if (!r) return;
    let px = f ? (f.x0 + f.cx + f.x1) / 3 : 180;
    let py = f ? (f.y0 + f.cy + f.y1) / 3 : 62;
    if (e && 'currentTarget' in e && e.currentTarget instanceof SVGGraphicsElement) {
      const svg = e.currentTarget.ownerSVGElement;
      if (svg && 'clientX' in e) {
        const rect = svg.getBoundingClientRect();
        px = ((e.clientX - rect.left) / rect.width) * 360;
        py = ((e.clientY - rect.top) / rect.height) * 202;
      }
    }
    const label =
      r.tier === 'jackpot'
        ? `🏆 JACKPOT! +${money(r.cash)}`
        : r.tier === 'huge'
          ? `💰 HUGE! +${money(r.cash)}`
          : r.tier === 'big'
            ? `${r.elite ? '⚡' : '✨'} +${money(r.cash)}`
            : `+${money(r.cash)}`;
    pop(px, py, label, true);
  }
  function tapSceneEv() {
    const r = game.tapSceneEvent();
    if (r) pop(180, 96, r.text, r.gold);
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
  const cheering = $derived(st.booming || game.hypeMult >= 3 || s.pulpitEvent?.kind === 'ovation' || afterglow === 'hit');

  // Exact five-color vintage poster palette + warm skin/wardrobe accents
  const INK = '#1a1410';
  const SEPIA = '#5a4634';
  const CREAM = '#efe4cf';
  const GOLD = '#e3b341';
  const GOLD_DARK = '#9e721f';
  const PLUM = '#2d1a33';
  const CRIMSON = '#8c2a22';
  const SKIN = ['#f0d6b8', '#d4a373', '#a67249', '#6e472d', '#e8c49e', '#8c5a3c'];
  const HAIR = ['#231a14', '#4a3222', '#8a6842', '#d4c9ba', '#1a1410', '#5c3322'];
  const COAT = ['#4a2d44', '#5a4634', '#2e3847', '#7a572a', '#6e3430', '#3d4f3d'];
  const ACCENT = ['#efe4cf', '#d9a93c', '#b5675a', '#c9b48f', '#8a6d8a', '#9ab090'];
  const skinAt = (i: number) => SKIN[i % SKIN.length];
  const hairAt = (i: number) => HAIR[(i * 5 + 1) % HAIR.length];
  const coatAt = (i: number) => COAT[(i * 3) % COAT.length];
  const accentAt = (i: number) => ACCENT[(i * 7 + 2) % ACCENT.length];
</script>

<div class="scene" class:panic class:boom={st.booming} class:hit={afterglow === 'hit'} class:flop={afterglow === 'flop'}>
  <svg viewBox="0 0 360 202" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Your church">
    <defs>
      <radialGradient id="boomWash" cx="0.5" cy="0.35" r="0.65">
        <stop offset="0" stop-color={GOLD} stop-opacity="0.45" />
        <stop offset="1" stop-color={GOLD} stop-opacity="0" />
      </radialGradient>
      <radialGradient id="vignette" cx="0.5" cy="0.5" r="0.75">
        <stop offset="0.6" stop-color="#000" stop-opacity="0" />
        <stop offset="1" stop-color="#000" stop-opacity="0.46" />
      </radialGradient>
      <linearGradient id="brass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fae094" />
        <stop offset="0.45" stop-color={GOLD} />
        <stop offset="1" stop-color={GOLD_DARK} />
      </linearGradient>
      <linearGradient id="carGold" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f6d57a" />
        <stop offset="0.55" stop-color="#c99632" />
        <stop offset="1" stop-color="#7a5516" />
      </linearGradient>
      <linearGradient id="headlight" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#fff2b0" stop-opacity="0.7" />
        <stop offset="1" stop-color="#fff2b0" stop-opacity="0" />
      </linearGradient>
      <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#3c4959" />
        <stop offset="1" stop-color="#1a212b" />
      </linearGradient>
      <linearGradient id="suvPaint" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#353946" />
        <stop offset="0.45" stop-color="#1b1d24" />
        <stop offset="1" stop-color="#0e0f14" />
      </linearGradient>
      <linearGradient id="doveBody" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fffaf0" />
        <stop offset="0.65" stop-color="#f3e6cc" />
        <stop offset="1" stop-color="#d8be8f" />
      </linearGradient>
      <radialGradient id="droneHalo" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stop-color="#ffe58f" stop-opacity="0.65" />
        <stop offset="1" stop-color="#e3b341" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="baitHalo" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stop-color="#ff5a47" stop-opacity="0.48" />
        <stop offset="1" stop-color="#7a1612" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="trench" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#cfb489" />
        <stop offset="1" stop-color="#8e724b" />
      </linearGradient>
    </defs>

    <!-- Painted vintage revival-poster backdrop -->
    <image href={backdrop} x="0" y="0" width="360" height="202" preserveAspectRatio="xMidYMid slice" />

    <!-- Subtle time-of-day, stage-light, and Soul Boom lighting overlays -->
    <rect width="360" height="202" fill={PLUM} opacity={night * 0.36} style="mix-blend-mode: multiply; pointer-events: none" />
    {#if lights > 0}
      <!-- Animated sweeping volumetric concert searchlight beams -->
      <g class="beams" style="mix-blend-mode: screen; pointer-events: none" opacity={Math.min(0.45, 0.16 + lights * 0.05)}>
        <polygon points="105,156 42,-16 86,-16" fill="#c39bff" class="beam b1" />
        <polygon points="180,156 154,-16 206,-16" fill="#f6d57a" class="beam b2" />
        <polygon points="255,156 274,-16 318,-16" fill="#c39bff" class="beam b3" />
      </g>
      <rect x="44" y="96" width="272" height="60" fill="#9b7bd1" opacity={Math.min(0.24, 0.07 + lights * 0.03)} style="mix-blend-mode: screen; pointer-events: none" />
    {/if}

    <!-- Pulsing broadcast waves when Podcast / TV / Network is owned -->
    {#if hasBroadcast}
      <g transform="translate({tier === 4 ? 72 : 180} {tier === 4 ? 32 : crossY})" style="pointer-events: none">
        <circle r="8" fill="none" stroke={GOLD} stroke-width="1.1" class="sig-wave w1" />
        <circle r="8" fill="none" stroke="#fae094" stroke-width="0.9" class="sig-wave w2" />
        <circle r="8" fill="none" stroke="#c39bff" stroke-width="0.8" class="sig-wave w3" />
      </g>
    {/if}

    <!-- Rising golden tithe motes when income or excitement is flowing -->
    {#if st.net > 0 || st.booming || game.hypeMult >= 2}
      <g style="pointer-events: none" opacity={st.booming || game.hypeMult >= 2 ? 0.92 : 0.55}>
        {#each [74, 128, 166, 202, 246, 288] as mx, idx}
          <circle cx={mx} cy={138 - (idx % 3) * 14} r={idx % 2 === 0 ? 1.6 : 1.15} fill="#fae094" class="mote" style:animation-delay="{idx * 0.65}s" />
        {/each}
      </g>
    {/if}
    {#if st.booming}
      <rect width="360" height="202" fill="url(#boomWash)" style="pointer-events: none" />
    {/if}

    <!-- Live church name inside Tier 0's blank marquee board, or Tier 3's twin Jumbotron panels -->
    {#if tier === 0}
      <text x="180" y="84" text-anchor="middle" font-size={sign.length > 18 ? 6.2 : 7.4} font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-weight="bold" letter-spacing="0.9" fill={INK}>{sign}</text>
    {:else if tier === 3}
      <text x="81" y="109" text-anchor="middle" font-size="4.4" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-weight="bold" letter-spacing="0.4" fill={INK}>{sign.slice(0, 15)}</text>
      <text x="279" y="107" text-anchor="middle" font-size="5.6" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-weight="bold" fill={INK}>{whole(s.souls)}</text>
      <text x="279" y="113" text-anchor="middle" font-size="3.4" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" letter-spacing="0.8" fill={SEPIA}>SOULS SAVED</text>
    {/if}

    <!-- Steeple/cross preach pulse -->
    {#key pulseKey}
      {#if pulseKey > 0}
        <circle cx="180" cy={crossY} r="4" fill="none" stroke={GOLD} stroke-width="1.4" class="pulse" />
      {/if}
    {/key}

    <!-- Building hotspot → Build → Venue -->
    <rect x="52" y="34" width="256" height="122" fill="transparent" class="hot" onclick={() => ui.show('church')} role="button" tabindex="0" aria-label="Venue upgrades" onkeydown={key(() => ui.show('church'))} />

    <!-- Illuminated roadside sign / billboard on far left lawn when Flyers >= 3 or Jumbotron owned -->
    {#if hasSign && ministry === 0}
      <g transform="translate(14 142)" class="hot" onclick={() => ui.show('generator')} role="button" tabindex="0" aria-label="Outreach upgrades" onkeydown={key(() => ui.show('generator'))}>
        <rect x="13" y="14" width="2.4" height="14" fill={SEPIA} stroke={INK} stroke-width="0.6" />
        <rect x="1" y="1" width="26" height="14" rx="1.6" fill="#211815" stroke={GOLD} stroke-width="1" />
        <rect x="3" y="3" width="22" height="10" rx="0.8" fill="#efe4cf" />
        <text x="14" y="7.8" text-anchor="middle" font-size="3.1" font-weight="bold" fill={INK}>ALL WELCOME</text>
        <text x="14" y="11.4" text-anchor="middle" font-size="2.6" fill={CRIMSON}>✦ LIVE NOW</text>
      </g>
    {/if}

    <!-- Warm espresso patio umbrella on right sidewalk when Lobby Coffee Bar is owned -->
    {#if hasCoffee}
      <g transform="translate(274 156)" class="hot" onclick={() => ui.show('church')} role="button" tabindex="0" aria-label="Lobby Coffee Bar" onkeydown={key(() => ui.show('church'))}>
        <ellipse cx="14" cy="17" rx="12" ry="2.4" fill={INK} opacity="0.3" />
        <line x1="14" y1="2" x2="14" y2="16.5" stroke={SEPIA} stroke-width="1.4" />
        <rect x="8" y="11" width="12" height="2" rx="0.6" fill={CREAM} stroke={INK} stroke-width="0.6" />
        <path d="M1,4 Q14,-6 27,4 Z" fill="#8c3b2b" stroke={INK} stroke-width="0.8" />
        <path d="M8,4 Q14,-5 20,4 Z" fill={CREAM} opacity="0.4" />
        <path d="M12.5,9.5 q-1,-2.4 0,-4.8 M15.5,9.5 q-1,-2.4 0,-4.8" stroke={CREAM} stroke-width="0.7" fill="none" class="steam" />
      </g>
    {/if}

    <!-- Stage pyro spark fountains flanking entrance when Indoor Pyrotechnics owned -->
    {#if hasPyro}
      <g style="pointer-events: none" opacity="0.85">
        {#each [152, 208] as px}
          <path d="M{px},162 L{px - 4},146 M{px},162 L{px},142 M{px},162 L{px + 4},146" stroke="#fae094" stroke-width="1.2" stroke-linecap="round" class="sparkle" />
          <circle cx={px} cy="143" r="2.2" fill="#ff9e44" class="sparkle" />
        {/each}
      </g>
    {/if}

    <!-- Parked curb cars / blacked-out VIP Escalades when Parking Lot or SUVs owned -->
    {#if (hasParking || hasSuvs) && !sceneEv}
      <g transform="translate(42 187)" style="pointer-events: none" opacity="0.92">
        {#if hasSuvs}
          <ellipse cx="0" cy="4.2" rx="18" ry="2" fill={INK} opacity="0.55" />
          <path d="M-16,2 V-2 L-13,-7 H7 L11,-3 L16,-2 V2 Z" fill="#181a20" stroke={GOLD} stroke-width="0.65" />
          <rect x="-11" y="-6" width="17" height="3.2" fill="#323d4d" />
          <circle cx="-9" cy="2.6" r="2.6" fill="#0d0e12" stroke="#99a1b0" stroke-width="0.6" />
          <circle cx="9.5" cy="2.6" r="2.6" fill="#0d0e12" stroke="#99a1b0" stroke-width="0.6" />
        {:else}
          <ellipse cx="0" cy="4" rx="15" ry="1.8" fill={INK} opacity="0.45" />
          <path d="M-13,2 V-1.5 L-9,-5.5 H6 L10,-1.5 L13,-1 V2 Z" fill="#4f6070" stroke={INK} stroke-width="0.6" />
          <circle cx="-7.5" cy="2.4" r="2.2" fill={INK} />
          <circle cx="7.5" cy="2.4" r="2.2" fill={INK} />
        {/if}
      </g>
    {/if}

    <!-- Subtle animated walk-in visitors strolling toward the doors when growing -->
    {#if st.growth > 0.01}
      <g style="pointer-events: none" opacity="0.72">
        <g class="walker wl">
          <circle cx="0" cy="-9" r="2.2" fill="#e9cfae" stroke={INK} stroke-width="0.55" />
          <path d="M-3,-6 H3 L3.6,1 H-3.6 Z" fill="#5a4634" stroke={INK} stroke-width="0.5" />
        </g>
        <g class="walker wr">
          <circle cx="0" cy="-9" r="2.2" fill="#c69164" stroke={INK} stroke-width="0.55" />
          <path d="M-3,-6 H3 L3.6,1 H-3.6 Z" fill="#4a2d44" stroke={INK} stroke-width="0.5" />
        </g>
      </g>
    {/if}

    <!-- Ministry outreach canopy on far-left sidewalk if you run ministry -->
    {#if ministry > 0}
      <g transform="translate(18 156)" class="hot" onclick={() => ui.show('ministry')} role="button" tabindex="0" aria-label="Ministry" onkeydown={key(() => ui.show('ministry'))}>
        <ellipse cx="18" cy="17" rx="18" ry="3" fill={INK} opacity="0.32" />
        <!-- Canopy posts -->
        <line x1="4" y1="4" x2="4" y2="16" stroke={INK} stroke-width="1.2" />
        <line x1="32" y1="4" x2="32" y2="16" stroke={INK} stroke-width="1.2" />
        <!-- Serving table + tablecloth -->
        <rect x="6" y="10" width="24" height="6" fill={CREAM} stroke={INK} stroke-width="0.7" />
        <rect x="7" y="9" width="22" height="2" fill="#4f6d4c" />
        <!-- Soup pot + steam -->
        <rect x="14" y="6.5" width="8" height="3.5" rx="0.8" fill={SEPIA} stroke={INK} stroke-width="0.6" />
        {#each [0, 1] as i}
          <path d="M{16.5 + i * 3} 5.5 q-1.2 -3 0 -6" stroke={CREAM} stroke-width="0.8" fill="none" class="steam" style:animation-delay="{i * 0.6}s" />
        {/each}
        <!-- Striped vintage tent awning -->
        <polygon points="0,4 18,-7 36,4" fill="#4f6d4c" stroke={INK} stroke-width="0.9" />
        <polygon points="8,4 18,-7 28,4" fill={CREAM} opacity="0.28" />
        <path d="M0,4 q4.5,2.5 9,0 q4.5,2.5 9,0 q4.5,2.5 9,0 q4.5,2.5 9,0" fill="#3a5238" stroke={INK} stroke-width="0.7" />
      </g>
    {/if}

    <!-- Staff standing near the doorway (with clerical collar or acoustic guitar) -->
    {#each Array(staff) as _, i (i)}
      <g transform="translate({200 + i * 11} 169)">
        <ellipse cx="0" cy="3.2" rx="4.2" ry="1.3" fill={INK} opacity="0.3" />
        <!-- legs -->
        <path d="M-2.2,-1 v3.8 M2.2,-1 v3.8" stroke={INK} stroke-width="1.6" stroke-linecap="round" />
        <!-- jacket / torso -->
        <path d="M-4.2,-9.5 C-4.2,-11.2 4.2,-11.2 4.2,-9.5 L4.8,-1.2 H-4.8 Z" fill={i === 1 && hasYouth ? '#3f5266' : i >= 2 ? '#6e4d23' : '#241e1a'} stroke={INK} stroke-width="0.7" />
        <!-- collar / shirt V -->
        <polygon points="-1.4,-10.2 1.4,-10.2 0,-5.5" fill={CREAM} />
        <!-- Youth pastor guitar strap / body -->
        {#if i === 1 && hasYouth}
          <line x1="-3.5" y1="-9.5" x2="3.5" y2="-3" stroke={GOLD} stroke-width="0.8" />
          <ellipse cx="3.8" cy="-3.2" rx="2.4" ry="1.8" fill="#a86832" stroke={INK} stroke-width="0.6" />
        {/if}
        <!-- head + hair -->
        <circle cx="0" cy="-13.6" r="3" fill={skinAt(i + 2)} stroke={INK} stroke-width="0.7" />
        <path d="M-3,-14.3 a3.1,2.8 0 0 1 6,0 c-1,-1 -5,-1 -6,0 Z" fill={hairAt(i + 3)} />
      </g>
    {/each}

    <!-- Bobbing congregation on left & right sidewalk (6 varied vintage silhouettes with cast shadows) -->
    <g transform="translate(0 162)">
      {#each Array(heads) as _, i (i)}
        {@const side = i % 2 === 0 ? -1 : 1}
        {@const rank = Math.floor(i / 2)}
        {@const row = rank % 2}
        {@const col = Math.floor(rank / 2)}
        {@const x = 180 + side * (36 + col * 17 + row * 8)}
        {@const y = row * 7}
        {@const style = i % 6}
        {#if x > 22 && x < 338}
          <g
            class="head hot"
            class:ready={greetReady}
            style:animation-duration={bob}
            style:animation-delay="{(i * 0.17) % 1.4}s"
            onclick={() => tapCrowd(x)}
            role="button"
            tabindex="0"
            aria-label="Greet the congregation"
            onkeydown={key(() => tapCrowd(x))}
          >
            <!-- sidewalk shadow -->
            <ellipse cx={x} cy={y + 13.5} rx="4.5" ry="1.4" fill={INK} opacity="0.28" />
            <!-- legs -->
            <path d="M{x - 1.9},{y + 9} v4 M{x + 1.9},{y + 9} v4" stroke={INK} stroke-width="1.5" stroke-linecap="round" />
            <!-- coat / dress + cheering raised arms during Booms/Ovations/Hit afterglow! -->
            {#if cheering}
              <path d="M{x - 3.6},{y + 1.8} L{x - 6.6},{y - 3.8} M{x + 3.6},{y + 1.8} L{x + 6.6},{y - 3.8}" stroke={coatAt(i)} stroke-width="1.35" stroke-linecap="round" />
            {/if}
            {#if style === 0 || style === 2 || style === 4}
              <!-- A-line Sunday dress / coat -->
              <path d="M{x - 3.8},{y + 1.5} C{x - 3.6},{y - 0.2} {x + 3.6},{y - 0.2} {x + 3.8},{y + 1.5} L{x + 5.2},{y + 10.2} H{x - 5.2} Z" fill={coatAt(i)} stroke={INK} stroke-width="0.7" />
              <path d="M{x - 2},{y + 0.5} q2,2.2 4,0" fill="none" stroke={accentAt(i)} stroke-width="0.8" />
            {:else}
              <!-- Tailored Sunday suit / jacket -->
              <path d="M{x - 4.4},{y + 1.3} C{x - 4.2},{y - 0.3} {x + 4.2},{y - 0.3} {x + 4.4},{y + 1.3} L{x + 4.1},{y + 9.6} H{x - 4.1} Z" fill={coatAt(i)} stroke={INK} stroke-width="0.7" />
              <polygon points="{x - 1.3},{y + 0.5} {x + 1.3},{y + 0.5} {x},{y + 5.2}" fill={CREAM} />
              <line x1={x} y1={y + 1.2} x2={x} y2={y + 5} stroke={accentAt(i)} stroke-width="0.8" />
            {/if}
            <!-- head -->
            <circle cx={x} cy={y - 2.6} r="2.9" fill={skinAt(i)} stroke={INK} stroke-width="0.7" />
            <!-- varied hair / Sunday hats -->
            {#if style === 0}
              <!-- Wide-brim church hat (Mrs. Alvarez vibe) -->
              <ellipse cx={x} cy={y - 4.9} rx="5.3" ry="1.3" fill={accentAt(i)} stroke={INK} stroke-width="0.65" />
              <path d="M{x - 2.8},{y - 5.1} q2.8,-3.1 5.6,0 Z" fill={coatAt(i)} stroke={INK} stroke-width="0.65" />
            {:else if style === 1}
              <!-- Short side-part hair -->
              <path d="M{x - 2.9},{y - 3.2} a3,2.7 0 0 1 5.8,0 c-1,-0.9 -4.8,-0.9 -5.8,0 Z" fill={hairAt(i)} />
            {:else if style === 2}
              <!-- Soft bob / waves framing face -->
              <path d="M{x - 3.4},{y - 1.4} C{x - 3.8},{y - 6.2} {x + 3.8},{y - 6.2} {x + 3.4},{y - 1.4} L{x + 2.5},{y - 2.5} C{x + 2},{y - 4.5} {x - 2},{y - 4.5} {x - 2.5},{y - 2.5} Z" fill={hairAt(i)} stroke={INK} stroke-width="0.45" />
            {:else if style === 3}
              <!-- Flat cap / fedora -->
              <path d="M{x - 3.6},{y - 4.5} h7.2 l-0.9,-2 h-5.4 Z" fill={SEPIA} stroke={INK} stroke-width="0.6" />
              <line x1={x - 4.4} y1={y - 4.5} x2={x + 4.4} y2={y - 4.5} stroke={INK} stroke-width="0.8" />
            {:else if style === 4}
              <!-- Natural curls / halo bun -->
              <circle cx={x} cy={y - 5.4} r="2.2" fill={hairAt(i)} stroke={INK} stroke-width="0.55" />
              <path d="M{x - 3},{y - 3.3} a3,2.4 0 0 1 6,0 Z" fill={hairAt(i)} />
            {:else}
              <!-- Silver-templed hair -->
              <path d="M{x - 3},{y - 3.1} a3.1,2.6 0 0 1 6,0 c-0.8,-1.2 -5.2,-1.2 -6,0 Z" fill={hairAt(i)} />
            {/if}
          </g>
        {/if}
      {/each}
    </g>

    <!-- The Pastor at center front: illustrated hero figure with stole, collar & preaching gesture -->
    <g transform="translate(180 171)" class="hot pastor" onclick={tapPastor} role="button" tabindex="0" aria-label="Preach" onkeydown={key(tapPastor)}>
      <ellipse cx="0" cy="4.2" rx="7.2" ry="2.1" fill={INK} opacity="0.35" />
      <!-- subtle warm spotlight glow behind pastor -->
      <circle cx="0" cy="-9" r="11" fill={GOLD} opacity="0.14" />
      <!-- shoes / legs -->
      <path d="M-2.6,0 v3.8 M2.6,0 v3.8" stroke={INK} stroke-width="2" stroke-linecap="round" />
      <!-- flowing preaching robe / tailored suit -->
      <path d="M-6,-11 C-5.8,-13.2 5.8,-13.2 6,-11 L7.2,1.2 H-7.2 Z" fill="#1e1815" stroke={CREAM} stroke-width="0.45" />
      <!-- raised gesturing right arm holding small Bible/notes -->
      <path d="M5.5,-10 L9.8,-14.5" stroke="#1e1815" stroke-width="2.6" stroke-linecap="round" />
      <circle cx="10.4" cy="-15.2" r="1.4" fill="#e9cfae" stroke={INK} stroke-width="0.5" />
      {#if watch}<circle cx="8.6" cy="-13.4" r="1.4" fill={GOLD} class="sparkle" />{/if}
      <!-- crimson & gold pulpit stole -->
      <path d="M-2.8,-12.5 L-3.6,0.5 H-1.3 L-1,-11 Z" fill={CRIMSON} stroke={GOLD} stroke-width="0.4" />
      <path d="M2.8,-12.5 L3.6,0.5 H1.3 L1,-11 Z" fill={CRIMSON} stroke={GOLD} stroke-width="0.4" />
      <!-- clerical white collar -->
      <rect x="-2.1" y="-13" width="4.2" height="1.8" rx="0.5" fill={CREAM} />
      <!-- head + neat hair -->
      <circle cx="0" cy="-17" r="4" fill="#e9cfae" stroke={INK} stroke-width="0.8" />
      <path d="M-4,-17.8 a4.1,3.5 0 0 1 8,0 c-1.2,-1.3 -6.8,-1.3 -8,0 Z" fill="#3a281d" />
    </g>

    <!-- Private Jet flying overhead: swept-wing vintage business jet + twin contrails -->
    {#if jet}
      <g class="jet">
        <line x1="-26" y1="2.2" x2="-1" y2="2.2" stroke={CREAM} stroke-width="0.8" opacity="0.45" stroke-dasharray="4 3" />
        <line x1="-22" y1="4.4" x2="-1" y2="4.4" stroke={CREAM} stroke-width="0.6" opacity="0.3" stroke-dasharray="3 3" />
        <!-- swept tail fin -->
        <path d="M1,1 L5,-6.5 L9.5,-6.5 L7.5,1 Z" fill={CREAM} stroke={INK} stroke-width="0.65" />
        <path d="M3.5,-2 L6,-5.5 L7.8,-5.5 L6,-2 Z" fill={GOLD} />
        <!-- fuselage -->
        <path d="M0,1.5 L24,0.6 C29,0.6 33,2.3 33,3.5 C33,4.8 29,5.8 24,5.8 L2,5.4 L0,3.8 Z" fill={CREAM} stroke={INK} stroke-width="0.7" />
        <!-- gold cheatline + cockpit window -->
        <line x1="4" y1="3.7" x2="26" y2="3.7" stroke={GOLD} stroke-width="1.1" />
        <path d="M25.5,1.6 L30.2,2.4 L26,2.9 Z" fill="#232c38" />
        <!-- swept wing -->
        <path d="M11,4.5 L19,4.5 L12,10 L8.5,10 Z" fill="#d9c6a3" stroke={INK} stroke-width="0.65" />
      </g>
    {/if}

    <!-- Yacht on a trailer at the far-right curb (clickable → Spend → Pastoral) -->
    {#if yacht}
      <g transform="translate(284 176)" class="hot" onclick={() => ui.show('pastoral')} role="button" tabindex="0" aria-label="Pastoral toys" onkeydown={key(() => ui.show('pastoral'))}>
        <ellipse cx="26" cy="17.5" rx="25" ry="2.6" fill={INK} opacity="0.45" />
        <!-- boat trailer frame & tandem wheels -->
        <line x1="2" y1="14" x2="50" y2="14" stroke="#4a4038" stroke-width="1.4" />
        <circle cx="17" cy="15.8" r="2.7" fill={INK} stroke={CREAM} stroke-width="0.6" />
        <circle cx="24" cy="15.8" r="2.7" fill={INK} stroke={CREAM} stroke-width="0.6" />
        <!-- raked Art Deco cruiser hull -->
        <path d="M2,7 L50,5.5 L42,13.5 L8,13.5 Z" fill={CREAM} stroke={INK} stroke-width="0.85" />
        <line x1="6" y1="11.2" x2="44.5" y2="10.4" stroke={CRIMSON} stroke-width="1.2" />
        <!-- cabin + tinted wraparound windshield -->
        <path d="M13,6.6 L19,1.2 H36 L41,6 Z" fill="#e6d6b8" stroke={INK} stroke-width="0.8" />
        <path d="M22,2.3 H34.5 L38,5.4 H20.5 Z" fill="url(#glass)" />
        <!-- gold pennant -->
        <line x1="28" y1="1.2" x2="28" y2="-3.5" stroke={GOLD} stroke-width="0.8" />
        <polygon points="28,-3.5 33,-2.2 28,-1" fill={GOLD} />
      </g>
    {/if}

    <!-- Local News Van at Heat >= 50 (clickable → Press Conference) -->
    {#if news}
      <g transform="translate(26 174)" class="van hot" onclick={tapVan} role="button" tabindex="0" aria-label="Talk to the reporter" onkeydown={key(tapVan)}>
        <ellipse cx="24" cy="19" rx="24" ry="2.8" fill={INK} opacity="0.5" />
        <!-- headlight beam -->
        <polygon points="46,11 66,7 66,18 46,15" fill="url(#headlight)" opacity={0.35 + night * 0.65} />
        <!-- mast + parabolic satellite dish -->
        <line x1="16" y1="0" x2="16" y2="-12" stroke={INK} stroke-width="1.5" />
        <path d="M10,-15 Q16,-9 22,-15 Z" fill={CREAM} stroke={INK} stroke-width="0.9" />
        <line x1="16" y1="-12" x2="19" y2="-16.5" stroke={INK} stroke-width="0.8" />
        <circle cx="19.5" cy="-17" r="1.7" fill="#e0564b" class="blink" />
        <!-- van body -->
        <path d="M2,14 V3.5 Q2,0.5 5,0.5 H34 L41,5.5 L46,7.5 V14.5 Q46,16 44,16 H4 Q2,16 2,14 Z" fill={CREAM} stroke={INK} stroke-width="1" />
        <!-- crimson news stripe + side emblem -->
        <rect x="3" y="8" width="38" height="3.2" fill={CRIMSON} />
        <rect x="3" y="11.2" width="38" height="1" fill={GOLD} />
        <text x="16" y="7" text-anchor="middle" font-size="3.8" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-weight="bold" letter-spacing="0.5" fill={INK}>NEWS 4</text>
        <!-- windshield + bumper -->
        <path d="M33,2 H37.5 L42,6.5 H33 Z" fill="url(#glass)" stroke={INK} stroke-width="0.7" />
        <rect x="44" y="10" width="2.5" height="2.6" rx="0.6" fill="#fff2b0" />
        <!-- whitewall tires -->
        <circle cx="11" cy="16.2" r="3.6" fill={INK} />
        <circle cx="11" cy="16.2" r="1.9" fill={CREAM} />
        <circle cx="11" cy="16.2" r="0.9" fill={SEPIA} />
        <circle cx="37" cy="16.2" r="3.6" fill={INK} />
        <circle cx="37" cy="16.2" r="1.9" fill={CREAM} />
        <circle cx="37" cy="16.2" r="0.9" fill={SEPIA} />
      </g>
    {/if}

    <!-- The Adversary on the right sidewalk at Temptation >= 10: dapper Art Deco villain -->
    {#if devil > 0}
      <g transform="translate(328 172) scale({devil})" class="devil hot" style:opacity={Math.min(1, 0.72 + s.temptation / 100)} onclick={tapDevil} role="button" tabindex="0" aria-label="Rebuke the Adversary" onkeydown={key(tapDevil)}>
        <ellipse cx="0" cy="3" rx="8" ry="2.1" fill={INK} opacity="0.45" />
        <!-- curling crimson tail -->
        <path d="M5,-10 C15,-9 16,1 10,3" stroke={CRIMSON} stroke-width="1.5" fill="none" class="tail" />
        <polygon points="10,3 13,1.5 11.5,4.8" fill={CRIMSON} />
        <!-- brass-tipped pitchfork cane -->
        <line x1="-9.5" y1="2.5" x2="-9.5" y2="-18" stroke={GOLD_DARK} stroke-width="1.3" />
        <path d="M-12.5,-22 V-17.5 Q-9.5,-15 -6.5,-17.5 V-22 M-9.5,-23 V-16.5" stroke="#e0564b" stroke-width="1.2" fill="none" stroke-linecap="round" />
        <!-- tailored sharp-shouldered suit -->
        <path d="M-7,-18.5 L-5.5,2.5 H5.5 L7,-18.5 Q0,-20.5 -7,-18.5 Z" fill="#181214" stroke="#6b2b26" stroke-width="0.7" />
        <polygon points="-2,-19 2,-19 0,-11" fill={CRIMSON} />
        <line x1="2.5" y1="-14.5" x2="4.5" y2="-14.5" stroke={GOLD} stroke-width="1" />
        <!-- head + sharp horns + glowing gold eyes -->
        <ellipse cx="0" cy="-24.5" rx="4.8" ry="5.5" fill="#181214" stroke="#6b2b26" stroke-width="0.65" />
        <path d="M-3.5,-28.5 C-6,-34 -7,-35 -4,-36 C-3,-33 -1.5,-30.5 -1.5,-29 Z" fill={CRIMSON} stroke={INK} stroke-width="0.5" />
        <path d="M3.5,-28.5 C6,-34 7,-35 4,-36 C3,-33 1.5,-30.5 1.5,-29 Z" fill={CRIMSON} stroke={INK} stroke-width="0.5" />
        <circle cx="-1.9" cy="-25" r="1.05" fill={GOLD} />
        <circle cx="1.9" cy="-25" r="1.05" fill={GOLD} />
      </g>
    {/if}

    <!-- Egg-Inc-style fast swooping flyer: Golden Carrier Dove (normal) or Elite Broadcast Drone (3× jackpot) -->
    {#if flyer}
      {#key flyer.id}
        {@const dir = flyer.dir ?? (flyer.x1 >= flyer.x0 ? 1 : -1)}
        {@const fpath = flyer.path ?? `M ${flyer.x0} ${flyer.y0} Q ${flyer.cx} ${flyer.cy} ${flyer.x1} ${flyer.y1}`}
        <g
          class="flyer hot"
          class:elite={flyer.elite}
          style:offset-path="path('{fpath}')"
          style:animation-duration="{flyer.duration}s"
          style:animation-timing-function={flyer.easing ?? 'linear'}
          onpointerdown={tapPlate}
          role="button"
          tabindex="0"
          aria-label={flyer.elite ? 'Snipe the fast golden drone' : 'Catch the swooping dove'}
          onkeydown={key(() => tapPlate())}
        >
          <!-- Generous invisible hit circle so fast snipes feel crisp and fair -->
          <circle cx="0" cy="0" r={cosmetics.has('halo-neon') ? 29 : 22} fill="transparent" />
          <g transform="scale({dir} 1)">
            {#if flyer.elite}
              <!-- Polished Art Deco Elite Broadcast Quad-Drone (3× jackpot!) -->
              <circle cx="0" cy="0" r="19" fill="url(#droneHalo)" />
              <!-- Shimmering golden speed-ribbon contrail -->
              <path d="M-34,1 Q-22,-2 -10,0" stroke="#fae094" stroke-width="2" fill="none" opacity="0.55" stroke-linecap="round" />
              <path d="M-28,4 Q-19,2 -10,2" stroke="#fff3c4" stroke-width="1" fill="none" opacity="0.4" stroke-dasharray="3 3" />
              <!-- Downward spotlight scan cone -->
              <polygon points="4,3 14,18 -4,18" fill="#fae094" opacity="0.18" />
              <!-- Spinning rotor discs with motion blur -->
              <ellipse cx="-10" cy="-6.8" rx="6.5" ry="1.4" fill="#fff7dc" opacity="0.7" class="rotor" />
              <ellipse cx="10" cy="-6.8" rx="6.5" ry="1.4" fill="#fff7dc" opacity="0.7" class="rotor" />
              <line x1="-10" y1="-6.8" x2="-7.5" y2="-2" stroke={INK} stroke-width="1.3" />
              <line x1="10" y1="-6.8" x2="7.5" y2="-2" stroke={INK} stroke-width="1.3" />
              <!-- Gilded sculpted Art Deco fuselage + camera turret -->
              <path d="M-12,-2 L-6,-5.2 H7.5 L13,-1 L9.5,3.8 H-8.5 Z" fill="url(#brass)" stroke={INK} stroke-width="1" />
              <path d="M-6,-4.2 H7 L10.5,-1.5 H-9.5 Z" fill="#fff3c4" opacity="0.45" />
              <circle cx="8.2" cy="0.3" r="2.6" fill="#18222e" stroke={CREAM} stroke-width="0.65" />
              <circle cx="8.9" cy="-0.4" r="0.9" fill="#fff8d6" class="sparkle" />
              <!-- Live recording beacon -->
              <circle cx="-6" cy="-1.2" r="1.1" fill="#ff4d3d" class="sparkle" />
              <!-- Dangling gold donation vault pouch -->
              <path d="M-2.5,3.8 L-4.8,9.8 Q0,12 4.8,9.8 L2.5,3.8 Z" fill="url(#carGold)" stroke={INK} stroke-width="0.75" />
              <text x="0" y="9.2" text-anchor="middle" font-size="4.8" font-weight="bold" fill={INK}>$</text>
            {:else}
              <!-- Polished Art Deco Golden Carrier Dove with luminous aura & sealed offering -->
              <circle cx="0" cy="-1" r="16" fill="url(#droneHalo)" opacity="0.65" />
              <!-- Sparkle trail -->
              <circle cx="-19" cy="1" r="1.1" fill="#fae094" opacity="0.75" />
              <circle cx="-25" cy="-1.5" r="0.8" fill="#fff7dc" opacity="0.55" />
              <!-- Back sculpted wing -->
              <path d="M-2,-2 C-7,-14 5,-17 8,-5 Z" fill="#d9c298" stroke={INK} stroke-width="0.8" class="wing back" />
              <!-- Sculpted dove body & fanned tail -->
              <path d="M-15,0.5 L-7.5,-1.2 C-4,-4.5 5.5,-4.5 10.5,-1.2 C12.5,0 13.5,2.2 10.5,3.8 C4.5,6 -4,5.4 -9.5,3.2 L-16,4.6 L-13,1.8 Z" fill="url(#doveBody)" stroke={INK} stroke-width="0.9" />
              <path d="M-5,2.2 Q2,4 8,1.8" fill="none" stroke="#c8ab75" stroke-width="0.7" opacity="0.7" />
              <!-- Head, eye, golden halo glint & beak -->
              <circle cx="10.2" cy="-1.8" r="3.2" fill="url(#doveBody)" stroke={INK} stroke-width="0.8" />
              <ellipse cx="10.2" cy="-6.2" rx="3.2" ry="0.9" fill="none" stroke={GOLD} stroke-width="0.9" opacity="0.9" />
              <circle cx="11.2" cy="-2.2" r="0.75" fill={INK} />
              <polygon points="12.8,-2.1 16.5,-1 12.8,0.1" fill={GOLD} stroke={INK} stroke-width="0.55" />
              <!-- Wax-sealed gold envelope in beak -->
              <rect x="13.2" y="0" width="7.8" height="5.4" rx="0.8" transform="rotate(10 15 2)" fill="url(#carGold)" stroke={INK} stroke-width="0.65" />
              <path d="M13.8,0.6 L17.1,3.3 L20.2,1.1" fill="none" stroke={CRIMSON} stroke-width="0.7" />
              <!-- Front flapping wing with feather detail -->
              <path d="M-4,-1 C-11,-13 2,-16 6.5,-2 Z" fill="url(#doveBody)" stroke={INK} stroke-width="0.85" class="wing" />
              <path d="M-4,-4 L2,-9 M-2,-2.5 L4,-6.5" stroke="#c8ab75" stroke-width="0.6" opacity="0.7" class="wing" />
            {/if}
          </g>
        </g>
      {/key}
    {/if}

    <!-- Live scene events: Modern Blacked-Out Luxury VIP SUV, Ambush Reporter, or Wax-Sealed Smoky Bait -->
    {#if sceneEv?.kind === 'donor'}
      <g class="donor hot" class:rev={sceneEv.reverse} style:animation-duration="{sceneEv.duration}s" onclick={tapSceneEv} role="button" tabindex="0" aria-label="Greet the VIP donor" onkeydown={key(tapSceneEv)}>
        <g transform={sceneEv.reverse ? 'scale(-1 1)' : undefined}>
        <!-- Ground shadow -->
        <ellipse cx="0" cy="8.5" rx="34" ry="3.2" fill={INK} opacity="0.6" />
        <!-- Sharp modern LED headlight beam -->
        <polygon points="31,-1.5 64,-5 64,7 31,4.5" fill="url(#headlight)" />
        <!-- Pulsing gold VIP highlight -->
        <ellipse cx="0" cy="-2" rx="37" ry="15" fill="none" stroke={GOLD} stroke-width="1" class="ring" />
        <!-- Modern luxury VIP SUV body (metallic obsidian gradient + specular fender curve) -->
        <path d="M-31,4.5 V-3.5 L-28,-12.5 C-27,-14 -24,-14.5 -20,-14.5 H11 C15,-14.5 17.5,-12.5 21,-6.5 L30.5,-5 C32.5,-4.6 33.5,-2.5 33.5,0.5 V4.5 C33.5,6 32,6.5 30,6.5 H-29 C-30.5,6.5 -31,5.8 -31,4.5 Z" fill="url(#suvPaint)" stroke="#62697a" stroke-width="0.95" />
        <path d="M-24,-14.8 H10" stroke={GOLD} stroke-width="0.9" opacity="0.8" stroke-linecap="round" />
        <!-- Crisp specular body sheen -->
        <path d="M-28,-2.5 L28,-2.8" stroke="#9aa4ba" stroke-width="0.75" opacity="0.45" />
        <!-- Subtle glossy roof/hood highlight -->
        <path d="M-25,-13.6 H10.5 C13.5,-13.6 15.8,-11.8 18.8,-7 L-26.5,-7 Z" fill="#2b2e38" opacity="0.65" />
        <!-- Sleek dark-tinted greenhouse windows (flush pillarless look) -->
        <path d="M-26,-6.2 L-24.2,-12.2 H-13.5 V-6.2 Z" fill="url(#glass)" opacity="0.9" />
        <path d="M-11.5,-6.2 V-12.2 H1.5 V-6.2 Z" fill="url(#glass)" opacity="0.9" />
        <path d="M3.5,-6.2 V-12.2 H11.5 C13.8,-12.2 15.8,-10.2 18.2,-6.2 Z" fill="url(#glass)" opacity="0.95" />
        <!-- Brushed-gold luxury window trim & lower rocker accent -->
        <path d="M-26,-6.2 H18.5" stroke={GOLD} stroke-width="0.85" opacity="0.9" />
        <line x1="-11" y1="5.2" x2="11" y2="5.2" stroke={GOLD} stroke-width="0.9" opacity="0.85" />
        <!-- Flush side mirror & door crease -->
        <path d="M13,-5.8 L16.2,-6.4 L16.5,-4.4 L13,-4.5 Z" fill="#2c303a" stroke={GOLD} stroke-width="0.4" />
        <line x1="-22" y1="-0.8" x2="22" y2="-1.2" stroke="#525866" stroke-width="0.6" opacity="0.7" />
        <!-- Sharp modern LED DRL headlamp & crimson LED taillight blade -->
        <path d="M27.5,-3.6 L33,-2.8 L32.8,-0.8 L28.5,-1.5 Z" fill="#f5fbff" />
        <line x1="27.2" y1="-3.5" x2="33.2" y2="-2.6" stroke="#c8ecff" stroke-width="1.2" />
        <rect x="-31.4" y="-4.5" width="2.8" height="4.8" rx="0.8" fill="#e03a2d" />
        <!-- Modern 22" dark alloy rims with low-profile tires & gold calipers -->
        <circle cx="-17.5" cy="5.8" r="5.3" fill="#0d0e12" stroke="#2d3038" stroke-width="0.6" />
        <circle cx="-17.5" cy="5.8" r="3.4" fill="#282b33" stroke="#9fa6b5" stroke-width="0.65" />
        <circle cx="-17.5" cy="5.8" r="1.2" fill={GOLD} />
        <path d="M-19.5,3.8 L-15.5,7.8 M-15.5,3.8 L-19.5,7.8" stroke="#7d8494" stroke-width="0.65" />
        <circle cx="18.5" cy="5.8" r="5.3" fill="#0d0e12" stroke="#2d3038" stroke-width="0.6" />
        <circle cx="18.5" cy="5.8" r="3.4" fill="#282b33" stroke="#9fa6b5" stroke-width="0.65" />
        <circle cx="18.5" cy="5.8" r="1.2" fill={GOLD} />
        <path d="M16.5,3.8 L20.5,7.8 M20.5,3.8 L16.5,7.8" stroke="#7d8494" stroke-width="0.65" />
        </g>
      </g>
    {:else if sceneEv?.kind === 'reporter'}
      <g class="ambush hot" style:animation-duration="{sceneEv.duration}s" onclick={tapSceneEv} role="button" tabindex="0" aria-label="Shoo away ambush reporter" onkeydown={key(tapSceneEv)}>
        <!-- Ground shadow + pulsing alert ring -->
        <ellipse cx="0" cy="5.5" rx="8.5" ry="2.4" fill={INK} opacity="0.48" />
        <ellipse cx="0" cy="-6" rx="22" ry="19" fill="url(#baitHalo)" opacity="0.55" />
        <ellipse cx="0" cy="-6" rx="21" ry="18" fill="none" stroke="#ff6a3d" stroke-width="1.2" class="ring" />
        <!-- Legs & shoes -->
        <path d="M-2.6,0 v4.6 M2.6,0 v4.6" stroke={INK} stroke-width="2" stroke-linecap="round" />
        <!-- Illustrated belted trench coat + lapels + press badge -->
        <path d="M-6.4,-12.2 C-5.8,-14.4 5.8,-14.4 6.4,-12.2 L8,1.2 H-8 Z" fill="url(#trench)" stroke={INK} stroke-width="0.95" />
        <polygon points="-2.4,-13.5 2.4,-13.5 0,-7.5" fill="#2b211c" />
        <line x1="-6.8" y1="-4.8" x2="6.8" y2="-4.8" stroke={SEPIA} stroke-width="1.3" />
        <rect x="-1.4" y="-5.6" width="2.8" height="1.7" rx="0.4" fill={GOLD} stroke={INK} stroke-width="0.4" />
        <!-- Head + vintage press fedora with PRESS card -->
        <circle cx="0" cy="-17" r="3.8" fill="#eccfb0" stroke={INK} stroke-width="0.85" />
        <path d="M-6.2,-19.4 h12.4 l-1.6,-3.4 h-9.2 Z" fill={SEPIA} stroke={INK} stroke-width="0.8" />
        <rect x="-3.8" y="-21.7" width="3.8" height="2" rx="0.3" fill="#fff8e8" stroke={INK} stroke-width="0.4" />
        <!-- Pro telephoto camera + blinding flashburst -->
        <rect x="-12.5" y="-14.8" width="8.5" height="5.8" rx="1.2" fill="#1e1916" stroke={CREAM} stroke-width="0.6" />
        <circle cx="-12.5" cy="-12" r="2" fill="#4f6b85" stroke="#a6c4de" stroke-width="0.5" />
        <path d="M-12.5,-17.5 l1.5,-5 l1.5,5 l5,1.5 l-5,1.5 l-1.5,5 l-1.5,-5 l-5,-1.5 Z" fill="#fff6c4" class="flash" />
      </g>
    {:else if sceneEv?.kind === 'bait'}
      <g class="bait hot" class:rev={sceneEv.reverse} style:animation-duration="{sceneEv.duration}s" onclick={tapSceneEv} role="button" tabindex="0" aria-label="Suspicious smoky envelope" onkeydown={key(tapSceneEv)}>
        <ellipse cx="0" cy="0" rx="28" ry="15" fill="url(#baitHalo)" />
        <ellipse cx="0" cy="0" rx="26" ry="13" fill="none" stroke="#e0564b" stroke-width="1.1" class="ring" />
        <!-- Curling plum-crimson smoke wisps + ember flecks -->
        <path d="M-18,-2 q-8,-6 -15,1" stroke="#6e2824" stroke-width="2.2" fill="none" opacity="0.78" stroke-linecap="round" />
        <path d="M-15,4 q-9,5 -17,-1" stroke={INK} stroke-width="1.8" fill="none" opacity="0.65" stroke-linecap="round" />
        <circle cx="-25" cy="-4" r="1" fill="#ff7a59" opacity="0.8" />
        <circle cx="-22" cy="5.5" r="0.8" fill={GOLD} opacity="0.7" />
        <!-- Beveled obsidian envelope with gilded corners & glowing wax pitchfork seal -->
        <rect x="-16.5" y="-10" width="33" height="20" rx="2.4" fill="#211116" stroke="#ff6a57" stroke-width="1.2" />
        <path d="M-16,-9.5 L0,1.8 L16,-9.5" fill="#3a1720" stroke="#ff8e6b" stroke-width="0.9" />
        <path d="M-16,9.5 L-6,1 M16,9.5 L6,1" stroke="#5a262c" stroke-width="0.7" />
        <circle cx="0" cy="1.4" r="4.8" fill="#b32416" stroke="#ffb08f" stroke-width="0.75" />
        <path d="M0,4.2 V-1.6 M-2.1,-2.4 V-0.4 Q0,1.1 2.1,-0.4 V-2.4" stroke={GOLD} stroke-width="0.9" fill="none" stroke-linecap="round" />
      </g>
    {/if}

    <!-- Tap feedback -->
    {#each pops as p (p.id)}
      <text x={p.x} y={p.y} text-anchor="middle" font-size="10" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-style={p.gold ? 'normal' : 'italic'} fill={p.gold ? GOLD : CREAM} class="pop" stroke={INK} stroke-width="2.2" paint-order="stroke">{p.text}</text>
    {/each}

    <!-- Soft framing vignette -->
    <rect width="360" height="202" fill="url(#vignette)" style="pointer-events: none" />
  </svg>

  <div class="caption">
    <span>{['Strip mall', 'Chapel', 'Church', 'Megachurch', 'Campus'][tier]}{#if sceneEv?.kind === 'donor'} · <b class="gold">VIP pulling up — tap!</b>{:else if sceneEv?.kind === 'reporter'} · <b class="warn">ambush reporter — tap!</b>{:else if sceneEv?.kind === 'bait'} · <b class="warn">smoky envelope drifting…</b>{:else if s.taps < 30}&nbsp;· tap the pastor, the people, the building{/if}</span>
    {#if autoRate > 0}<span class="auto">staff {autoRate < 10 ? autoRate.toFixed(1) : Math.round(autoRate)}×/s</span>{/if}
  </div>
</div>

<style>
  .scene { position: relative; border-bottom: 1px solid var(--line); background: #1a1410; overflow: hidden; }
  .scene.panic { box-shadow: inset 0 0 42px rgba(224, 58, 45, 0.55); border-bottom-color: #e03a2d; animation: panicGlow 0.65s ease-in-out infinite alternate; }
  .scene.hit { box-shadow: inset 0 0 60px rgba(217, 169, 60, 0.45); }
  .scene.hit :global(.head) { animation-duration: 0.5s !important; }
  .scene.flop :global(.head) { opacity: 0.38; animation: none; transition: opacity 1.5s; }
  .scene.boom { box-shadow: inset 0 0 80px rgba(217, 169, 60, 0.5); animation: boomGlow 0.6s ease-in-out infinite alternate; }
  svg { display: block; width: 100%; height: auto; max-height: 220px; aspect-ratio: 360 / 202; }
  .caption { position: absolute; left: 10px; right: 10px; bottom: 5px; display: flex; justify-content: space-between; font-size: 0.62rem; letter-spacing: 0.18em; text-transform: uppercase; color: rgba(239, 228, 207, 0.85); text-shadow: 0 1px 3px #000; pointer-events: none; }
  .caption .auto { color: var(--gold); }
  .caption .gold { color: var(--gold); font-weight: normal; animation: twinkle 0.8s ease-in-out infinite; }
  .caption .warn { color: #ff6a3d; font-weight: normal; animation: twinkle 0.55s ease-in-out infinite; }
  .head { animation: bob ease-in-out infinite; transform-box: fill-box; transform-origin: center bottom; }
  .steam { animation: steam 2s ease-out infinite; }
  .blink { animation: blink 1s steps(1) infinite; }
  .flash { animation: blink 0.35s steps(2) infinite; }
  .pulse { animation: pulse 0.7s ease-out forwards; transform-box: fill-box; transform-origin: center; }
  .sparkle { animation: twinkle 1s ease-in-out infinite; }
  .jet { animation: fly 9s linear infinite; }
  .van { animation: idle 0.3s ease-in-out infinite alternate; }
  .devil .tail { animation: tail 1.6s ease-in-out infinite; transform-box: fill-box; transform-origin: left top; }
  .hot { cursor: pointer; }
  .hot:active { filter: brightness(1.35); }
  .head.ready:hover { filter: brightness(1.25); }
  .pastor:hover { filter: drop-shadow(0 0 3px #e3b341); }
  .flyer { offset-rotate: 0deg; animation: swoop linear forwards; }
  .flyer.elite { filter: drop-shadow(0 0 4px rgba(246, 213, 122, 0.8)); }
  .wing { transform-box: fill-box; transform-origin: center bottom; animation: flap 0.22s ease-in-out infinite alternate; }
  .wing.back { animation-delay: 0.08s; }
  .rotor { transform-box: fill-box; transform-origin: center; animation: blink 0.08s steps(2) infinite; }
  .donor .ring, .ambush .ring, .bait .ring { animation: wave 1.2s ease-out infinite; transform-box: fill-box; transform-origin: center; }
  .donor { animation: donorPass linear forwards; }
  .donor.rev { animation: donorPassRev linear forwards; }
  .ambush { animation: ambushPass linear forwards; }
  .bait { animation: baitPass linear forwards; }
  .bait.rev { animation: baitPassRev linear forwards; }
  .pop { animation: popUp 1.1s ease-out forwards; pointer-events: none; }
  .beam { transform-box: fill-box; transform-origin: bottom center; }
  .beam.b1 { animation: swayL 6.5s ease-in-out infinite alternate; }
  .beam.b2 { animation: swayC 5.2s ease-in-out infinite alternate; }
  .beam.b3 { animation: swayR 7.1s ease-in-out infinite alternate; }
  .sig-wave { transform-box: fill-box; transform-origin: center; animation: sigPulse 2.8s ease-out infinite; }
  .sig-wave.w2 { animation-delay: 0.9s; }
  .sig-wave.w3 { animation-delay: 1.8s; }
  .mote { animation: moteRise 3.8s ease-out infinite; }
  .walker.wl { animation: walkLeft 9.5s linear infinite; }
  .walker.wr { animation: walkRight 11.2s linear infinite; animation-delay: 3.5s; }
  @keyframes swayL { from { transform: rotate(-10deg); } to { transform: rotate(12deg); } }
  @keyframes swayC { from { transform: rotate(8deg); } to { transform: rotate(-8deg); } }
  @keyframes swayR { from { transform: rotate(10deg); } to { transform: rotate(-12deg); } }
  @keyframes sigPulse { from { transform: scale(0.4); opacity: 0.85; } to { transform: scale(5.4); opacity: 0; } }
  @keyframes moteRise { 0% { opacity: 0; transform: translateY(8px); } 25% { opacity: 0.9; } 100% { opacity: 0; transform: translateY(-44px); } }
  @keyframes walkLeft { 0% { transform: translate(-12px, 174px); opacity: 0; } 12% { opacity: 0.85; } 85% { opacity: 0.85; } 100% { transform: translate(162px, 172px); opacity: 0; } }
  @keyframes walkRight { 0% { transform: translate(372px, 174px); opacity: 0; } 12% { opacity: 0.85; } 85% { opacity: 0.85; } 100% { transform: translate(198px, 172px); opacity: 0; } }
  @keyframes swoop { from { offset-distance: 0%; } to { offset-distance: 100%; } }
  @keyframes flap { from { transform: scaleY(1); } to { transform: scaleY(-0.35); } }
  @keyframes baitPass { 0% { transform: translate(-34px, 64px); } 12% { transform: translate(62px, 56px); } 88% { transform: translate(298px, 56px); } 100% { transform: translate(404px, 64px); } }
  @keyframes baitPassRev { 0% { transform: translate(404px, 48px); } 15% { transform: translate(292px, 74px); } 85% { transform: translate(68px, 46px); } 100% { transform: translate(-34px, 70px); } }
  @keyframes donorPass { 0% { transform: translate(-48px, 186px); } 14% { transform: translate(78px, 186px); } 86% { transform: translate(282px, 186px); } 100% { transform: translate(408px, 186px); } }
  @keyframes donorPassRev { 0% { transform: translate(408px, 186px); } 14% { transform: translate(282px, 186px); } 86% { transform: translate(78px, 186px); } 100% { transform: translate(-48px, 186px); } }
  @keyframes ambushPass { 0% { transform: translate(390px, 168px); } 25% { transform: translate(244px, 166px); } 85% { transform: translate(214px, 166px); } 100% { transform: translate(390px, 168px); } }
  @keyframes popUp { from { opacity: 1; transform: translateY(0); } to { opacity: 0; transform: translateY(-18px); } }
  @keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-1.8px); } }
  @keyframes twinkle { 0%, 100% { opacity: 0.3; } 50% { opacity: 0.95; } }
  @keyframes steam { from { opacity: 0.8; transform: translateY(0); } to { opacity: 0; transform: translateY(-8px); } }
  @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.1; } }
  @keyframes wave { from { transform: scale(0.3); opacity: 0.9; } to { transform: scale(1.4); opacity: 0; } }
  @keyframes pulse { from { transform: scale(1); opacity: 1; } to { transform: scale(7); opacity: 0; } }
  @keyframes fly { from { transform: translate(-48px, 32px); } to { transform: translate(410px, 18px); } }
  @keyframes idle { from { transform: translate(26px, 174px); } to { transform: translate(26px, 173.3px); } }
  @keyframes tail { 0%, 100% { transform: rotate(-8deg); } 50% { transform: rotate(10deg); } }
  @keyframes boomGlow { from { filter: brightness(1); } to { filter: brightness(1.22) saturate(1.18); } }
  @keyframes panicGlow { from { box-shadow: inset 0 0 22px rgba(224, 58, 45, 0.35); } to { box-shadow: inset 0 0 54px rgba(224, 58, 45, 0.72); } }
</style>
