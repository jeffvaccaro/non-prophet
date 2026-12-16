<script lang="ts">
  import { EMPTY_ROOM_SECONDS, FORECLOSURE_SECONDS, game, TAKEOVER_SECONDS } from '../game/state.svelte';
  import { BOOM_MULT, BOOM_SECONDS, POACH_MOVES, TAPS_PER_SERMON } from '../game/content';
  import { fmt, money } from '../game/format';

  let floats = $state<{ id: number; x: number; y: number; text: string; staff?: boolean; bad?: boolean }[]>([]);
  let nextId = 0;

  function spawn(x: number, y: number, text: string, staff = false, bad = false) {
    const id = nextId++;
    floats.push({ id, x, y, text, staff, bad });
    setTimeout(() => (floats = floats.filter((f) => f.id !== id)), 900);
  }

  function onTap(e: PointerEvent) {
    // Only primary presses; a modal may have opened under the finger since the last tap.
    if (e.button !== 0 || game.s.modal) return;
    const r = game.preach();
    if (!r) return;
    const target = e.currentTarget as HTMLElement;
    const box = target.parentElement!.getBoundingClientRect();
    const x = e.clientX - box.left + (Math.random() * 40 - 20);
    const y = e.clientY - box.top - 10;
    if (r.penalty) spawn(x, y, r.penalty, false, true);
    else spawn(x, y, `+${fmt(r.souls)}`);
  }

  // Staff preaches pop up around the pulpit (throttled to ~2/s) so you can see them working.
  let lastAuto = 0;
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
      spawn(20 + Math.random() * Math.max(40, w - 120), 40 + Math.random() * 120, `+${fmt(souls)} staff`, true);
      lastPop = now;
    }
    lastAuto = n;
  });

  const progress = $derived((game.s.tapsSinceSermon / TAPS_PER_SERMON) * 100);
  const st = $derived(game.stats);
  const s = $derived(game.s);
  const pev = $derived(s.pulpitEvent && st.pulpitEventLeft > 0 ? s.pulpitEvent : null);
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
  class:hotmic={pev?.kind === 'hotmic'}
  class:silence={pev?.kind === 'silence'}
  bind:this={section}
