<script lang="ts">
  import { game, itemCost, milestoneMult, unlockHint } from '../game/state.svelte';
  import { ITEMS } from '../game/content';
  import { fmt, money } from '../game/format';
  import { tutorial } from '../game/tutorial.svelte';
  import type { Category, Item } from '../game/types';

  let { category }: { category: Category } = $props();

  const items = $derived(ITEMS.filter((i) => i.category === category));
  const staffPreachers = $derived(category === 'staff' ? items.filter((i) => !i.effects.oratoryPerSec) : []);
  const staffTraining = $derived(category === 'staff' ? items.filter((i) => Boolean(i.effects.oratoryPerSec)) : []);
  const curBldg = $derived(game.currentBuilding);
  const nextBldg = $derived(game.nextBuilding);
  const reqOwnedItem = $derived(nextBldg?.minOwned ? ITEMS.find((i) => i.id === nextBldg.minOwned![0]) : undefined);
  const canMoveUp = $derived(game.canUpgradeBuilding());

  /** What this stack of staff is producing right now. */
  function working(i: Item, n: number): string {
    if (!i.effects.autoTaps || !n) return '';
    const st = game.stats;
    const rate = i.effects.autoTaps * n * milestoneMult(n);
    const souls = rate * st.soulsPerTap * (1 + Math.sqrt(game.s.congregation) * 0.25) * 0.25 * 0.4;
    const cash = rate * (st.gross * 0.14 + 0.75) * 0.25;
    return `▶ preaching ${rate < 10 ? rate.toFixed(1) : Math.round(rate)}×/s → +${fmt(souls, 1)} souls/s · +${money(cash)}/s`;
  }

  type EffectChip = { text: string; tone?: 'good' | 'warn' | 'cool' | 'gold' };
  const chairsCoachActive = $derived(
    category === 'church' &&
      !tutorial.d.skipped &&
      tutorial.d.donePreach &&
      !tutorial.d.doneChairs &&
      !game.s.modal &&
      !game.s.ended
  );

  $effect(() => {
    if (chairsCoachActive && (game.s.owned['chairs'] ?? 0) > tutorial.buyBaseline) {
      tutorial.completeChairs();
    }
  });

  function effectChips(i: Item): EffectChip[] {
    const e = i.effects;
    const out: EffectChip[] = [];
    if (e.capacity) out.push({ text: `🪑 +${e.capacity} seats`, tone: 'gold' });
    if (e.attraction) out.push({ text: `👥 +${e.attraction}/s draw`, tone: 'good' });
    if (e.faithRegen) out.push({ text: `✨ +Faith`, tone: 'good' });
    if (e.soulsPerTap) out.push({ text: `✦ +${e.soulsPerTap} souls/tap`, tone: 'gold' });
    if (e.soulsPerSec) out.push({ text: `✦ +${e.soulsPerSec} souls/s`, tone: 'gold' });
    if (e.cashPerSec) out.push({ text: `💵 +$${e.cashPerSec}/s`, tone: 'good' });
    if (e.autoTaps) out.push({ text: `🤖 ${e.autoTaps}×/s auto-preach`, tone: 'gold' });
    if (e.oratoryPerSec) {
      out.push({
        text: `🎤 +${(e.oratoryPerSec * 60).toFixed(1)}/yr${e.oratoryCap ? ` (cap ${e.oratoryCap}%)` : ''}`,
        tone: 'gold',
      });
    }
    if (e.incomeMult) out.push({ text: `💵 ×${e.incomeMult} plate`, tone: 'good' });
    if (e.upkeep) out.push({ text: `−$${e.upkeep}/s upkeep`, tone: 'warn' });
    if (e.heatPerSec && e.heatPerSec > 0) out.push({ text: `🚨 +Heat/s`, tone: 'warn' });
    if (e.heatPerSec && e.heatPerSec < 0) out.push({ text: `🧊 −Heat/s`, tone: 'cool' });
    if (i.onBuy?.heat && i.onBuy.heat > 0) out.push({ text: `🚨 +${i.onBuy.heat} Heat`, tone: 'warn' });
    if (i.onBuy?.heat && i.onBuy.heat < 0) out.push({ text: `🧊 −${Math.abs(i.onBuy.heat)} Heat`, tone: 'cool' });
    return out;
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

{#if category === 'church'}
  <div class="venue-card" class:ready={canMoveUp}>
    <div class="venue-top">
      <div class="venue-now">
        <span class="venue-tag">Tier {curBldg.tier} · Current Building</span>
        <div class="venue-title">{curBldg.icon} {curBldg.name}</div>
        <div class="venue-meta">
          {#if Number.isFinite(curBldg.maxCapacity)}
            Fire-code max: {curBldg.maxCapacity.toLocaleString()} seats
          {:else}
            Unlimited seating · Top venue tier
          {/if}
          {#if curBldg.attractionMult > 1} · ×{curBldg.attractionMult.toFixed(2)} draw{/if}
        </div>
      </div>
    </div>

    {#if nextBldg}
      {@const congOk = game.s.congregation >= nextBldg.minCongregation}
      {@const oratOk = !nextBldg.minOratory || game.s.oratory >= nextBldg.minOratory}
      {@const ownHave = nextBldg.minOwned ? (game.s.owned[nextBldg.minOwned[0]] ?? 0) : 0}
      {@const ownOk = !nextBldg.minOwned || ownHave >= nextBldg.minOwned[1]}
      {@const nextCost = game.buildingCost(nextBldg)}
      {@const discounted = nextCost < nextBldg.cost}
      {@const cashOk = game.s.cash >= nextCost}
      <div class="venue-next">
        <div class="venue-next-info">
          <div class="venue-next-title">Next: {nextBldg.icon} {nextBldg.name}</div>
          <div class="venue-blurb">{nextBldg.blurb}</div>
          <div class="venue-perks">
            +{nextBldg.baseCapacity.toLocaleString()} base seats ·
            {Number.isFinite(nextBldg.maxCapacity) ? `up to ${nextBldg.maxCapacity.toLocaleString()} max` : 'unlimited seating'} ·
            ×{nextBldg.attractionMult.toFixed(2)} draw
          </div>
          <div class="venue-reqs">
            <span class="req" class:ok={congOk}>{congOk ? '✓' : '○'} {Math.floor(game.s.congregation).toLocaleString()}/{nextBldg.minCongregation.toLocaleString()} members</span>
            {#if nextBldg.minOwned}
              <span class="req" class:ok={ownOk}>{ownOk ? '✓' : '○'} {ownHave}/{nextBldg.minOwned[1]} {reqOwnedItem?.name ?? nextBldg.minOwned[0]}</span>
            {/if}
            {#if nextBldg.minOratory}
              <span class="req" class:ok={oratOk}>{oratOk ? '✓' : '○'} {Math.floor(game.s.oratory)}/{nextBldg.minOratory}% Charisma</span>
            {/if}
            <span class="req" class:ok={cashOk}>{cashOk ? '✓' : '○'} {money(nextCost)}{#if discounted} (25% rebrand){/if}</span>
          </div>
        </div>
        <button class="buy venue-btn" disabled={!canMoveUp} onclick={() => game.upgradeBuilding()}>
          Move up<br /><small>{money(nextCost)}</small>
        </button>
      </div>
      {#if game.stats.capacityCapped}
        <div class="venue-cap-warn">⚠️ Fire-code cap reached ({curBldg.maxCapacity.toLocaleString()} seats) — meet the requirements above to move up!</div>
      {/if}
    {/if}
  </div>
{/if}

{#snippet itemCard(item: Item)}
  {@const n = game.s.owned[item.id] ?? 0}
  {@const mm = milestoneMult(n)}
  {@const open = game.isUnlocked(item)}
  {@const active = n > 0 && hasCycle(item)}
  {@const isChairsCoach = chairsCoachActive && item.id === 'chairs'}
  {@const chips = effectChips(item)}
  {#if open}
    {#if isChairsCoach}
      <div class="item-coach" role="status">
        <span>👆 <b>Step 2:</b> Buy <b>Folding Chairs</b> to grow your crowd &amp; earn passive cash!</span>
        <button type="button" class="ic-skip" onclick={() => tutorial.skipAll()}>Skip</button>
      </div>
    {/if}
    <div class="item cat-{item.category}" class:owned={n > 0} class:active class:coach-glow={isChairsCoach}>
      <div class="icon" style:animation-duration={active ? period(item, n) : undefined}>{item.icon}</div>
      <div>
        <div class="name">{item.name}{#if n}<span>×{n}{#if item.max}/{item.max}{/if}{#if mm > 1} · {mm}× bonus{/if}</span>{/if}</div>
        {#if chips.length > 0}
          <div class="chips">
            {#each chips as c}
              <span class="chip {c.tone ?? ''}">{c.text}</span>
            {/each}
          </div>
        {/if}
        <div class="blurb">{item.blurb}</div>
        <div class="truth">{item.truth}</div>
        {#if n > 0 && item.effects.autoTaps}
          <div class="working">{working(item, n)}</div>
        {/if}
        {#if active}
          <div class="cycle"><div style:animation-duration={period(item, n)}></div></div>
        {/if}
      </div>
      <button class="buy" class:coach-buy={isChairsCoach && game.canBuy(item)} disabled={!game.canBuy(item)} onclick={() => game.buy(item)}>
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
{/snippet}

{#if category === 'staff'}
  <div class="staff-head">
    <b>🤖 Auto-Preachers</b>
    <p>Tap Preach automatically every second for passive Souls, Cash &amp; Faith. Catch: letting staff do all the talking makes your personal Charisma rust faster — pair them with Training below.</p>
  </div>
  {#each staffPreachers as item (item.id)}
    {@render itemCard(item)}
  {/each}

  <div class="staff-head training">
    <b>🎓 Charisma Training</b>
    <p>Passively raises your Charisma up to each course's cap so your sermons hit harder, crowd growth stays strong, and staff rust stays offset.</p>
  </div>
  {#each staffTraining as item (item.id)}
    {@render itemCard(item)}
  {/each}
{:else}
  {#each items as item (item.id)}
    {@render itemCard(item)}
  {/each}
{/if}

<style>
  .staff-head {
    background: linear-gradient(180deg, rgba(227, 179, 65, 0.08), var(--panel));
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: 8px 11px;
    margin-bottom: 8px;
  }
  .staff-head.training {
    margin-top: 12px;
  }
  .staff-head b {
    display: block;
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.09em;
    color: var(--gold);
    margin-bottom: 2px;
  }
  .staff-head p {
    margin: 0;
    font-size: 0.76rem;
    line-height: 1.4;
    color: var(--muted);
  }
  .item {
    grid-template-columns: auto minmax(0, 1fr) auto;
  }
  .item > div {
    min-width: 0;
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
  .venue-card {
    background: linear-gradient(180deg, rgba(227, 179, 65, 0.08), var(--panel));
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: 10px 12px;
    margin-bottom: 8px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .venue-card.ready {
    border-color: var(--gold);
    box-shadow: 0 0 18px rgba(227, 179, 65, 0.22);
  }
  .venue-tag {
    font-size: 0.65rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--gold);
  }
  .venue-title {
    font-size: 0.98rem;
    font-weight: 700;
    color: var(--text);
  }
  .venue-meta {
    font-size: 0.74rem;
    color: var(--muted);
  }
  .venue-next {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 10px;
    align-items: center;
    padding-top: 8px;
    border-top: 1px solid var(--line);
  }
  .venue-next-title {
    font-size: 0.88rem;
    font-weight: 600;
    color: var(--gold);
  }
  .venue-blurb {
    font-size: 0.76rem;
    color: var(--muted);
    margin: 2px 0;
  }
  .venue-perks {
    font-size: 0.72rem;
    color: var(--text);
    opacity: 0.85;
    margin-bottom: 5px;
  }
  .venue-reqs {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 8px;
    font-size: 0.72rem;
    font-variant-numeric: tabular-nums;
  }
  .req {
    color: var(--muted);
  }
  .req.ok {
    color: var(--green);
    font-weight: 600;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin: 3px 0 4px;
  }
  .chip {
    font-size: 0.66rem;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 5px;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.1);
    color: #e4d8c5;
    white-space: nowrap;
  }
  .chip.gold {
    background: rgba(227, 179, 65, 0.14);
    border-color: rgba(227, 179, 65, 0.35);
    color: #fae094;
  }
  .chip.good {
    background: rgba(102, 194, 132, 0.14);
    border-color: rgba(102, 194, 132, 0.35);
    color: #9be8b4;
  }
  .chip.cool {
    background: rgba(94, 220, 255, 0.14);
    border-color: rgba(94, 220, 255, 0.38);
    color: #9befff;
  }
  .chip.warn {
    background: rgba(224, 86, 75, 0.15);
    border-color: rgba(224, 86, 75, 0.38);
    color: #ffada4;
  }
  .item-coach {
    margin: 2px 0 6px;
    padding: 7px 10px;
    border-radius: 9px;
    background: rgba(38, 29, 14, 0.94);
    border: 1px solid rgba(227, 179, 65, 0.65);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 0.74rem;
    color: #f6ead4;
  }
  .item-coach b {
    color: #fae094;
  }
  .ic-skip {
    background: transparent;
    border: 0;
    color: var(--muted);
    font-size: 0.66rem;
    text-decoration: underline;
    cursor: pointer;
    flex: none;
  }
  .item.coach-glow {
    border-color: rgba(246, 213, 122, 0.85);
    box-shadow: 0 0 18px rgba(227, 179, 65, 0.25);
  }
  .buy.coach-buy {
    animation: buyCoachPulse 1.2s ease-in-out infinite;
  }
  @keyframes buyCoachPulse {
    0%, 100% { box-shadow: 0 0 0 0 rgba(246, 213, 122, 0.55); }
    50% { box-shadow: 0 0 0 5px rgba(246, 213, 122, 0.25); }
  }
  .venue-btn {
    min-width: 82px;
    line-height: 1.2;
    padding: 7px 10px;
  }
  .venue-btn small {
    font-size: 0.72rem;
    opacity: 0.9;
  }
  .venue-cap-warn {
    font-size: 0.73rem;
    color: #f6d57a;
    background: rgba(227, 179, 65, 0.12);
    border: 1px solid rgba(227, 179, 65, 0.35);
    border-radius: 6px;
    padding: 5px 8px;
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
