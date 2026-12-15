<script lang="ts">
  import { game } from '../game/state.svelte';
  import { TAPS_PER_SERMON } from '../game/content';
  import { fmt } from '../game/format';

  let floats = $state<{ id: number; x: number; y: number; text: string }[]>([]);
  let nextId = 0;

  function onTap(e: PointerEvent) {
    const r = game.preach();
    if (!r) return;
    const target = e.currentTarget as HTMLElement;
    const box = target.parentElement!.getBoundingClientRect();
    const id = nextId++;
    floats.push({
      id,
      x: e.clientX - box.left + (Math.random() * 40 - 20),
      y: e.clientY - box.top - 10,
      text: `+${fmt(r.souls)}`,
    });
    setTimeout(() => (floats = floats.filter((f) => f.id !== id)), 900);
  }

  const progress = $derived((game.s.tapsSinceSermon / TAPS_PER_SERMON) * 100);
</script>

<section class="pulpit">
  <button class="preach" onpointerdown={onTap} disabled={game.s.ended}>
    Preach
    <small>tap the pulpit</small>
  </button>
  <div class="sermon-progress"><div style:width="{progress}%"></div></div>
  <div class="hint">next sermon in {TAPS_PER_SERMON - game.s.tapsSinceSermon} taps</div>
  {#each floats as f (f.id)}
    <span class="float" style:left="{f.x}px" style:top="{f.y}px">{f.text}</span>
  {/each}
</section>
