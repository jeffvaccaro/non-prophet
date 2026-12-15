<script lang="ts">
  import { game } from '../game/state.svelte';
  import { ui } from '../game/ui.svelte';
  import { PLATE_SECONDS } from '../game/state.svelte';
  import { SECONDS_PER_YEAR } from '../game/content';
  import { fmt, money } from '../game/format';

  const s = $derived(game.s);
  const st = $derived(game.stats);
  const o = (id: string) => s.owned[id] ?? 0;

  // ---- time of day: one game-year is one day. 0 = dawn, 0.25 = noon, 0.5 = dusk, 0.75 = midnight.
  const tod = $derived((s.ageSeconds % SECONDS_PER_YEAR) / SECONDS_PER_YEAR);
  const daylight = $derived(Math.max(0, Math.min(1, 0.5 + 0.7 * Math.cos((tod - 0.25) * Math.PI * 2))));
  const night = $derived(1 - daylight);
  const sunX = $derived(30 + ((tod % 0.5) / 0.5) * 300);
  const sunY = $derived(118 - Math.sin(((tod % 0.5) / 0.5) * Math.PI) * 92);
  const isSun = $derived(tod < 0.5);

  // ---- building footprint grows with capacity (log scale), strip mall -> campus
  const tier = $derived(Math.min(4, Math.floor(Math.log10(Math.max(st.capacity, 12) / 12) * 1.6)));
  const bw = $derived(96 + tier * 26);
  const bh = $derived(44 + tier * 5);
  const G = 150;
  const bx = $derived(180 - bw / 2);
  const by = $derived(G - bh);
  const roofH = $derived(20 + tier * 3);
  const peakY = $derived(by - roofH);

  const hasSteeple = $derived(o('pews') > 0 || tier >= 2);
  const rose = $derived(o('pews') >= 2 || tier >= 3);
  const lights = $derived(o('lights'));
  const jumbo = $derived(o('jumbotron') > 0);
  const tv = $derived(o('tv') > 0);
  const book = $derived(o('book') > 0);
  const cars = $derived(Math.min(5, o('parking') * 2));
  const ministry = $derived(o('soup') + o('pantry') + o('shelter') + o('recovery') + o('childcare') + o('counsel') + o('clinic'));
  const mansion = $derived(o('parsonage') > 0);
  const jet = $derived(o('jet') > 0);
  const yacht = $derived(o('yacht') > 0);
  const watch = $derived(o('watch') > 0);
  const staff = $derived(Math.min(4, (o('associate') > 0 ? 1 : 0) + (o('youthpastor') > 0 ? 1 : 0) + (o('guest') > 0 ? 2 : 0)));
  const news = $derived(s.heat >= 50);
  const panic = $derived(s.heat >= 85);
  const devil = $derived(s.temptation >= 10 ? 0.7 + (s.temptation / 100) * 1.1 : 0);

  const heads = $derived(Math.max(s.congregation >= 1 ? 1 : 0, Math.min(40, 2 * Math.floor((s.congregation / Math.max(st.capacity, 1)) * 20))));
  const bob = $derived((2.4 - (s.faith / 100) * 1.8).toFixed(2) + 's');
  const walkers = $derived(Math.min(6, Math.ceil(st.growth / 2) * 1));
  const windows = $derived(Math.max(2, Math.floor((bw - 30) / 22)));

  const pulseKey = $derived(s.taps + s.autoPreaches);
  const autoRate = $derived(st.autoTaps);
  const sign = $derived(s.churchName.toUpperCase().slice(0, 26));

  // ---- interaction: tap things in the picture
  let pops = $state<{ id: number; x: number; y: number; text: string; gold?: boolean }[]>([]);
  let popId = 0;
  function pop(x: number, y: number, text: string, gold = false) {
    const id = popId++;
    pops.push({ id, x, y, text, gold });
    setTimeout(() => (pops = pops.filter((p) => p.id !== id)), 1100);
  }
  function tapPastor() {
    const r = game.preach();
    if (r) pop(180, G - 30, `+${fmt(r.souls)}`, true);
  }
  function tapCrowd(x: number) {
    const r = game.greet();
    pop(x, G - 4, r ?? '…', !!r);
  }
  function tapDevil() {
    const r = game.rebuke();
    pop(318, G - 30, r ?? `${Math.ceil(game.cooldownLeft('rebuke'))}s`, !!r);
  }
  function tapVan() {
    const r = game.pressConference();
    pop(55, G - 24, r ?? (s.heat < 10 ? 'nothing to say' : `${Math.ceil(game.cooldownLeft('press'))}s`), !!r);
  }
  function tapPlate() {
    const r = game.collectPlate();
    if (r) pop(180, 60, `+${money(r.cash)}`, true);
  }
  const key = (fn: () => void) => (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } };
  const plateOn = $derived(st.plateLeft > 0);
  const greetReady = $derived(game.cooldownLeft('greet') === 0);
  // The room reacts to Sunday for a few seconds after the verdict.
  const sinceSunday = $derived(s.ageSeconds - s.lastSundayAt);
  const afterglow = $derived(sinceSunday >= 0 && sinceSunday < 6 ? s.lastQuality : null);

  // Palette: ink, sepia, cream, gold, plum. Nothing saturated.
  const INK = '#1a1410';
  const SEPIA = '#5a4634';
  const CREAM = '#efe4cf';
  const GOLD = '#d9a93c';
  const PLUM = '#4a2d44';
  const SKIN = ['#e9cfae', '#c99a6b', '#9a6b45', '#6e4a30', '#f0dcc0'];
  const CLOTH = ['#4a2d44', '#5a4634', '#2b2420', '#7a5a2a', '#3a3a4a', '#6b3a3a'];
  const skinAt = (i: number) => SKIN[i % SKIN.length];
  const clothAt = (i: number) => CLOTH[i % CLOTH.length];
