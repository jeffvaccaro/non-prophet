<script lang="ts">
  import { onDestroy } from 'svelte';
  import { EMPTY_ROOM_SECONDS, FORECLOSURE_SECONDS, game, TAKEOVER_SECONDS } from '../game/state.svelte';
  import { BOOM_MULT, SERMON_IDLE_SECONDS, TAPS_PER_SERMON } from '../game/content';
  import { fmt } from '../game/format';
  import { tutorial } from '../game/tutorial.svelte';
  import { ui } from '../game/ui.svelte';

  let floats = $state<{ id: number; x: number; y: number; text: string; staff?: boolean; bad?: boolean }[]>([]);
  let nextId = 0;
  const floatTimers = new Set<ReturnType<typeof setTimeout>>();

  onDestroy(() => {
    for (const t of floatTimers) clearTimeout(t);
    floatTimers.clear();
  });

  function spawn(x: number, y: number, text: string, staff = false, bad = false) {
    const id = nextId++;
    floats.push({ id, x, y, text, staff, bad });
    const tm = setTimeout(() => {
      floatTimers.delete(tm);
      floats = floats.filter((f) => f.id !== id);
    }, 900);
    floatTimers.add(tm);
  }

  function onTap(e: PointerEvent) {
    // Prevent multi-finger strumming from scrolling or pinching the WebView!
    if (e.button !== 0 || game.s.modal) return;
    e.preventDefault();
    const r = game.preach();
    if (!r) return;
    const target = e.currentTarget as HTMLElement;
    const box = target.parentElement!.getBoundingClientRect();
    const x = e.clientX - box.left + (Math.random() * 40 - 20);
    const y = e.clientY - box.top - 10;
    if (r.penalty) spawn(x, y, r.penalty, false, true);
    else spawn(x, y, `+${fmt(r.souls)}`);
  }

  function onKey(e: KeyboardEvent) {
    if ((e.key !== 'Enter' && e.key !== ' ') || game.s.modal) return;
    e.preventDefault();
    const r = game.preach();
    if (!r) return;
    const w = section?.clientWidth ?? 360;
    if (r.penalty) spawn(w / 2, 36, r.penalty, false, true);
    else spawn(w / 2 + (Math.random() * 40 - 20), 36, `+${fmt(r.souls)}`);
  }

  // Staff preaches pop up around the pulpit (throttled to ~2/s) so you can see them working.
  let lastAuto = game.s.autoPreaches;
  let lastPop = 0;
  let section = $state<HTMLElement | null>(null);
  $effect(() => {
    const n = game.s.autoPreaches;
    const now = performance.now();
    if (n > lastAuto && now - lastPop > 500 && !game.s.modal) {
      const batch = n - lastAuto;
      const st = game.stats;
      const souls = batch * st.soulsPerTap * (1 + Math.sqrt(game.s.congregation) * 0.25) * 0.25 * 0.4 * (st.booming ? 2 : 1);
      const w = section?.clientWidth ?? 360;
      spawn(20 + Math.random() * Math.max(40, w - 120), 10 + Math.random() * 42, `+${fmt(souls)} staff`, true);
      lastPop = now;
    }
    lastAuto = n;
  });

  const progress = $derived(game.sermonProgress);
  const sermonSecsLeft = $derived(Math.max(0, Math.ceil(SERMON_IDLE_SECONDS - (game.s.ageSeconds - game.s.lastSermonAt))));
  const st = $derived(game.stats);
  const s = $derived(game.s);
  const pev = $derived(s.pulpitEvent && st.pulpitEventLeft > 0 ? s.pulpitEvent : null);
  const tel = $derived(s.telethon && st.telethonLeft > 0 ? s.telethon : null);
  const onAirLive = $derived(Boolean(pev?.kind === 'onair' && pev.readyAt !== undefined && s.ageSeconds >= pev.readyAt));
  const hype = $derived(game.hype);
  const hypeMult = $derived(game.hypeMult);
  const preachCoachActive = $derived(!tutorial.d.skipped && !tutorial.d.donePreach && !s.modal && !s.ended);
  const chairsCoachActive = $derived(
    !tutorial.d.skipped && tutorial.d.donePreach && !tutorial.d.doneChairs && !s.modal && !s.ended
  );
  const preachTapsDone = $derived(Math.min(5, Math.max(0, s.taps - tutorial.preachBaseline)));
  $effect(() => {
    if (preachCoachActive && s.taps - tutorial.preachBaseline >= 5) {
      tutorial.completePreach();
    }
  });
  function showChairs() {
    ui.show('church');
    const el = document.querySelector('.item.coach-glow');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  const danger = $derived.by(() => {
    if (s.ended) return null;
    if (s.bankruptSecs >= 1) {
      return {
        title: `🚨 FORECLOSURE IN ${Math.ceil(Math.max(0, FORECLOSURE_SECONDS - s.bankruptSecs))}s`,
        note: 'Cash is $0 and upkeep exceeds income — preach or cut expenses!',
        pct: Math.min(100, (s.bankruptSecs / FORECLOSURE_SECONDS) * 100),
      };
    }
    if (s.takeoverSecs >= 1) {
      return {
        title: `🔱 HOSTILE TAKEOVER IN ${Math.ceil(Math.max(0, TAKEOVER_SECONDS - s.takeoverSecs))}s`,
        note: 'Temptation at 100% — tap the Adversary in the scene to Rebuke him!',
        pct: Math.min(100, (s.takeoverSecs / TAKEOVER_SECONDS) * 100),
      };
    }
    if (s.emptySecs >= 1) {
      return {
        title: `🚪 LOCKS CHANGING IN ${Math.ceil(Math.max(0, EMPTY_ROOM_SECONDS - s.emptySecs))}s`,
        note: 'Faith is 0% and the pews are empty — preach to bring people back!',
        pct: Math.min(100, (s.emptySecs / EMPTY_ROOM_SECONDS) * 100),
      };
    }
    return null;
  });
</script>

<section
  class="pulpit"
  class:boom={st.booming}
  class:hotmic={pev?.kind === 'hotmic' || (pev?.kind === 'onair' && !onAirLive)}
  class:silence={pev?.kind === 'silence'}
  class:ovation={pev?.kind === 'ovation' || onAirLive || Boolean(tel)}
  class:feedback={pev?.kind === 'feedback'}
  class:fervor={hypeMult >= 2}
  class:overdrive={hypeMult >= 5}
  bind:this={section}
>
  <div class="preach-wrap">
    <button
      class="preach"
      class:coach-glow={preachCoachActive}
      style:--hype="{hype}%"
      onpointerdown={onTap}
      ontouchstart={(e) => e.preventDefault()}
      onkeydown={onKey}
      disabled={s.ended}
    >
      {#if pev?.kind === 'hotmic'}
        HOT MIC!
        <small>hands off!</small>
      {:else if pev?.kind === 'silence'}
        Shhh…
        <small>hold still</small>
      {:else if pev?.kind === 'feedback'}
        SMACK MIC!
        <small>tap ONCE!</small>
      {:else if pev?.kind === 'ovation'}
        OVATION!
        <small>TAP FAST ×3!</small>
      {:else if pev?.kind === 'onair'}
        {#if onAirLive}
          ON AIR!
          <small>SMASH ×4!</small>
        {:else}
          STAND BY…
          <small>wait for green!</small>
        {/if}
      {:else if tel}
        📺 PLEDGE!
        <small>{tel.taps}/{tel.goal} — TAP FAST!</small>
      {:else}
        Preach
        <small>{st.booming ? 'TAP! TAP! TAP!' : hypeMult > 1 ? `FERVOR ×${hypeMult}!` : 'tap the pulpit'}</small>
      {/if}
    </button>
    <div class="hype-pill" class:idle={hype < 8} class:max={hypeMult >= 5} class:hot={hypeMult >= 4 && hypeMult < 5} aria-hidden={hype < 8}>
      <span class="hype-bar" style:width="{hype}%"></span>
      <span>{hypeMult >= 5 ? '👑' : hypeMult >= 4 ? '💫' : hypeMult >= 3 ? '🌟' : hypeMult >= 2 ? '⚡' : '🔥'} Fervor ×{hypeMult}{hypeMult >= 5 ? ' MAX!' : ''}</span>
    </div>
  </div>

  {#if preachCoachActive}
    <div class="coach-card" role="status">
      <div class="cc-top">
        <span class="cc-step">STEP 1 OF 3</span>
        <span class="cc-pips" aria-label="{preachTapsDone} of 5 taps">
          {#each Array(5) as _, i}<span class:lit={i < preachTapsDone}></span>{/each}
        </span>
        <button type="button" class="coach-skip" onclick={() => tutorial.skipAll()}>Skip</button>
      </div>
      <div class="cc-msg">👆 <b>Tap PREACH above 5 times</b> to earn cash &amp; build 🔥 Fervor!</div>
    </div>
  {:else if chairsCoachActive}
    <div class="coach-card" role="status">
      <div class="cc-top">
        <span class="cc-step">STEP 2 OF 3</span>
        <button type="button" class="coach-skip" onclick={() => tutorial.skipAll()}>Skip</button>
      </div>
      <div class="cc-row">
        <div class="cc-msg">🪑 <b>Buy Folding Chairs</b> below to grow your crowd &amp; passive cash!</div>
        <button type="button" class="cc-go" onclick={showChairs}>Show me ↓</button>
      </div>
    </div>
  {/if}

  {#if game.sermonsUnlocked}
    <div class="sermon-progress"><div style:width="{progress}%"></div></div>
  {/if}
  {#if st.booming}
    <div class="boom-banner compact">
      <div class="boom-top">
        <b>⚡ SOUL BOOM — ×{BOOM_MULT}</b>
        <span class="boom-time">🔥 {s.boomTaps} · {(st.boomLeft / game.speed).toFixed(1)}s</span>
      </div>
      <div class="boom-track"><div style:width="{Math.min(100, (st.boomLeft / (game.boomDuration * game.speed)) * 100)}%"></div></div>
    </div>
  {:else if tel}
    <div class="telethon-banner">
      <div class="boom-top">
        <b>📺 LIVE TELETHON — PLEDGE MATCH!</b>
        <span class="tel-cnt">{tel.taps} / {tel.goal} · {(st.telethonLeft / game.speed).toFixed(1)}s</span>
      </div>
      <span>Hit {tel.goal} preaches for Massive Cash · −18 Heat · 12s Soul Boom!</span>
      <div class="tel-track"><div style:width="{Math.min(100, (tel.taps / Math.max(1, tel.goal)) * 100)}%"></div></div>
      <div class="boom-track"><div style:width="{Math.min(100, (st.telethonLeft / (tel.duration * game.speed)) * 100)}%"></div></div>
    </div>
  {:else if pev}
    <div class="trap-banner {pev.kind}" class:live={onAirLive}>
      <b>
        {#if pev.kind === 'hotmic'}🔴 HOT MIC — DON'T TALK!
        {:else if pev.kind === 'silence'}🕊️ MOMENT OF SILENCE
        {:else if pev.kind === 'feedback'}🎸 MIC FEEDBACK — TAP ONCE!
        {:else if pev.kind === 'ovation'}🔥 STANDING OVATION — TAP ×3!
        {:else if onAirLive}🟢 ON AIR! SMASH PREACH ×4!
        {:else}🔴 LIVE CUE — HOLD FOR GREEN…{/if}
      </b>
      <span>{pev.text}</span>
      <div class="boom-track"><div style:width="{Math.min(100, (st.pulpitEventLeft / (pev.duration * game.speed)) * 100)}%"></div></div>
    </div>
  {:else if game.sermonReady}
    <button type="button" class="sermon-ready" onclick={() => game.deliverSermon()}>
      📣 Weekly Message Ready — Deliver Sermon!
    </button>
  {:else}
    <div class="hint">
      {#if game.sermonsUnlocked}
        next message in {Math.max(1, TAPS_PER_SERMON - s.tapsSinceSermon)} taps or {sermonSecsLeft}s{#if s.bestBoomTaps > 0} · Best Boom: {s.bestBoomTaps} clicks{/if}
      {:else}
        tap Preach to build faith &amp; fill the plate · set out Folding Chairs to grow
      {/if}
    </div>
  {/if}
  {#if danger}
    <div class="danger-banner">
      <b>{danger.title}</b>
      <span>{danger.note}</span>
      <div class="boom-track"><div style:width="{danger.pct}%"></div></div>
    </div>
  {/if}

  {#each floats as f (f.id)}
    <span class="float" class:staff={f.staff} class:bad={f.bad} style:left="{f.x}px" style:top="{f.y}px">{f.text}</span>
  {/each}
</section>

<style>
  .pulpit {
    position: relative;
    overflow: hidden;
  }
  .preach.coach-glow {
    animation: preachCoach 1.3s ease-in-out infinite;
  }
  @keyframes preachCoach {
    0%, 100% { box-shadow: 0 0 0 0 rgba(246, 213, 122, 0.55), 0 6px 20px rgba(0, 0, 0, 0.45); }
    50% { box-shadow: 0 0 0 6px rgba(246, 213, 122, 0.28), 0 0 26px rgba(246, 213, 122, 0.65); }
  }
  .coach-card {
    width: 100%;
    margin-top: 6px;
    padding: 9px 11px;
    border-radius: 10px;
    background: linear-gradient(135deg, rgba(66, 48, 16, 0.96), rgba(38, 27, 12, 0.98));
    border: 1.5px solid #f6d57a;
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45), 0 0 14px rgba(246, 213, 122, 0.2);
    text-align: left;
  }
  .cc-top {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 4px;
  }
  .cc-step {
    font-size: 0.6rem;
    font-weight: 900;
    letter-spacing: 0.08em;
    color: #1a1106;
    background: #f6d57a;
    padding: 1px 6px;
    border-radius: 4px;
  }
  .cc-pips {
    display: inline-flex;
    gap: 4px;
    margin-right: auto;
  }
  .cc-pips span {
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.18);
    border: 1px solid rgba(246, 213, 122, 0.4);
  }
  .cc-pips span.lit {
    background: #fae094;
    box-shadow: 0 0 6px #fae094;
  }
  .cc-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .cc-msg {
    font-size: 0.78rem;
    line-height: 1.3;
    color: #fff6e0;
  }
  .cc-msg b {
    color: #ffe28a;
  }
  .cc-go {
    background: linear-gradient(180deg, #f3ca60, #c89427);
    border: 0;
    color: #1a1106;
    font-weight: 800;
    font-size: 0.72rem;
    padding: 5px 10px;
    border-radius: 7px;
    white-space: nowrap;
    flex: none;
  }
  .coach-skip {
    margin-left: auto;
    background: transparent;
    border: 0;
    color: #cdbda7;
    font-size: 0.66rem;
    text-decoration: underline;
    padding: 2px 4px;
    cursor: pointer;
    flex: none;
  }
  .preach-wrap {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
    touch-action: none;
  }
  .preach {
    touch-action: none !important;
    -webkit-user-select: none;
    user-select: none;
  }
  .fervor .preach {
    box-shadow: 0 0 0 4px rgba(250, 212, 108, 0.32), 0 0 26px rgba(227, 179, 65, 0.55);
  }
  .overdrive .preach {
    box-shadow: 0 0 0 6px rgba(255, 243, 180, 0.5), 0 0 38px rgba(255, 215, 96, 0.85);
    border-color: #fff6c9;
  }
  .hype-pill {
    position: relative;
    overflow: hidden;
    min-width: 118px;
    padding: 2px 10px;
    border-radius: 999px;
    border: 1px solid rgba(227, 179, 65, 0.4);
    background: rgba(28, 22, 16, 0.9);
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--gold);
    text-align: center;
    transition: opacity 0.18s ease;
  }
  .hype-pill.idle {
    opacity: 0;
    pointer-events: none;
  }
  .hype-pill.hot {
    border-color: #fae094;
    color: #fff3c4;
    box-shadow: 0 0 10px rgba(250, 212, 108, 0.4);
  }
  .hype-pill.max {
    border-color: #fff6c9;
    color: #fffef0;
    box-shadow: 0 0 16px rgba(255, 226, 122, 0.72);
  }
  .hype-bar {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    background: linear-gradient(90deg, rgba(227, 179, 65, 0.25), rgba(250, 212, 108, 0.42));
    transition: width 0.08s linear;
    pointer-events: none;
  }
  .hype-pill span:last-child {
    position: relative;
    z-index: 1;
  }
  .float.staff {
    color: var(--muted);
    font-size: 0.78rem;
    font-weight: normal;
  }
  .float.bad {
    color: #ff6a3d;
    font-size: 0.88rem;
  }
  .boom-banner {
    margin: 6px auto 0;
    max-width: 340px;
    padding: 6px 10px;
    border-radius: 8px;
    background: linear-gradient(90deg, rgba(227, 179, 65, 0.24), rgba(255, 226, 132, 0.14), rgba(227, 179, 65, 0.24));
    border: 1px solid var(--gold);
    color: var(--gold);
    text-align: center;
    font-size: 0.76rem;
    animation: boomPulse 0.6s ease-in-out infinite alternate;
  }
  .boom-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-bottom: 2px;
  }
  .boom-banner b {
    letter-spacing: 0.1em;
    font-size: 0.78rem;
  }
  .boom-time {
    font-size: 0.78rem;
    font-weight: 800;
    color: #fff2be;
    font-variant-numeric: tabular-nums;
  }
  .boom-banner.compact {
    padding: 5px 10px;
  }
  .telethon-banner {
    margin: 6px auto 0;
    max-width: 340px;
    padding: 7px 11px;
    border-radius: 8px;
    text-align: center;
    font-size: 0.76rem;
    border: 1px solid #6ce89c;
    background: linear-gradient(180deg, rgba(24, 72, 46, 0.92), rgba(14, 38, 28, 0.96));
    color: #dfffea;
    box-shadow: 0 0 20px rgba(96, 224, 148, 0.32);
  }
  .telethon-banner b {
    letter-spacing: 0.08em;
    font-size: 0.75rem;
    color: #9effc2;
  }
  .tel-cnt {
    font-size: 0.72rem;
    font-weight: 800;
    color: #ffe699;
    font-variant-numeric: tabular-nums;
  }
  .tel-track {
    height: 6px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.14);
    overflow: hidden;
    margin: 5px 0 3px;
  }
  .tel-track div {
    height: 100%;
    background: linear-gradient(90deg, #5ce08e, #ffe07a);
    transition: width 0.08s ease;
  }
  .trap-banner {
    margin: 6px auto 0;
    max-width: 340px;
    padding: 6px 10px;
    border-radius: 8px;
    text-align: center;
    font-size: 0.76rem;
  }
  .trap-banner.hotmic,
  .trap-banner.onair {
    background: linear-gradient(90deg, rgba(168, 35, 21, 0.45), rgba(255, 106, 61, 0.25));
    border: 1px solid #ff6a3d;
    color: #ffd7c8;
  }
  .trap-banner.onair.live,
  .trap-banner.ovation {
    background: linear-gradient(90deg, rgba(46, 138, 72, 0.48), rgba(227, 179, 65, 0.3));
    border: 1px solid #7ee39b;
    color: #e8ffef;
  }
  .trap-banner.feedback {
    background: linear-gradient(90deg, rgba(227, 179, 65, 0.35), rgba(196, 118, 38, 0.3));
    border: 1px solid #f6d57a;
    color: #fff3d1;
  }
  .trap-banner.silence {
    background: linear-gradient(90deg, rgba(93, 79, 122, 0.42), rgba(155, 123, 209, 0.2));
    border: 1px solid #9b7bd1;
    color: #e6def8;
  }
  .danger-banner {
    margin: 8px auto 0;
    max-width: 360px;
    padding: 7px 11px;
    border-radius: 8px;
    text-align: center;
    font-size: 0.78rem;
    background: linear-gradient(90deg, #5e1111, #9e1f1f, #5e1111);
    color: #fff2f0;
    border: 1px solid #ff6b57;
    animation: boomPulse 0.45s ease-in-out infinite alternate;
  }
  .danger-banner b {
    display: block;
    letter-spacing: 0.1em;
    font-size: 0.82rem;
    margin-bottom: 2px;
    font-variant-numeric: tabular-nums;
  }
  .trap-banner b {
    display: block;
    letter-spacing: 0.12em;
    font-size: 0.8rem;
    margin-bottom: 2px;
  }
  .boom-track {
    height: 4px;
    background: rgba(0, 0, 0, 0.3);
    border-radius: 2px;
    margin-top: 5px;
    overflow: hidden;
  }
  .boom-track div {
    height: 100%;
    background: #fff;
  }
  .sermon-ready {
    display: inline-block;
    margin-top: 7px;
    padding: 6px 14px;
    border-radius: 999px;
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: #1a1206;
    background: linear-gradient(180deg, #fae094, #d49b2c);
    border: 1px solid #ffe9aa;
    box-shadow: 0 0 18px rgba(227, 179, 65, 0.45);
    animation: sermonGlow 1.6s ease-in-out infinite alternate;
  }
  @keyframes sermonGlow {
    from { transform: scale(1); box-shadow: 0 0 12px rgba(227, 179, 65, 0.35); }
    to { transform: scale(1.03); box-shadow: 0 0 22px rgba(250, 224, 148, 0.7); }
  }
  .boom .preach {
    animation: boomBtn 0.4s ease-in-out infinite alternate;
    box-shadow: 0 0 0 6px rgba(227, 179, 65, 0.35), 0 0 40px #e3b341;
  }
  .ovation .preach {
    background: radial-gradient(circle at 35% 30%, #8ff0a8, #2b8a4e 62%, #134a28);
    color: #0b2413;
    border-color: #9bf5b4;
    box-shadow: 0 0 0 6px rgba(126, 227, 155, 0.32), 0 0 32px rgba(126, 227, 155, 0.6);
    animation: boomBtn 0.35s ease-in-out infinite alternate;
  }
  .feedback .preach {
    background: radial-gradient(circle at 35% 30%, #ffe694, #d9821e 60%, #7a3e08);
    color: #1c1004;
    border-color: #ffe9aa;
    box-shadow: 0 0 0 6px rgba(250, 212, 108, 0.35);
  }
  .hotmic .preach {
    background: radial-gradient(circle at 35% 30%, #ff825c, #b8291a 60%, #6b140b);
    color: #fff;
    border-color: #ff6a3d;
    box-shadow: 0 0 0 6px rgba(255, 106, 61, 0.3), 0 0 28px rgba(255, 70, 40, 0.55);
    animation: boomPulse 0.35s ease-in-out infinite alternate;
  }
  .silence .preach {
    background: radial-gradient(circle at 35% 30%, #6f5d96, #3c3057 60%, #241c36);
    color: #ece4fc;
    border-color: #9b7bd1;
    box-shadow: 0 0 0 6px rgba(155, 123, 209, 0.2);
  }
  @keyframes boomPulse {
    from { filter: brightness(1); }
    to { filter: brightness(1.22); }
  }
  @keyframes boomBtn {
    from { transform: scale(1); }
    to { transform: scale(1.04); }
  }
</style>
