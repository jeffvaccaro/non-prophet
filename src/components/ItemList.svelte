<script lang="ts">
  import { game, itemCost, milestoneMult, unlockHint } from '../game/state.svelte';
  import { ITEMS } from '../game/content';
  import { fmt, money } from '../game/format';
  import type { Category, Item } from '../game/types';

  let { category }: { category: Category } = $props();

  const items = $derived(ITEMS.filter((i) => i.category === category));

  /** What this stack of staff is producing right now. */
  function working(i: Item, n: number): string {
    if (!i.effects.autoTaps || !n) return '';
    const st = game.stats;
    const rate = i.effects.autoTaps * n * milestoneMult(n);
    const souls = rate * st.soulsPerTap * (1 + game.s.congregation * 0.02) * 0.25;
    const cash = rate * (st.gross * 0.5 + 1) * 0.25;
    return `▶ preaching ${rate < 10 ? rate.toFixed(1) : Math.round(rate)}×/s → +${fmt(souls, 1)} souls/s · +${money(cash)}/s`;
  }

  function describe(i: Item): string {
    const e = i.effects;
    const out: string[] = [];
    if (e.capacity) out.push(`+${e.capacity} capacity`);
    if (e.attraction) out.push(`+${e.attraction} draw/s`);
    if (e.faithRegen) out.push(`+faith`);
    if (e.soulsPerTap) out.push(`+${e.soulsPerTap} souls/tap`);
    if (e.soulsPerSec) out.push(`+${e.soulsPerSec} souls/s`);
    if (e.cashPerSec) out.push(`+$${e.cashPerSec}/s`);
    if (e.autoTaps) out.push(`${e.autoTaps} preaches/s each`);
    if (e.oratoryPerSec) out.push(`+${(e.oratoryPerSec * 60).toFixed(1)} oratory/yr${e.oratoryCap ? ` (up to ${e.oratoryCap}%)` : ''}`);
    if (e.incomeMult) out.push(`×${e.incomeMult} income`);
    if (e.upkeep) out.push(`−$${e.upkeep}/s upkeep`);
    if (e.heatPerSec && e.heatPerSec > 0) out.push('+heat');
    if (e.heatPerSec && e.heatPerSec < 0) out.push('−heat');
    if (i.onBuy?.heat && i.onBuy.heat > 0) out.push(`+${i.onBuy.heat} heat`);
    if (i.onBuy?.heat && i.onBuy.heat < 0) out.push(`${i.onBuy.heat} heat`);
    return out.join(' · ');
  }
  /** Only items that actively add or subtract per second get a live cycle bar (never static Church upgrades or pure capacity/multiplier items). */
  function hasCycle(item: Item): boolean {
    if (item.category === 'church') return false;
    const e = item.effects;
    if (e.oratoryPerSec && e.oratoryCap && game.s.oratory >= e.oratoryCap && !e.faithRegen && !e.heatPerSec) return false;
    return Boolean(
      e.autoTaps ||
        e.cashPerSec ||
        e.soulsPerSec ||
        e.oratoryPerSec ||
        e.upkeep ||
        e.heatPerSec ||
        e.livesPerSec ||
        e.attraction ||
        e.faithRegen
    );
  }
  // Activity cycle length: staff bars match their real preach cadence (1/rate); other active items speed up as you buy more.
  function period(item: Item, n: number): string {
    if (!n) return '0s';
    if (item.effects.autoTaps) return Math.max(0.25, Math.min(4, 1 / (item.effects.autoTaps * n * milestoneMult(n)))).toFixed(2) + 's';
    const rate = Math.sqrt(n) * 0.6;
    return Math.max(0.25, Math.min(4, 2.5 / rate)).toFixed(2) + 's';
  }
</script>

{#each items as item (item.id)}
  {@const n = game.s.owned[item.id] ?? 0}
  {@const mm = milestoneMult(n)}
  {@const open = game.isUnlocked(item)}
  {@const active = n > 0 && hasCycle(item)}
  {#if open}
    <div class="item cat-{item.category}" class:owned={n > 0} class:active>
      <div class="icon" style:animation-duration={active ? period(item, n) : undefined}>{item.icon}</div>
      <div>
        <div class="name">{item.name}{#if n}<span>×{n}{#if item.max}/{item.max}{/if}{#if mm > 1} · {mm}× bonus{/if}</span>{/if}</div>
        <div class="blurb">{item.blurb}</div>
        <div class="truth">{item.truth}</div>
        <div class="fx">{describe(item)}</div>
        {#if n > 0 && item.effects.autoTaps}
          <div class="working">{working(item, n)}</div>
        {/if}
        {#if active}
          <div class="cycle"><div style:animation-duration={period(item, n)}></div></div>
        {/if}
      </div>
      <button class="buy" disabled={!game.canBuy(item)} onclick={() => game.buy(item)}>
        {item.max && n >= item.max ? 'MAX' : money(itemCost(item, n))}
      </button>
    </div>
  {:else}
    <div class="item locked">
      <div class="icon">🔒</div>
      <div>
        <div class="name">{item.name}</div>
        <div class="truth">{unlockHint(item)}</div>
      </div>
    </div>
  {/if}
{/each}

<style>
  .count {
    white-space: nowrap;
  }
  .item {
    grid-template-columns: auto 1fr auto;
  }
  .icon {
    font-size: 1.6rem;
    width: 36px;
    text-align: center;
    filter: grayscale(0.6);
  }
  .owned .icon {
    filter: none;
  }
  .active .icon {
    animation: wiggle ease-in-out infinite;
  }
  .locked {
    opacity: 0.45;
  }
  .working {
    font-size: 0.75rem;
    color: var(--green);
    margin-top: 4px;
    font-variant-numeric: tabular-nums;
  }
  .cycle {
    height: 3px;
    background: var(--panel-2);
    border-radius: 2px;
    margin-top: 6px;
    overflow: hidden;
  }
  .cycle div {
    height: 100%;
    width: 100%;
    background: var(--gold-dim);
    transform-origin: left;
    animation: fillCycle linear infinite;
  }
  .cat-ministry .cycle div {
    background: var(--green);
  }
  .cat-pastoral .cycle div {
    background: var(--heat);
  }
  @media (max-width: 340px) {
    .icon { width: 26px; font-size: 1.2rem; }
    .working { font-size: 0.68rem; }
  }
  @keyframes fillCycle {
    from { transform: scaleX(0); }
    to { transform: scaleX(1); }
  }
  @keyframes wiggle {
    0%, 100% { transform: rotate(-6deg); }
    50% { transform: rotate(6deg); }
  }
</style>
