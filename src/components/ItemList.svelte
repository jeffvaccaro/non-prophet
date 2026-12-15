<script lang="ts">
  import { game, itemCost, milestoneMult } from '../game/state.svelte';
  import { ITEMS } from '../game/content';
  import { money } from '../game/format';
  import type { Category, Item } from '../game/types';

  let { category }: { category: Category } = $props();

  const items = $derived(ITEMS.filter((i) => i.category === category));

  function describe(i: Item): string {
    const e = i.effects;
    const out: string[] = [];
    if (e.capacity) out.push(`+${e.capacity} capacity`);
    if (e.attraction) out.push(`+${e.attraction} draw/s`);
    if (e.faithRegen) out.push(`+faith`);
    if (e.soulsPerTap) out.push(`+${e.soulsPerTap} souls/tap`);
    if (e.soulsPerSec) out.push(`+${e.soulsPerSec} souls/s`);
    if (e.cashPerSec) out.push(`+$${e.cashPerSec}/s`);
    if (e.incomeMult) out.push(`×${e.incomeMult} income`);
    if (e.upkeep) out.push(`−$${e.upkeep}/s upkeep`);
    if (e.heatPerSec && e.heatPerSec > 0) out.push('+heat');
    if (e.heatPerSec && e.heatPerSec < 0) out.push('−heat');
    if (i.onBuy?.heat && i.onBuy.heat > 0) out.push(`+${i.onBuy.heat} heat`);
    if (i.onBuy?.heat && i.onBuy.heat < 0) out.push(`${i.onBuy.heat} heat`);
    return out.join(' · ');
  }
</script>

{#each items as item (item.id)}
  {@const n = game.s.owned[item.id] ?? 0}
  {@const mm = milestoneMult(n)}
  <div class="item {item.category}">
    <div>
      <div class="name">{item.name}{#if n}<span>×{n}{#if mm > 1} · {mm}× bonus{/if}</span>{/if}</div>
      <div class="blurb">{item.blurb}</div>
      <div class="truth">{item.truth}</div>
      <div class="fx">{describe(item)}</div>
    </div>
    <button class="buy" disabled={!game.canBuy(item)} onclick={() => game.buy(item)}>
      {money(itemCost(item, n))}
    </button>
  </div>
{/each}
