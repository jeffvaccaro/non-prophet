<script lang="ts">
  import { ENDINGS } from '../game/content';
  import { money, whole } from '../game/format';
  import { buildShareText } from '../game/leaderboard';
  import { shareOrCopy } from '../game/share';
  import { game, loadHall } from '../game/state.svelte';
  import { TROPHY_META, type TrophyTier } from '../game/trophies';
  import type { Ending } from '../game/types';

  type Filter = 'all' | 'golden' | 'secret' | 'downfall';

  const s = $derived(game.s);
  const hall = $derived((s.ended, loadHall()));
  const discoveredMap = $derived.by(() => {
    const map = new Map<string, (typeof hall)[number]>();
    for (const h of hall) {
      const prev = map.get(h.ending);
      if (!prev || h.souls > prev.souls) map.set(h.ending, h);
    }
    return map;
  });

  const showOtherSide = $derived(
    game.otherSideUnlocked || discoveredMap.has('overlord') || discoveredMap.has('redeemed')
  );
  const allCollectibles = $derived(
    ENDINGS.filter((e) => showOtherSide || (e.id !== 'overlord' && e.id !== 'redeemed'))
  );
  const unlockedCount = $derived(allCollectibles.filter((e) => discoveredMap.has(e.id)).length);
  const pctDone = $derived(
    allCollectibles.length > 0 ? Math.round((unlockedCount / allCollectibles.length) * 100) : 0
  );

  let filter = $state<Filter>('all');
  let selectedId = $state<string | null>(null);
  let copied = $state(false);

  const visibleEndings = $derived.by(() => {
    if (filter === 'all') return allCollectibles;
    return allCollectibles.filter((e) => {
      const tier: TrophyTier = TROPHY_META[e.id]?.tier ?? 'showbiz';
      if (filter === 'golden') return tier === 'celestial' || tier === 'showbiz';
      if (filter === 'secret') return tier === 'secret' || tier === 'otherside';
      return tier === 'downfall' || tier === 'notorious';
    });
  });

  const selected: Ending | null = $derived(
    allCollectibles.find((e) => e.id === selectedId) ?? null
  );
  const selectedMeta = $derived(selected ? TROPHY_META[selected.id] : null);
  const selectedRun = $derived(selected ? discoveredMap.get(selected.id) ?? null : null);

  async function shareSelected() {
    if (!selectedRun) return;
    const res = await shareOrCopy(buildShareText(selectedRun), 'Non-Prophet');
    if (res !== 'failed') {
      copied = true;
      setTimeout(() => (copied = false), 1800);
    }
  }
</script>

