<script lang="ts">
  import { onMount } from 'svelte';
  import { ENDINGS } from '../game/content';
  import { money, whole } from '../game/format';
  import {
    buildShareText,
    fetchLeaderboard,
    isRemoteLeaderboardConfigured,
    type BoardCategory,
    type BoardPeriod,
    type BoardRow,
  } from '../game/leaderboard';
  import { game } from '../game/state.svelte';

  const categories: { id: BoardCategory; label: string; metric: string }[] = [
    { id: 'saved', label: 'Most Saved', metric: 'Souls "Saved"' },
    { id: 'realdeals', label: 'Real Deals', metric: 'Lives Changed' },
    { id: 'kept', label: 'Most Kept', metric: 'Personal Net Worth' },
    { id: 'lost', label: 'Most Lost', metric: 'Souls Lost' },
    { id: 'devils', label: '😈 Devils', metric: 'Souls Claimed' },
    { id: 'crash', label: 'Fastest Crash', metric: 'Years Survived' },
  ];

  let cat = $state<BoardCategory>('saved');
  let period = $state<BoardPeriod>('weekly');
  let rows = $state<BoardRow[]>([]);
  let remote = $state(false);
  let loading = $state(true);
  let copiedId = $state<string | null>(null);

  async function refresh() {
    loading = true;
    const res = await fetchLeaderboard(cat, period);
    rows = res.rows;
    remote = res.remote;
    loading = false;
  }

  onMount(() => {
    void refresh();
  });

  $effect(() => {
    // Re-fetch when category, period, or game-ended state changes.
    void cat;
    void period;
    void game.s.ended;
    void refresh();
  });

  const endingMeta = (id: string) => ENDINGS.find((e) => e.id === id);

  function metricValue(r: BoardRow): string {
    if (cat === 'saved') return whole(r.souls);
    if (cat === 'lost' || cat === 'devils') return whole(r.soulsLost);
    if (cat === 'kept') return money(r.personal);
    if (cat === 'realdeals') return `${r.lives.toLocaleString()} lives`;
    return `Yr ${r.years}`;
  }

  async function shareRow(r: BoardRow) {
    const txt = buildShareText(r);
    try {
      await navigator.clipboard.writeText(txt);
      copiedId = r.id;
      setTimeout(() => {
        if (copiedId === r.id) copiedId = null;
      }, 1800);
    } catch {
      prompt('Copy your Non-Prophet result:', txt);
    }
  }
</script>

<section class="board">
  <div class="b-top">
    <div>
      <div class="b-kicker">Shared Leaderboard</div>
      <div class="b-status">
        {#if remote}
          🌐 Global Live Board
        {:else if isRemoteLeaderboardConfigured}
          ⚠️ Offline — showing local &amp; seeded board
        {:else}
          🏛️ Local &amp; Seeded Board · Finish a run to rank
        {/if}
      </div>
    </div>
    <div class="period">
      <button class:on={period === 'weekly'} onclick={() => (period = 'weekly')}>Weekly</button>
      <button class:on={period === 'alltime'} onclick={() => (period = 'alltime')}>All-Time</button>
    </div>
  </div>

  <div class="cats">
    {#each categories as c}
      <button class:on={cat === c.id} onclick={() => (cat = c.id)}>{c.label}</button>
    {/each}
  </div>

  <div class="list-card">
    <div class="list-head">
      <span>Rank · Pastor</span>
      <span>{categories.find((c) => c.id === cat)?.metric}</span>
    </div>
    {#if loading && !rows.length}
      <div class="empty">Consulting the Ledger…</div>
    {:else if !rows.length}
      <div class="empty">No pastors on this board yet. Finish a life (or get indicted) to claim #1.</div>
    {:else}
      <ol class="rows">
        {#each rows as r, i (r.id)}
          {@const end = endingMeta(r.ending)}
          <li class:you={r.isYou}>
            <span class="rank">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}</span>
            <div class="who">
              <div class="w-name">
                <b>{r.name}</b>
                {#if r.isYou}<span class="pill you">YOU</span>{/if}
                {#if r.blessed}<span class="pill blessed" title="Official Thank-You Note recipient">✨</span>{/if}
                {#if r.otherSide}<span class="pill other" title="The Other Side">🔱</span>{/if}
              </div>
              <div class="w-sub">
                {r.church} · <i class:loss={end?.loss}>{end?.title ?? r.ending}</i> · Yr {r.years}
              </div>
            </div>
            <div class="val">
              <b>{metricValue(r)}</b>
              {#if r.isYou}
                <button class="share-mini" onclick={() => shareRow(r)}>
                  {copiedId === r.id ? 'Copied!' : 'Share'}
                </button>
              {/if}
            </div>
          </li>
        {/each}
      </ol>
    {/if}
  </div>
</section>

<style>
  .board {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .b-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: 9px 12px;
  }
  .b-kicker {
    font-size: 0.64rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--gold);
  }
  .b-status {
    font-size: 0.76rem;
    color: var(--muted);
    margin-top: 2px;
  }
  .period {
    display: flex;
    gap: 4px;
  }
  .period button {
    padding: 4px 8px;
    font-size: 0.72rem;
    border-radius: 6px;
    background: var(--bg);
    color: var(--muted);
    border: 1px solid var(--line);
  }
  .period button.on {
    border-color: var(--gold-dim);
    color: var(--gold);
    background: rgba(227, 179, 65, 0.12);
  }
  .cats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 5px;
  }
  .cats button {
    padding: 5px 6px;
    font-size: 0.72rem;
    border-radius: 7px;
    background: var(--panel);
    color: var(--muted);
    border: 1px solid var(--line);
    text-align: center;
  }
  .cats button.on {
    border-color: var(--gold);
    color: var(--gold);
    background: rgba(227, 179, 65, 0.14);
    font-weight: 600;
  }
  .list-card {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: 8px 10px;
  }
  .list-head {
    display: flex;
    justify-content: space-between;
    font-size: 0.66rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--muted);
    padding-bottom: 6px;
  }
  .rows {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .rows li {
    display: grid;
    grid-template-columns: 28px 1fr auto;
    align-items: center;
    gap: 8px;
    padding: 7px 4px;
    border-top: 1px solid var(--line);
  }
  .rows li.you {
    background: rgba(227, 179, 65, 0.1);
    border-radius: 6px;
  }
  .rank {
    text-align: center;
    font-size: 0.85rem;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  .w-name {
    font-size: 0.84rem;
  }
  .w-sub {
    font-size: 0.7rem;
    color: var(--muted);
  }
  .w-sub i.loss {
    color: var(--red);
  }
  .pill {
    display: inline-block;
    font-size: 0.6rem;
    font-weight: 700;
    padding: 1px 4px;
    border-radius: 4px;
    margin-left: 4px;
    vertical-align: middle;
  }
  .pill.you {
    background: var(--gold);
    color: #1a1206;
  }
  .pill.other {
    background: rgba(180, 40, 40, 0.3);
    color: #ff9c8e;
  }
  .val {
    text-align: right;
    font-size: 0.84rem;
    color: var(--gold);
    font-variant-numeric: tabular-nums;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 3px;
  }
  .share-mini {
    padding: 2px 6px;
    font-size: 0.66rem;
    border-radius: 5px;
  }
  .empty {
    padding: 18px 8px;
    text-align: center;
    font-size: 0.82rem;
    color: var(--muted);
  }
</style>
