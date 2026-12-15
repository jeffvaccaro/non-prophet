<script lang="ts">
  import { game } from '../game/state.svelte';
  import { BOOM_MULT, BOOM_SECONDS, TAPS_PER_SERMON } from '../game/content';
  import { fmt } from '../game/format';

  let floats = $state<{ id: number; x: number; y: number; text: string; staff?: boolean }[]>([]);
  let nextId = 0;

  function spawn(x: number, y: number, text: string, staff = false) {
    const id = nextId++;
    floats.push({ id, x, y, text, staff });
    setTimeout(() => (floats = floats.filter((f) => f.id !== id)), 900);
  }

  function onTap(e: PointerEvent) {
    // Only primary presses; a modal may have opened under the finger since the last tap.
    if (e.button !== 0 || game.s.modal) return;
    const r = game.preach();
    if (!r) return;
    const target = e.currentTarget as HTMLElement;
    const box = target.parentElement!.getBoundingClientRect();
    spawn(e.clientX - box.left + (Math.random() * 40 - 20), e.clientY - box.top - 10, `+${fmt(r.souls)}`);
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
      const souls = batch * st.soulsPerTap * (1 + game.s.congregation * 0.02) * 0.25 * (st.booming ? 2 : 1);
      const w = section?.clientWidth ?? 360;
      spawn(20 + Math.random() * Math.max(40, w - 120), 40 + Math.random() * 120, `+${fmt(souls)} staff`, true);
      lastPop = now;
    }
    lastAuto = n;
  });

  const progress = $derived((game.s.tapsSinceSermon / TAPS_PER_SERMON) * 100);
  const st = $derived(game.stats);
</script>

<section class="pulpit" class:boom={st.booming} bind:this={section}>
  {#if st.booming}
    <div class="boom-banner">
      <b>SOUL BOOM — ×{BOOM_MULT}</b>
      <span>{game.s.boomText}</span>
      <div class="boom-track"><div style:width="{(st.boomLeft / BOOM_SECONDS) * 100}%"></div></div>
    </div>
  {/if}
  <button class="preach" onpointerdown={onTap} disabled={game.s.ended}>
    Preach
    <small>{st.booming ? 'TAP! TAP! TAP!' : 'tap the pulpit'}</small>
  </button>
  <div class="sermon-progress"><div style:width="{progress}%"></div></div>
  <div class="hint">next sermon in {TAPS_PER_SERMON - game.s.tapsSinceSermon} taps</div>
  {#each floats as f (f.id)}
    <span class="float" class:staff={f.staff} style:left="{f.x}px" style:top="{f.y}px">{f.text}</span>
  {/each}
</section>

<style>
  .float.staff {
    color: var(--green);
    font-size: 0.8rem;
    font-weight: normal;
    opacity: 0.9;
  }
  .boom-banner {
    width: 100%;
    background: linear-gradient(90deg, #7a5516, #e3b341, #7a5516);
    color: #1a1206;
    border-radius: 10px;
    padding: 8px 12px;
    text-align: center;
    font-size: 0.8rem;
    animation: boomPulse 0.6s ease-in-out infinite alternate;
  }
  .boom-banner b {
    display: block;
    letter-spacing: 0.2em;
    font-size: 0.95rem;
  }
  .boom-track {
    height: 4px;
    background: rgba(0, 0, 0, 0.3);
    border-radius: 2px;
    margin-top: 6px;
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
  @keyframes boomPulse {
    from { filter: brightness(1); }
    to { filter: brightness(1.25); }
  }
  @keyframes boomBtn {
    from { transform: scale(1); }
    to { transform: scale(1.05); }
  }
</style>