<div class="card shelf" id="ending-trophy-shelf">
  <div class="sh-top">
    <div>
      <div class="k">Ending Trophy Shelf</div>
      <div class="sh-count">
        <b>{unlockedCount}</b> / {allCollectibles.length} Endings Unlocked
        <span class="sh-pct">{pctDone}%</span>
      </div>
    </div>
    <div class="sh-crown" aria-hidden="true">
      {unlockedCount === allCollectibles.length ? '👑' : unlockedCount >= 8 ? '🌟' : '🏆'}
    </div>
  </div>

  <div class="sh-bar" aria-hidden="true">
    <div style:width="{pctDone}%"></div>
  </div>

  <div class="sh-filters" role="tablist" aria-label="Filter endings">
    <button type="button" class:on={filter === 'all'} onclick={() => (filter = 'all')}>All ({allCollectibles.length})</button>
    <button type="button" class:on={filter === 'golden'} onclick={() => (filter = 'golden')}>🏆 Golden</button>
    <button type="button" class:on={filter === 'secret'} onclick={() => (filter = 'secret')}>✨ Secret</button>
    <button type="button" class:on={filter === 'downfall'} onclick={() => (filter = 'downfall')}>🔥 Dark</button>
  </div>

  <div class="medallion-grid">
    {#each visibleEndings as end (end.id)}
      {@const meta = TROPHY_META[end.id]}
      {@const got = discoveredMap.has(end.id)}
      <button
        type="button"
        class="med-tile tier-{meta.tier}"
        class:got
        class:picked={selectedId === end.id}
        onclick={() => (selectedId = selectedId === end.id ? null : end.id)}
      >
        <div class="med-coin" aria-hidden="true">
          {#if got}
            <span class="med-ico">{meta.icon}</span>
          {:else}
            <span class="med-sil">{meta.icon}</span>
            <span class="med-lock">🔒</span>
          {/if}
        </div>
        <div class="med-name">{got ? end.title : '???'}</div>
        <div class="med-sub">{got ? meta.tierLabel : meta.teaser}</div>
      </button>
    {/each}
  </div>

  {#if selected && selectedMeta}
    <div class="plaque tier-{selectedMeta.tier}" class:got={Boolean(selectedRun)}>
      <div class="pl-head">
        <span class="pl-coin">{selectedRun ? selectedMeta.icon : '🔒'}</span>
        <div class="pl-title-wrap">
          <span class="pl-tier">{selectedMeta.tierLabel} Ending</span>
          <b>{selectedRun ? selected.title : 'Undiscovered Ending'}</b>
        </div>
        {#if selectedRun}
          <button type="button" class="pl-share" onclick={shareSelected}>{copied ? 'Copied!' : 'Share'}</button>
        {/if}
      </div>

      {#if selectedRun}
        <div class="pl-stats">
          <span><b>{selectedRun.name}</b> of {selectedRun.church}</span>
          <span>{whole(selectedRun.souls)} saved · {(selectedRun.lives ?? 0).toLocaleString()} real lives · {money(selectedRun.personal)} kept · {selectedRun.years} yrs</span>
        </div>
        <div class="pl-quote">
          "{selected.lines[selected.lines.length - 1]}"
        </div>
      {:else}
        <div class="pl-clue">
          <b>How to unlock:</b> {selected.hint ?? selectedMeta.clue ?? 'Discover this ending through a unique career path.'}
        </div>
      {/if}
    </div>
  {:else}
    <div class="sh-hint">Tap any medallion to inspect clues or re-read unlocked Gatekeeper verdicts.</div>
  {/if}
</div>

<style>
  .shelf {
    background: linear-gradient(180deg, rgba(227, 179, 65, 0.08), var(--panel));
    border: 1px solid rgba(227, 179, 65, 0.32);
  }
  .sh-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .sh-count {
    font-size: 0.92rem;
    color: #efe3ce;
    margin-top: 2px;
  }
  .sh-count b {
    color: #ffe082;
    font-size: 1.08rem;
  }
  .sh-pct {
    margin-left: 6px;
    font-size: 0.68rem;
    font-weight: 800;
    color: #1a1106;
    background: #f6d57a;
    padding: 1px 6px;
    border-radius: 999px;
    vertical-align: middle;
  }
  .sh-crown {
    font-size: 1.55rem;
    filter: drop-shadow(0 0 8px rgba(246, 213, 122, 0.5));
  }
  .sh-bar {
    height: 6px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.08);
    overflow: hidden;
    margin: 8px 0 9px;
  }
  .sh-bar div {
    height: 100%;
    background: linear-gradient(90deg, #c99426, #ffe082);
    transition: width 0.35s ease;
  }
  .sh-filters {
    display: flex;
    gap: 5px;
    margin-bottom: 10px;
    flex-wrap: wrap;
  }
  .sh-filters button {
    flex: 1 1 auto;
    font-size: 0.68rem;
    font-weight: 700;
    padding: 5px 6px;
    border-radius: 7px;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid var(--line);
    color: var(--muted);
  }
  .sh-filters button.on {
    background: rgba(227, 179, 65, 0.18);
    border-color: rgba(246, 213, 122, 0.65);
    color: #ffe28a;
  }
  .medallion-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 7px;
  }
  .med-tile {
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 4px;
    padding: 9px 5px 8px;
    border-radius: 10px;
    background: rgba(18, 14, 11, 0.72);
    border: 1px solid rgba(255, 255, 255, 0.08);
    cursor: pointer;
    transition: transform 0.12s, border-color 0.15s, background 0.15s;
  }
  .med-tile:active {
    transform: scale(0.97);
  }
  .med-tile.picked {
    border-color: #ffe082;
    background: rgba(227, 179, 65, 0.12);
  }
  .med-tile.got.tier-celestial,
  .med-tile.got.tier-showbiz {
    background: linear-gradient(180deg, rgba(227, 179, 65, 0.18), rgba(32, 24, 14, 0.9));
    border-color: rgba(246, 213, 122, 0.62);
  }
  .med-tile.got.tier-secret {
    background: linear-gradient(180deg, rgba(168, 116, 245, 0.2), rgba(28, 18, 36, 0.9));
    border-color: rgba(196, 155, 255, 0.68);
  }
  .med-tile.got.tier-notorious,
  .med-tile.got.tier-downfall,
  .med-tile.got.tier-otherside {
    background: linear-gradient(180deg, rgba(217, 72, 65, 0.2), rgba(36, 14, 15, 0.92));
    border-color: rgba(242, 112, 100, 0.65);
  }
  .med-coin {
    position: relative;
    width: 42px;
    height: 42px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: radial-gradient(circle at 35% 30%, #2d251e, #15110e);
    border: 1.5px dashed rgba(255, 255, 255, 0.18);
  }
  .med-tile.got .med-coin {
    border-style: solid;
    border-color: #f6d57a;
    background: radial-gradient(circle at 35% 28%, #5c4316, #21170a);
    box-shadow: 0 0 12px rgba(246, 213, 122, 0.32);
  }
  .med-tile.got.tier-secret .med-coin {
    border-color: #d6b4ff;
    background: radial-gradient(circle at 35% 28%, #4d2970, #1b1029);
    box-shadow: 0 0 12px rgba(185, 130, 255, 0.36);
  }
  .med-tile.got.tier-notorious .med-coin,
  .med-tile.got.tier-downfall .med-coin,
  .med-tile.got.tier-otherside .med-coin {
    border-color: #ff8070;
    background: radial-gradient(circle at 35% 28%, #631b1a, #240c0c);
    box-shadow: 0 0 12px rgba(255, 100, 88, 0.32);
  }
  .med-ico {
    font-size: 1.25rem;
    line-height: 1;
  }
  .med-sil {
    font-size: 1.15rem;
    line-height: 1;
    filter: brightness(0) opacity(0.32);
  }
  .med-lock {
    position: absolute;
    font-size: 0.68rem;
    bottom: -3px;
    right: -3px;
    background: #1b1511;
    border: 1px solid rgba(255, 255, 255, 0.16);
    border-radius: 50%;
    width: 17px;
    height: 17px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .med-name {
    font-size: 0.68rem;
    font-weight: 700;
    line-height: 1.2;
    color: #9b8c78;
    width: 100%;
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
  }
  .med-tile.got .med-name {
    color: #fff3d2;
  }
  .med-sub {
    font-size: 0.58rem;
    line-height: 1.2;
    color: #7d6f5d;
    width: 100%;
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
  }
  .med-tile.got .med-sub {
    color: #e3b341;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    font-weight: 700;
  }
  .med-tile.got.tier-secret .med-sub {
    color: #d6b4ff;
  }
  .med-tile.got.tier-notorious .med-sub,
  .med-tile.got.tier-downfall .med-sub,
  .med-tile.got.tier-otherside .med-sub {
    color: #ff9c8e;
  }
  .plaque {
    margin-top: 10px;
    padding: 10px 11px;
    border-radius: 10px;
    background: rgba(16, 13, 10, 0.92);
    border: 1px solid rgba(227, 179, 65, 0.45);
    text-align: left;
  }
  .plaque.got.tier-secret {
    border-color: rgba(196, 155, 255, 0.6);
  }
  .plaque.got.tier-downfall,
  .plaque.got.tier-notorious,
  .plaque.got.tier-otherside {
    border-color: rgba(242, 112, 100, 0.6);
  }
  .pl-head {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 6px;
  }
  .pl-coin {
    font-size: 1.4rem;
    line-height: 1;
  }
  .pl-title-wrap {
    flex: 1;
    min-width: 0;
  }
  .pl-tier {
    display: block;
    font-size: 0.6rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--gold);
    font-weight: 700;
  }
  .pl-title-wrap b {
    font-size: 0.88rem;
    color: #fff6df;
  }
  .pl-share {
    padding: 4px 9px;
    font-size: 0.68rem;
    font-weight: 700;
    border-radius: 7px;
    background: rgba(227, 179, 65, 0.16);
    border: 1px solid rgba(246, 213, 122, 0.5);
    color: #ffe28a;
  }
  .pl-stats {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 0.72rem;
    color: #d6c8b4;
    margin-bottom: 6px;
  }
  .pl-quote {
    font-size: 0.76rem;
    font-style: italic;
    color: #f3e5cc;
    line-height: 1.4;
    padding-top: 6px;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
  }
  .pl-clue {
    font-size: 0.76rem;
    line-height: 1.4;
    color: #dfd0ba;
  }
  .pl-clue b {
    color: #ffe082;
  }
  .sh-hint {
    margin-top: 8px;
    text-align: center;
    font-size: 0.68rem;
    color: var(--muted);
  }
</style>
