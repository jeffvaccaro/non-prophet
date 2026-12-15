<script lang="ts">
  import { game } from '../game/state.svelte';

  type Toast = { id: number; text: string; kind: 'info' | 'good' | 'bad' | 'gold' };
  let toasts = $state<Toast[]>([]);
  let nextId = 0;
  let seenTotal = -1;
  let lastPlate = 0;

  function push(text: string, kind: Toast['kind'] = 'info', ms = 4500) {
    const id = nextId++;
    toasts = [...toasts.slice(-2), { id, text, kind }];
    setTimeout(() => (toasts = toasts.filter((t) => t.id !== id)), ms);
  }

  function kindOf(text: string): Toast['kind'] {
    if (text.startsWith('🔥') || text.startsWith('🔱')) return 'bad';
    if (text.startsWith('✨') || text.startsWith('Unlocked') || text.startsWith('Spiritual gift')) return 'good';
    if (text.includes('MIRACLE') || text.includes('SOULS!')) return 'gold';
    return 'info';
  }

  // New mail → toast. Skips the backlog on load.
  $effect(() => {
    const total = game.s.mailTotal;
    const top = game.s.mail[0];
    if (seenTotal === -1) {
      seenTotal = total;
      return;
    }
    if (total > seenTotal && top) {
      const t = top.text;
      push(t.length > 140 ? t.slice(0, 137) + '…' : t, kindOf(t));
    }
    seenTotal = total;
  });

  // The plate is passing.
  $effect(() => {
    const until = game.s.plateUntil;
    if (until > lastPlate && game.stats.plateLeft > 0) push('🥘 The plate is passing — tap it before it leaves.', 'gold', 3000);
    lastPlate = until;
  });
</script>

<div class="toasts" aria-live="polite">
  {#each toasts as t (t.id)}
    <div class="toast {t.kind}">{t.text}</div>
  {/each}
</div>

<style>
  .toasts {
    position: fixed;
    top: 8px;
    left: 50%;
    transform: translateX(-50%);
    width: min(440px, calc(100% - 24px));
    display: flex;
    flex-direction: column;
    gap: 6px;
    z-index: 20;
    pointer-events: none;
  }
  .toast {
    background: rgba(31, 26, 22, 0.96);
    border: 1px solid var(--line);
    border-left: 3px solid var(--muted);
    border-radius: 10px;
    padding: 8px 12px;
    font-size: 0.8rem;
    line-height: 1.35;
    color: var(--text);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
    animation: slide 0.25s ease-out, fade 0.4s ease-in 4.1s forwards;
  }
  .toast.good { border-left-color: var(--green); }
  .toast.bad { border-left-color: var(--heat); }
  .toast.gold { border-left-color: var(--gold); color: var(--gold); }
  @keyframes slide { from { transform: translateY(-10px); opacity: 0; } to { transform: none; opacity: 1; } }
  @keyframes fade { to { opacity: 0; } }
</style>