>
  <button class="preach" onpointerdown={onTap} disabled={s.ended}>
    {#if pev?.kind === 'hotmic'}
      HOT MIC!
      <small>hands off!</small>
    {:else if pev?.kind === 'silence'}
      Shhh…
      <small>hold still</small>
    {:else}
      {s.otherSide ? 'Pitch' : 'Preach'}
      <small>{st.booming ? 'TAP! TAP! TAP!' : s.otherSide ? 'work the crowd' : 'tap the pulpit'}</small>
    {/if}
  </button>

  <div class="sermon-progress"><div style:width="{progress}%"></div></div>
  {#if st.booming}
    <div class="boom-banner">
      <div class="boom-top">
        <b>SOUL BOOM — ×{BOOM_MULT}</b>
        <span class="boom-pb" class:newpb={game.boomBeatPb}>
          {s.boomTaps} taps · PB {s.bestBoomTaps}{#if game.boomBeatPb} 🏆 NEW PB!{/if}
        </span>
      </div>
      <span>{s.boomText}</span>
      <div class="boom-track"><div style:width="{(st.boomLeft / BOOM_SECONDS) * 100}%"></div></div>
    </div>
  {:else if pev}
    <div class="trap-banner {pev.kind}">
      <b>{pev.kind === 'hotmic' ? '🔴 HOT MIC — DON\'T TALK!' : '🕊️ MOMENT OF SILENCE'}</b>
      <span>{pev.text}</span>
      <div class="boom-track"><div style:width="{(st.pulpitEventLeft / pev.duration) * 100}%"></div></div>
    </div>
  {:else}
    <div class="hint">
      next sermon in {TAPS_PER_SERMON - s.tapsSinceSermon} taps{#if s.bestBoomTaps > 0} · boom PB {s.bestBoomTaps}{/if}
    </div>
  {/if}
  {#if danger}
    <div class="danger-banner" role="alert">
      <b>{danger.title}</b>
      <span>{danger.note}</span>
      <div class="boom-track"><div style:width="{100 - danger.pct}%"></div></div>
    </div>
  {/if}
  {#if s.otherSide && s.rival}
    <div class="rival-bar">
      <div class="rival-head">
        <span>🔱 Across the Highway: <b>{s.rival.name}</b></span>
        <span class="rival-flock">{Math.floor(s.rival.flock).toLocaleString()} flock · {s.rival.stolenTotal} poached</span>
      </div>
      <div class="rival-moves">
        {#each POACH_MOVES as mv}
          {@const cd = Math.ceil(game.cooldownLeft(`poach_${mv.id}`))}
          <button
            class="poach-btn"
            disabled={!game.canPoach(mv)}
            onclick={() => game.poachRival(mv)}
            title="{mv.desc} (+{mv.heat} heat)"
          >
            <span>{mv.icon} {mv.name}</span>
            <small>{cd > 0 ? `${cd}s` : money(game.poachCost(mv))}</small>
          </button>
        {/each}
      </div>
    </div>
  {/if}
  {#each floats as f (f.id)}
    <span class="float" class:staff={f.staff} class:bad={f.bad} style:left="{f.x}px" style:top="{f.y}px">{f.text}</span>
  {/each}
</section>

<style>
  .float.staff {
    color: var(--green);
    font-size: 0.8rem;
    font-weight: normal;
    opacity: 0.9;
  }
  .float.bad {
    color: #ff6a3d;
    font-size: 0.95rem;
  }
  .boom-banner,
  .trap-banner {
    width: 100%;
    border-radius: 10px;
    padding: 7px 11px;
    text-align: center;
    font-size: 0.78rem;
  }
  .boom-banner {
    background: linear-gradient(90deg, #7a5516, #e3b341, #7a5516);
    color: #1a1206;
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
    letter-spacing: 0.14em;
    font-size: 0.85rem;
  }
  .boom-pb {
    font-size: 0.72rem;
    font-weight: bold;
    padding: 1px 7px;
    border-radius: 999px;
    background: rgba(26, 18, 6, 0.22);
    font-variant-numeric: tabular-nums;
  }
  .boom-pb.newpb {
    background: #1a1206;
    color: #f6d57a;
  }
  .trap-banner.hotmic {
    background: linear-gradient(90deg, #6e160e, #c93320, #6e160e);
    color: #fff3ee;
    border: 1px solid #ff7a59;
    animation: boomPulse 0.35s ease-in-out infinite alternate;
  }
  .trap-banner.silence {
    background: linear-gradient(90deg, #28203b, #473966, #28203b);
    color: #ebe3fa;
    border: 1px solid #9b7bd1;
  }
  .danger-banner {
    width: 100%;
    border-radius: 10px;
    padding: 7px 11px;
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
  .rival-bar {
    width: 100%;
    background: linear-gradient(180deg, rgba(140, 24, 24, 0.25), rgba(24, 15, 16, 0.92));
    border: 1px solid rgba(224, 86, 75, 0.45);
    border-radius: 10px;
    padding: 7px 9px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .rival-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
    font-size: 0.72rem;
    color: #f4d8d2;
    flex-wrap: wrap;
  }
  .rival-flock {
    color: #ff9c8e;
    font-variant-numeric: tabular-nums;
  }
  .rival-moves {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 5px;
  }
  .poach-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 5px 4px;
    font-size: 0.7rem;
    border-radius: 7px;
    border: 1px solid rgba(224, 86, 75, 0.5);
    background: rgba(88, 18, 18, 0.45);
    color: #ffece8;
    font-variant-numeric: tabular-nums;
  }
  .poach-btn:hover:not(:disabled) {
    border-color: #ff7a6b;
    background: rgba(140, 28, 28, 0.65);
  }
  .poach-btn small {
    font-size: 0.65rem;
    color: var(--gold);
  }
  .trap-banner b {
    display: block;
    letter-spacing: 0.14em;
    font-size: 0.82rem;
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
  .boom .preach {
    animation: boomBtn 0.4s ease-in-out infinite alternate;
    box-shadow: 0 0 0 6px rgba(227, 179, 65, 0.35), 0 0 40px #e3b341;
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
    to { transform: scale(1.05); }
  }
</style>