</script>

<div class="scene" class:panic class:boom={st.booming} class:hit={afterglow === 'hit'} class:flop={afterglow === 'flop'}>
  <svg viewBox="0 0 360 200" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Your church">
    <defs>
      <linearGradient id="skyDay" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#c9b89a" /><stop offset="0.6" stop-color="#e8d9bd" /><stop offset="1" stop-color="#d9b48a" />
      </linearGradient>
      <linearGradient id="skyNight" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#120e16" /><stop offset="1" stop-color={PLUM} />
      </linearGradient>
      <linearGradient id="wallFace" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#b89b78" /><stop offset="0.5" stop-color="#d7c2a0" /><stop offset="1" stop-color="#a98a66" />
      </linearGradient>
      <pattern id="courses" width="100" height="5" patternUnits="userSpaceOnUse">
        <rect width="100" height="5" fill="transparent" /><rect y="4.4" width="100" height="0.6" fill={INK} opacity="0.12" />
      </pattern>
      <radialGradient id="sunburst" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stop-color={GOLD} stop-opacity="0.5" /><stop offset="1" stop-color={GOLD} stop-opacity="0" />
      </radialGradient>
      <radialGradient id="lamp" cx="0.5" cy="0" r="1">
        <stop offset="0" stop-color={GOLD} stop-opacity="0.45" /><stop offset="1" stop-color={GOLD} stop-opacity="0" />
      </radialGradient>
      <radialGradient id="vignette" cx="0.5" cy="0.5" r="0.75">
        <stop offset="0.55" stop-color="#000" stop-opacity="0" /><stop offset="1" stop-color="#000" stop-opacity="0.55" />
      </radialGradient>
      <filter id="grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
        <feComponentTransfer><feFuncA type="linear" slope="0.18" /></feComponentTransfer>
      </filter>
      <filter id="soft"><feGaussianBlur stdDeviation="1.4" /></filter>
    </defs>

    <!-- sky -->
    <rect width="360" height="200" fill="url(#skyDay)" />
    <rect width="360" height="200" fill="url(#skyNight)" opacity={night} />
    {#each [22, 70, 118, 160, 205, 250, 298, 335, 45, 140, 275] as x, i}
      <circle cx={x} cy={8 + ((i * 17) % 50)} r={0.6 + (i % 2) * 0.4} fill={CREAM} opacity={night * (0.3 + (i % 3) * 0.2)} class="twinkle" style:animation-delay="{i * 0.37}s" />
    {/each}

    <!-- Deco sunburst behind the church: the signature of the scene -->
    <g transform="translate(180 {G - 8})" class="rays" opacity={0.18 + daylight * 0.12 + (st.booming ? 0.4 : 0)}>
      {#each Array(24) as _, i}
        <polygon points="0,0 -7,-260 7,-260" fill={GOLD} transform="rotate({i * 15})" opacity={i % 2 ? 0.5 : 1} />
      {/each}
    </g>
    <circle cx="180" cy={G - 8} r="150" fill="url(#sunburst)" opacity={0.5 + night * 0.3} />

    <!-- sun / moon as a flat disc -->
    {#if isSun}
      <circle cx={sunX} cy={sunY} r="13" fill={GOLD} opacity="0.9" />
      <circle cx={sunX} cy={sunY} r="13" fill="none" stroke={CREAM} stroke-width="0.8" opacity="0.5" />
      <circle cx={sunX} cy={sunY} r="18" fill="none" stroke={GOLD} stroke-width="0.5" opacity="0.35" />
    {:else}
      <circle cx={sunX} cy={sunY} r="9" fill={CREAM} opacity="0.9" />
      <circle cx={sunX - 3.5} cy={sunY - 1.5} r="8" fill="url(#skyNight)" />
    {/if}

    <!-- cloud bands -->
    <g class="cloud c1" opacity={0.35 + daylight * 0.25}>
      <rect x="-30" y="-2" width="60" height="4" rx="2" fill={CREAM} /><rect x="-14" y="-6" width="32" height="4" rx="2" fill={CREAM} />
    </g>
    <g class="cloud c2" opacity={0.3 + daylight * 0.2}>
      <rect x="-22" y="-2" width="44" height="3.5" rx="2" fill={CREAM} /><rect x="-8" y="-5" width="20" height="3.5" rx="2" fill={CREAM} />
    </g>
    <g class="birds" opacity={daylight * 0.8}>
      {#each [0, 14, 26] as dx, i}
        <path d="M{dx} {i * 3} q3 -3 6 0 q3 -3 6 0" stroke={INK} stroke-width="0.7" fill="none" />
      {/each}
    </g>

    <!-- layered hills, atmospheric -->
    <path d="M0 132 q70 -26 140 -10 t110 -2 t110 6 V200 H0 Z" fill="#8c7a5f" opacity="0.55" />
    <path d="M0 140 q60 -18 130 -6 t120 2 t110 -4 V200 H0 Z" fill="#6e5a44" opacity="0.8" />
    <rect y="130" width="360" height="70" fill={PLUM} opacity={night * 0.55} />

    <!-- ground -->
    <rect y={G} width="360" height="50" fill="#3b2e24" />
    <rect y={G} width="360" height="50" fill={INK} opacity={night * 0.5} />
    <path d="M168 {G} L192 {G} L218 186 L142 186 Z" fill="#9a8568" opacity="0.8" />
    <rect y="186" width="360" height="14" fill="#231c17" />
    <path d="M0 193 H360" stroke={GOLD} stroke-width="0.7" stroke-dasharray="10 8" opacity="0.35" />
    <g class="traffic" fill={INK}>
      <rect x="0" y="-6" width="18" height="6" rx="1.5" /><rect x="4" y="-9" width="9" height="4" />
      <rect x="16" y="-4" width="2" height="2" fill={GOLD} opacity={0.3 + night * 0.7} />
    </g>

    <!-- cypress silhouettes -->
    {#each [[16, 1], [30, 0.7], [338, 1], [326, 0.75]] as [tx, sc]}
      <g transform="translate({tx} {G}) scale({sc})">
        <path d="M0 0 C -5 -10 -6 -30 0 -52 C 6 -30 5 -10 0 0 Z" fill={INK} opacity="0.85" />
      </g>
    {/each}

    <!-- parking lot -->
    {#if cars > 0}
      <rect x={bx + bw + 6} y={G + 2} width={16 + cars * 12} height="20" fill="#2a2420" />
      {#each Array(cars) as _, i}
        <line x1={bx + bw + 12 + i * 12} y1={G + 2} x2={bx + bw + 12 + i * 12} y2={G + 22} stroke={CREAM} stroke-width="0.5" opacity="0.3" />
        <rect x={bx + bw + 13 + i * 12} y={G + 8} width="9" height="5" rx="1.5" fill={i % 2 ? SEPIA : INK} />
        <rect x={bx + bw + 15 + i * 12} y={G + 6} width="5" height="2.5" rx="1" fill={INK} />
      {/each}
    {/if}

    <!-- ministry: tent + shelter -->
    {#if ministry > 0}
      <g transform="translate({bx - 44} {G - 18})">
        <polygon points="0,18 15,2 30,18" fill={SEPIA} /><rect x="3" y="18" width="24" height="10" fill="#3f3024" />
        <rect x="9" y="21" width="12" height="4" fill={INK} />
        {#each [0, 1, 2] as i}
          <path d="M{12 + i * 3} 20 q-2 -4 0 -8" stroke={CREAM} stroke-width="0.9" fill="none" class="steam" style:animation-delay="{i * 0.5}s" />
        {/each}
        {#if o('shelter') > 0}<rect x="-26" y="10" width="22" height="18" fill="#4a3b30" /><rect x="-21" y="17" width="4" height="11" fill={INK} /><rect x="-13" y="14" width="5" height="4" fill={GOLD} opacity={0.3 + night * 0.7} />{/if}
        {#if o('clinic') > 0}<rect x="-26" y="2" width="22" height="8" fill={CREAM} /><rect x="-17" y="3" width="4" height="6" fill="#8a2a22" /><rect x="-18" y="5" width="6" height="2" fill="#8a2a22" />{/if}
      </g>
    {/if}

    <!-- mansion, as a silhouette with lit windows -->
    {#if mansion}
      <g transform="translate(286 {G - 44})">
        <rect x="0" y="16" width="60" height="28" fill="#2b221c" />
        <polygon points="-3,16 30,-2 63,16" fill={INK} />
        {#each [6, 18, 30, 42, 50] as x}<rect {x} y="22" width="6" height="8" fill={GOLD} opacity={0.35 + night * 0.65} />{/each}
        <rect x="26" y="31" width="8" height="13" fill={INK} />
        {#each [10, 22, 38, 50] as x}<rect x={x - 1} y="31" width="2" height="13" fill={CREAM} opacity="0.7" />{/each}
      </g>
    {/if}
    {#if yacht}
      <g transform="translate(300 {G + 6})" fill={CREAM} opacity="0.85">
        <path d="M0 8 L40 8 L34 16 L6 16 Z" /><rect x="12" y="2" width="16" height="6" />
        <circle cx="8" cy="18" r="2" fill={INK} /><circle cx="32" cy="18" r="2" fill={INK} />
      </g>
    {/if}

    <!-- billboard -->
    {#if book}
      <g transform="translate(26 {G - 62})">
        <rect x="14" y="26" width="3" height="36" fill={INK} />
        <rect x="0" y="0" width="52" height="28" fill={CREAM} stroke={INK} stroke-width="0.8" />
        <circle cx="12" cy="13" r="7" fill={SEPIA} /><rect x="7" y="19" width="10" height="7" fill={INK} />
        <rect x="23" y="7" width="24" height="3" fill="#8a2a22" /><rect x="23" y="13" width="20" height="1.5" fill={INK} /><rect x="23" y="17" width="22" height="1.5" fill={INK} />
        <text x="23" y="25" font-size="4" fill={SEPIA} font-family="Georgia" letter-spacing="0.5">YOUR BEST LIFE</text>
      </g>
    {/if}

    <!-- ===== the building ===== -->
    <!-- long shadow -->
    <polygon points="{bx + 6},{G} {bx + bw + 6},{G} {bx + bw + 60},{G + 30} {bx + 60},{G + 30}" fill={INK} opacity={0.18 + daylight * 0.12} />
    {#if tier >= 2}
      <rect x={bx - 26} y={by + 12} width="30" height={bh - 12} fill="#a98a66" />
      <rect x={bx - 26} y={by + 12} width="30" height={bh - 12} fill="url(#courses)" />
      <polygon points="{bx - 29},{by + 12} {bx - 11},{by} {bx + 6},{by + 12}" fill={INK} />
      <rect x={bx + bw - 4} y={by + 12} width="30" height={bh - 12} fill="#a98a66" />
      <rect x={bx + bw - 4} y={by + 12} width="30" height={bh - 12} fill="url(#courses)" />
      <polygon points="{bx + bw - 6},{by + 12} {bx + bw + 11},{by} {bx + bw + 29},{by + 12}" fill={INK} />
    {/if}
    <rect x={bx} y={by} width={bw} height={bh} fill="url(#wallFace)" />
    <rect x={bx} y={by} width={bw} height={bh} fill="url(#courses)" />
    <rect x={bx} y={by} width={bw} height={bh} fill={PLUM} opacity={night * 0.5} />
    <rect x={bx - 2} y={G - 5} width={bw + 4} height="5" fill={INK} />
    <rect x={bx + bw / 2 - 16} y={G - 3} width="32" height="3" fill={SEPIA} />
    <!-- roof -->
    <polygon points="{bx - 6},{by} {bx + bw / 2},{peakY} {bx + bw + 6},{by}" fill={INK} />
    <polygon points="{bx - 6},{by} {bx + bw / 2},{peakY} {bx + bw / 2},{by}" fill="#2a2119" />
    <line x1={bx - 6} y1={by + 1} x2={bx + bw + 6} y2={by + 1} stroke={GOLD} stroke-width="0.8" opacity="0.6" />
    <!-- windows: tall arched, cream by day, gold at night -->
    {#each Array(windows) as _, i}
      {@const wx = bx + 15 + i * ((bw - 30) / (windows - 1 || 1)) - 4}
      <path d="M{wx} {by + 26} V{by + 14} a4 4 0 0 1 8 0 V{by + 26} Z" fill={INK} opacity="0.85" />
      <path d="M{wx + 1} {by + 25} V{by + 14.5} a3 3 0 0 1 6 0 V{by + 25} Z" fill={lights ? '#8d6bb3' : GOLD} opacity={lights ? 0.9 : 0.25 + night * 0.7} class:litwin={lights > 0} style:animation-duration="{Math.max(0.6, 3 - lights * 0.25)}s" />
      <line x1={wx + 4} y1={by + 11} x2={wx + 4} y2={by + 26} stroke={INK} stroke-width="0.5" />
    {/each}
    <!-- rose window: gold tracery -->
    {#if rose}
      <g transform="translate({bx + bw / 2} {by - roofH * 0.35})">
        <circle r="8" fill={INK} />
        <circle r="6.5" fill={GOLD} opacity={0.35 + night * 0.5} />
        {#each Array(8) as _, i}<line x1="0" y1="0" x2={Math.cos((i / 8) * Math.PI * 2) * 6.5} y2={Math.sin((i / 8) * Math.PI * 2) * 6.5} stroke={INK} stroke-width="0.7" />{/each}
        <circle r="3.5" fill="none" stroke={INK} stroke-width="0.7" /><circle r="1.5" fill={CREAM} />
      </g>
    {/if}
    <!-- doors -->
    <path d="M{bx + bw / 2 - 9} {G - 5} V{G - 18} a9 9 0 0 1 18 0 V{G - 5} Z" fill={INK} />
    <line x1={bx + bw / 2} y1={G - 25} x2={bx + bw / 2} y2={G - 5} stroke={SEPIA} stroke-width="0.6" />
    <ellipse cx={bx + bw / 2} cy={G - 6} rx="16" ry="6" fill="url(#lamp)" opacity={night} />
    {#if tier === 0}
      <rect x={bx + 6} y={by - 12} width={bw - 12} height="10" fill={CREAM} stroke={INK} stroke-width="0.6" />
      <text x={bx + bw / 2} y={by - 4.5} text-anchor="middle" font-size="4.5" font-family="Georgia" letter-spacing="0.8" fill={INK}>{sign}</text>
    {/if}
    {#if jumbo}
      <rect x={bx + bw - 32} y={by + 6} width="24" height="15" fill={INK} />
      <rect x={bx + bw - 31} y={by + 7} width="22" height="13" fill="#b8c8d8" class="screen" />
      <circle cx={bx + bw - 20} cy={by + 12} r="3" fill={SEPIA} /><rect x={bx + bw - 23} y={by + 15} width="6" height="4" fill={INK} />
    {/if}

    <!-- steeple -->
    {#if hasSteeple}
      <g transform="translate({bx + bw / 2} {peakY + 2})">
        <rect x="-7" y="-24" width="14" height="26" fill="#cdb591" />
        <rect x="-7" y="-24" width="14" height="26" fill={PLUM} opacity={night * 0.5} />
        <rect x="-3" y="-19" width="6" height="8" rx="3" fill={INK} />
        <circle cx="0" cy="-15" r="2" fill={GOLD} class="bell" />
        <polygon points="-9,-24 0,-42 9,-24" fill={INK} />
        <rect x="-1" y="-54" width="2" height="12" fill={GOLD} /><rect x="-5" y="-50" width="10" height="2" fill={GOLD} />
        <circle cx="0" cy="-48" r="7" fill="url(#sunburst)" class="crossglow" />
      </g>
    {:else}
      <g transform="translate({bx + bw / 2} {peakY})">
        <rect x="-1" y="-14" width="2" height="12" fill={GOLD} /><rect x="-4" y="-10" width="8" height="2" fill={GOLD} />
      </g>
    {/if}

    <!-- broadcast tower -->
    {#if tv}
      <g transform="translate({bx - 16} {G})">
        <polygon points="-5,0 5,0 1,-66 -1,-66" fill={INK} />
        <line x1="-3" y1="-22" x2="3" y2="-22" stroke={INK} /><line x1="-2" y1="-44" x2="2" y2="-44" stroke={INK} />
        <circle cx="0" cy="-68" r="1.8" fill="#c4463a" class="blink" />
        <circle cx="0" cy="-68" r="8" fill="none" stroke={GOLD} stroke-width="0.5" class="wave" />
        <circle cx="0" cy="-68" r="14" fill="none" stroke={GOLD} stroke-width="0.4" class="wave" style:animation-delay="0.7s" />
      </g>
    {/if}

    <!-- marquee sign -->
    {#if tier >= 1}
      <g transform="translate({Math.min(324, bx + bw + (cars > 0 ? 28 + cars * 12 : 8))} {G - 2})">
        <rect x="6" y="-18" width="1.6" height="18" fill={INK} /><rect x="20" y="-18" width="1.6" height="18" fill={INK} />
        <rect x="0" y="-32" width="28" height="15" fill={INK} />
        <rect x="1" y="-31" width="26" height="13" fill={CREAM} opacity={0.8 + night * 0.2} />
        <text x="14" y="-26" text-anchor="middle" font-size="3" font-family="Georgia" letter-spacing="0.4" fill={INK}>{sign.slice(0, 14)}</text>
        <text x="14" y="-21.5" text-anchor="middle" font-size="2.4" font-family="Georgia" fill={SEPIA}>SUN 9 &amp; 11 · ALL WELCOME</text>
      </g>
    {/if}

    <!-- lamp posts -->
    {#each [bx - 10, bx + bw + 4] as lx}
      <g transform="translate({lx} {G})">
        <rect x="-0.7" y="-26" width="1.4" height="26" fill={INK} />
        <rect x="-3" y="-29" width="6" height="4" rx="1" fill={INK} />
        <rect x="-2" y="-28" width="4" height="2.5" fill={GOLD} opacity={0.2 + night * 0.8} />
        <ellipse cx="0" cy="-10" rx="12" ry="22" fill="url(#lamp)" opacity={night * 0.8} />
      </g>
    {/each}

    {#key pulseKey}
      {#if pulseKey > 0}
        <circle cx={bx + bw / 2} cy={peakY - (hasSteeple ? 50 : 10)} r="4" fill="none" stroke={GOLD} stroke-width="1.2" class="pulse" />
      {/if}
    {/key}

    <!-- hotspots: building → church shop; tent → ministry; mansion → pastoral -->
    <rect x={bx - 30} y={peakY - 60} width={bw + 60} height={G - peakY + 56} fill="transparent" class="hot" onclick={() => ui.show('church')} role="button" tabindex="0" aria-label="Church upgrades" onkeydown={key(() => ui.show('church'))} />
    {#if ministry > 0}<rect x={bx - 72} y={G - 20} width="60" height="22" fill="transparent" class="hot" onclick={() => ui.show('ministry')} role="button" tabindex="0" aria-label="Ministry" onkeydown={key(() => ui.show('ministry'))} />{/if}
    {#if mansion}<rect x="283" y={G - 48} width="66" height="48" fill="transparent" class="hot" onclick={() => ui.show('pastoral')} role="button" tabindex="0" aria-label="Pastoral purchases" onkeydown={key(() => ui.show('pastoral'))} />{/if}

    <!-- figures: all silhouettes -->
    {#each Array(walkers) as _, i}
      <g class="walker" style:animation-delay="{-(i * 1.9)}s" style:animation-duration="{7 + (i % 3)}s">
        <circle cx="0" cy="-10" r="2.8" fill={skinAt(i)} />
        <path d="M-3.4 -7 q3.4 -1.5 6.8 0 l0.8 7.5 h-8.4 Z" fill={clothAt(i)} />
      </g>
    {/each}
    {#each Array(staff) as _, i}
      <g transform="translate({bx + bw / 2 + 16 + i * 9} {G - 4})">
        <circle cx="0" cy="-12" r="3.2" fill={skinAt(i + 2)} />
        <path d="M-3.8 -8.5 q3.8 -1.6 7.6 0 l0.8 8.5 h-9.2 Z" fill={i >= 2 ? '#7a5a2a' : INK} />
        <rect x="-0.9" y="-8.5" width="1.8" height="5" fill={CREAM} />
      </g>
    {/each}
    <g transform="translate(0 {G + 6})">
      {#each Array(heads) as _, i}
        {@const row = Math.floor(i / 14)}
        {@const col = i % 14}
        {@const x = 48 + col * 19 + (row % 2) * 9}
        {#if x < 140 || x > 220}
          <g class="head hot" class:ready={greetReady} style:animation-duration={bob} style:animation-delay="{(i * 0.13) % 1.3}s" opacity={0.85 + (row % 2) * 0.15} onclick={() => tapCrowd(x)} role="button" tabindex="0" aria-label="Greet the congregation" onkeydown={key(() => tapCrowd(x))}>
            <circle cx={x} cy={5 + row * 11} r="3.4" fill={skinAt(i)} />
            <path d="M{x - 4} {9 + row * 11} q4 -1.8 8 0 l0.8 7.5 h-9.6 Z" fill={clothAt(i + row)} />
            {#if i % 7 === 3}<rect x={x - 4} y={1 + row * 11} width="8" height="1.6" fill={INK} /><rect x={x - 2.5} y={-1.5 + row * 11} width="5" height="3" fill={INK} />{/if}
          </g>
        {/if}
      {/each}
    </g>
    <g transform="translate(180 {G + 2})" class="hot pastor" onclick={tapPastor} role="button" tabindex="0" aria-label="Preach" onkeydown={key(tapPastor)}>
      <circle cx="0" cy="-13" r="4.2" fill="#e9cfae" />
      <path d="M-5 -8.5 q5 -2 10 0 l1 11.5 h-12 Z" fill={INK} />
      <path d="M-1.6 -8.5 h3.2 l-1.6 6 Z" fill={CREAM} />
      {#if watch}<circle cx="5.5" cy="-1" r="1.5" fill={GOLD} class="sparkle" />{/if}
    </g>

    {#if jet}
      <g class="jet" fill={INK}>
        <path d="M0 0 L22 0 L28 3 L22 6 L0 6 L4 3 Z" /><path d="M10 0 L14 -6 L18 -6 L14 0 Z" /><rect x="18" y="1" width="6" height="2" fill={GOLD} />
      </g>
    {/if}

    {#if news}
      <g transform="translate(40 {G + 4})" class="van hot" onclick={tapVan} role="button" tabindex="0" aria-label="Talk to the reporter" onkeydown={key(tapVan)}>
        <rect x="0" y="0" width="30" height="14" rx="1.5" fill={CREAM} /><rect x="20" y="2" width="9" height="7" fill={INK} /><rect x="2" y="4" width="14" height="3" fill="#8a2a22" />
        <line x1="12" y1="0" x2="12" y2="-14" stroke={INK} stroke-width="1.2" /><circle cx="12" cy="-16" r="3" fill={INK} />
        <circle cx="6" cy="15" r="2.5" fill={INK} /><circle cx="24" cy="15" r="2.5" fill={INK} />
        <circle cx="26" cy="-1" r="1.5" fill="#c4463a" class="blink" />
      </g>
    {/if}

    <!-- the Adversary: a tall, patient silhouette -->
    {#if devil > 0}
      <g transform="translate(330 {G + 18}) scale({devil})" class="devil hot" style:opacity={Math.min(1, 0.5 + s.temptation / 100)} onclick={tapDevil} role="button" tabindex="0" aria-label="Rebuke the Adversary" onkeydown={key(tapDevil)}>
        <path d="M-7 -30 l-3 -9 l5 4 M7 -30 l3 -9 l-5 4" fill={INK} />
        <ellipse cx="0" cy="-26" rx="6" ry="7" fill={INK} />
        <circle cx="-2.3" cy="-27" r="0.9" fill={GOLD} /><circle cx="2.3" cy="-27" r="0.9" fill={GOLD} />
        <path d="M-6 -19 h12 l2 20 h-16 Z" fill={INK} />
        <path d="M6 -14 q10 2 8 14" stroke={INK} stroke-width="1.4" fill="none" class="tail" />
        <path d="M-10 -2 V-18 M-13 -18 V-22 M-10 -18 V-23 M-7 -18 V-22" stroke={INK} stroke-width="1.3" fill="none" />
      </g>
    {/if}

    <!-- the collection plate passes; catch it -->
    {#if plateOn}
      <g class="plate hot" style:animation-duration="{PLATE_SECONDS}s" onclick={tapPlate} role="button" tabindex="0" aria-label="Catch the collection plate" onkeydown={key(tapPlate)}>
        <ellipse cx="0" cy="0" rx="16" ry="6" fill={GOLD} stroke={INK} stroke-width="0.8" />
        <ellipse cx="0" cy="-1.5" rx="11" ry="3.5" fill="#b8892c" />
        {#each [-6, -1, 4] as dx, i}<circle cx={dx} cy={-2 + (i % 2)} r="1.6" fill={CREAM} opacity="0.9" />{/each}
        <ellipse cx="0" cy="0" rx="22" ry="10" fill="none" stroke={GOLD} stroke-width="0.8" class="ring" />
      </g>
    {/if}

    <!-- tap feedback -->
    {#each pops as p (p.id)}
      <text x={p.x} y={p.y} text-anchor="middle" font-size="9" font-family="Georgia" font-style={p.gold ? 'normal' : 'italic'} fill={p.gold ? GOLD : CREAM} class="pop" stroke={INK} stroke-width="2" paint-order="stroke">{p.text}</text>
    {/each}

    <!-- finish: grain + vignette -->
    <rect width="360" height="200" filter="url(#grain)" opacity="0.5" style="mix-blend-mode: multiply; pointer-events: none" />
    <rect width="360" height="200" fill="url(#vignette)" style="pointer-events: none" />
  </svg>

  <div class="caption">
    <span>{['Strip mall', 'Chapel', 'Church', 'Megachurch', 'Campus'][tier]}{#if plateOn} · <b class="gold">the plate is passing!</b>{:else if s.taps < 30} · tap the pastor, the people, the building{/if}</span>
    {#if autoRate > 0}<span class="auto">staff preaching {autoRate < 10 ? autoRate.toFixed(1) : Math.round(autoRate)}×/s</span>{/if}
  </div>
</div>

<style>
  .scene { position: relative; border-bottom: 1px solid var(--line); background: #1a1410; overflow: hidden; }
  .scene.panic { animation: shake 0.5s infinite; }
  .scene.hit { box-shadow: inset 0 0 60px rgba(217, 169, 60, 0.35); }
  .scene.hit :global(.head) { animation-duration: 0.5s !important; }
  .scene.flop :global(.head) { opacity: 0.35; animation: none; transition: opacity 1.5s; }
  .scene.flop :global(.walker) { animation-direction: reverse; }
  .scene.boom { box-shadow: inset 0 0 80px rgba(217, 169, 60, 0.45); animation: boomGlow 0.6s ease-in-out infinite alternate; }
  svg { display: block; width: 100%; height: 200px; }
  .caption { position: absolute; left: 12px; right: 12px; bottom: 6px; display: flex; justify-content: space-between; font-size: 0.62rem; letter-spacing: 0.22em; text-transform: uppercase; color: rgba(239, 228, 207, 0.7); text-shadow: 0 1px 2px #000; pointer-events: none; }
  .caption .auto { color: var(--gold); }
  .caption .gold { color: var(--gold); font-weight: normal; animation: twinkle 0.8s ease-in-out infinite; }
  .rays { animation: spin 90s linear infinite; transform-box: fill-box; transform-origin: center; }
  .head { animation: bob ease-in-out infinite; transform-box: fill-box; transform-origin: center bottom; }
  .twinkle { animation: twinkle 3s ease-in-out infinite; }
  .litwin { animation: lit ease-in-out infinite; }
  .screen { animation: screen 0.8s steps(2) infinite; }
  .steam { animation: steam 2s ease-out infinite; }
  .blink { animation: blink 1s steps(1) infinite; }
  .wave { animation: wave 1.4s ease-out infinite; transform-box: fill-box; transform-origin: center; }
  .pulse { animation: pulse 0.7s ease-out forwards; transform-box: fill-box; transform-origin: center; }
  .sparkle { animation: twinkle 1s ease-in-out infinite; }
  .crossglow { animation: twinkle 2.5s ease-in-out infinite; }
  .bell { animation: swing 1.2s ease-in-out infinite; transform-box: fill-box; transform-origin: center top; }
  .jet { animation: fly 9s linear infinite; }
  .van { animation: idle 0.3s ease-in-out infinite alternate; }
  .devil .tail { animation: tail 1.6s ease-in-out infinite; transform-box: fill-box; transform-origin: left top; }
  .cloud { animation: drift linear infinite; }
  .c1 { animation-duration: 48s; --cy: 28px; }
  .c2 { animation-duration: 70s; animation-delay: -25s; --cy: 50px; }
  .birds { animation: birds 26s linear infinite; }
  .traffic { animation: traffic 8s linear infinite; }
  .walker { animation: walk linear infinite; }
  .hot { cursor: pointer; }
  .hot:active { filter: brightness(1.4); }
  .head.ready:hover { filter: brightness(1.25); }
  .pastor:hover { filter: drop-shadow(0 0 3px #d9a93c); }
  .plate { animation: platePass linear forwards; }
  .plate .ring { animation: wave 1.2s ease-out infinite; transform-box: fill-box; transform-origin: center; }
  .pop { animation: popUp 1.1s ease-out forwards; pointer-events: none; }
  @keyframes platePass { 0% { transform: translate(-30px, 70px); } 12% { transform: translate(60px, 62px); } 88% { transform: translate(300px, 62px); } 100% { transform: translate(400px, 70px); } }
  @keyframes popUp { from { opacity: 1; transform: translateY(0); } to { opacity: 0; transform: translateY(-18px); } }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-1.5px); } }
  @keyframes twinkle { 0%, 100% { opacity: 0.25; } 50% { opacity: 0.9; } }
  @keyframes lit { 0%, 100% { fill: #8d6bb3; } 50% { fill: #c3a6e0; } }
  @keyframes screen { from { fill: #b8c8d8; } to { fill: #dde6ee; } }
  @keyframes steam { from { opacity: 0.8; transform: translateY(0); } to { opacity: 0; transform: translateY(-8px); } }
  @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.1; } }
  @keyframes wave { from { transform: scale(0.3); opacity: 0.9; } to { transform: scale(1.4); opacity: 0; } }
  @keyframes pulse { from { transform: scale(1); opacity: 1; } to { transform: scale(7); opacity: 0; } }
  @keyframes swing { 0%, 100% { transform: rotate(-12deg); } 50% { transform: rotate(12deg); } }
  @keyframes fly { from { transform: translate(-40px, 40px); } to { transform: translate(400px, 22px); } }
  @keyframes idle { from { transform: translate(40px, 154px); } to { transform: translate(40px, 153.3px); } }
  @keyframes tail { 0%, 100% { transform: rotate(-8deg); } 50% { transform: rotate(10deg); } }
  @keyframes drift { from { transform: translate(-60px, var(--cy, 30px)); } to { transform: translate(420px, var(--cy, 30px)); } }
  @keyframes birds { from { transform: translate(380px, 36px); } to { transform: translate(-60px, 20px); } }
  @keyframes traffic { from { transform: translate(-30px, 194px); } to { transform: translate(390px, 194px); } }
  @keyframes walk { 0% { transform: translate(150px, 184px); opacity: 0; } 12% { opacity: 1; } 85% { opacity: 1; } 100% { transform: translate(180px, 128px); opacity: 0; } }
  @keyframes boomGlow { from { filter: brightness(1); } to { filter: brightness(1.25) saturate(1.2); } }
  @keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-1px); } 75% { transform: translateX(1px); } }
</style>
