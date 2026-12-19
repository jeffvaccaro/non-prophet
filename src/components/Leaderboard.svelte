<script lang="ts">
  import { ENDINGS } from '../game/content';
  import { money, whole } from '../game/format';
  import { copyText, shareOrCopy } from '../game/share';
  import {
    buildShareText,
    fetchLeaderboard,
    getRaidCooldownLeft,
    getRoomCode,
    isRemoteLeaderboardConfigured,
    setRoomCode,
    type BoardCategory,
    type BoardPeriod,
    type BoardRow,
  } from '../game/leaderboard';
  import { devil } from '../game/devil.svelte';
  import { targetFromBoardRow } from '../game/devilContent';
  import { ui } from '../game/ui.svelte';
  import { game } from '../game/state.svelte';

  const categories: { id: BoardCategory; label: string; metric: string }[] = [
    { id: 'saved', label: 'Most Saved', metric: 'Souls "Saved"' },
    { id: 'booms', label: '⚡ Boom Clicks', metric: 'Clicks in 1 Boom' },
    { id: 'realdeals', label: 'Real Deals', metric: 'Lives Changed' },
    { id: 'kept', label: 'Most Kept', metric: 'Personal Net Worth' },
    { id: 'lost', label: 'Most Lost', metric: 'Souls Lost' },
    { id: 'devils', label: '😈 Devils', metric: 'Souls Claimed' },
    { id: 'crash', label: 'Fastest Crash', metric: 'Years Survived' },
  ];

  let period = $state<BoardPeriod>('weekly');
  let roomCode = $state(getRoomCode());
  let roomDraft = $state(getRoomCode());
  let scope = $state<'global' | 'group'>(getRoomCode() ? 'group' : 'global');
  let inviteCopied = $state(false);
  let rows = $state<BoardRow[]>([]);
  let remote = $state(false);
  let loading = $state(true);
  let copiedId = $state<string | null>(null);
  let reqSeq = 0;

  async function refresh(c: BoardCategory, p: BoardPeriod, r: string) {
    const id = ++reqSeq;
    loading = true;
    const res = await fetchLeaderboard(c, p, r);
    if (id !== reqSeq) return; // Discard stale response from earlier tab/period click
    rows = res.rows;
    remote = res.remote;
    loading = false;
  }

  function joinRoom() {
    const clean = setRoomCode(roomDraft);
    roomCode = clean;
    roomDraft = clean;
    scope = clean ? 'group' : 'global';
  }

  function leaveRoom() {
    setRoomCode('');
    roomCode = '';
    roomDraft = '';
    scope = 'global';
  }

  async function copyInvite() {
    if (!roomCode) return;
    const url = `https://jeffvaccaro.github.io/non-prophet/?room=${roomCode}`;
    const ok = await copyText(url);
    if (ok) {
      inviteCopied = true;
      setTimeout(() => (inviteCopied = false), 2000);
    }
  }

  $effect(() => {
    // Single source of truth for fetches (category, period, scope, roomCode, ended state, or new Boom Record).
    const c = ui.boardCat;
    const p = period;
    const r = scope === 'group' ? roomCode : '';
    void game.s.ended;
    void game.s.bestBoomTaps;
    void refresh(c, p, r);
  });

  const endingMeta = (id: string) => ENDINGS.find((e) => e.id === id);

  function metricValue(r: BoardRow): string {
    const c = ui.boardCat;
    if (c === 'booms') return `${(r.boomClicks ?? 0).toLocaleString()} clicks`;
    if (c === 'saved') return whole(r.souls);
    if (c === 'lost' || c === 'devils') return whole(r.soulsLost);
    if (c === 'kept') return money(r.personal);
    if (c === 'realdeals') return `${r.lives.toLocaleString()} lives`;
    return `Yr ${r.years}`;
  }

  async function shareRow(r: BoardRow) {
    const txt = buildShareText(r);
    const res = await shareOrCopy(txt, 'Non-Prophet Leaderboard');
    if (res !== 'failed') {
      copiedId = r.id;
      setTimeout(() => {
        if (copiedId === r.id) copiedId = null;
      }, 1800);
    }
  }

  function raidRow(r: BoardRow) {
    const target = targetFromBoardRow(r);
    ui.devilActive = true;
    devil.startContract(target);
    window.scrollTo({ top: 0 });
  }
</script>

<section class="board">
  <div class="b-top">
    <div>
      <div class="b-kicker">Shared Leaderboard</div>
      <div class="b-status">
        {#if remote}
          {scope === 'group' && roomCode ? `👥 Private Group · ${roomCode}` : '🌐 Global Live Board'}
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

  <!-- Private Group Leaderboard Bar -->
  <div class="room-bar">
    <div class="scope-pills">
      <button class:on={scope === 'global'} onclick={() => (scope = 'global')}>🌐 Global</button>
      <button class:on={scope === 'group'} disabled={!roomCode} onclick={() => (scope = 'group')}>
        👥 Group{roomCode ? ` (${roomCode})` : ''}
      </button>
    </div>
    {#if roomCode}
      <div class="room-actions">
        <button type="button" class="mini-act" onclick={copyInvite}>{inviteCopied ? '✓ Link copied!' : '🔗 Invite'}</button>
        <button type="button" class="mini-act" onclick={leaveRoom}>Leave</button>
      </div>
    {:else}
      <div class="room-form">
        <input
          bind:value={roomDraft}
          placeholder="Group code (e.g. CREW)"
          maxlength="16"
          onkeydown={(e) => e.key === 'Enter' && joinRoom()}
        />
        <button type="button" class="mini-act" disabled={!roomDraft.trim()} onclick={joinRoom}>Join</button>
      </div>
    {/if}
  </div>

  <div class="cats">
    {#each categories as c}
      <button class:on={ui.boardCat === c.id} onclick={() => (ui.boardCat = c.id)}>{c.label}</button>
    {/each}
  </div>

  <div class="list-card">
    <div class="list-head">
      <span>Rank · Pastor</span>
      <span>{categories.find((c) => c.id === ui.boardCat)?.metric}</span>
    </div>
    {#if loading && !rows.length}
      <div class="empty">Consulting the Ledger…</div>
    {:else if !rows.length}
      <div class="empty">
        {#if ui.boardCat === 'booms'}
          No Soul Boom records posted yet. Trigger a Soul Boom and mash Preach to claim #1!
        {:else}
          No pastors on this board yet. Finish a life (or get indicted) to claim #1.
        {/if}
      </div>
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
                {#if ui.boardCat === 'booms'}
                  {r.church} · {((r.boomClicks ?? 0) / Math.max(1, r.boomDuration ?? 12)).toFixed(1)}/s ({r.boomDuration ?? 12}s){#if r.souls > 0} · +{whole(r.souls)} souls{/if}
                {:else}
                  {r.church} · <i class:loss={end?.loss}>{end?.title ?? r.ending}</i> · Yr {r.years}
                {/if}
              </div>
              {#if r.haunt}
                <div class="haunt-tag">
                  🔱 Haunted by <b>{r.haunt.by}</b>{#if r.haunt.pct > 0} · {r.haunt.pct}% siphoned{/if}
                </div>
              {/if}
            </div>
            <div class="val">
              <b>{metricValue(r)}</b>
              {#if r.isYou}
                <button class="share-mini" onclick={() => shareRow(r)}>
                  {copiedId === r.id ? 'Copied!' : 'Share'}
                </button>
              {:else if !r.otherSide && ui.boardCat !== 'devils' && ui.boardCat !== 'booms'}
                {@const cd = getRaidCooldownLeft(r.id)}
                <button class="raid-mini" disabled={cd > 0} onclick={() => raidRow(r)} title={cd > 0 ? `Cooldown: ${Math.ceil(cd / 60)}m` : 'Launch 2:00 Devil Heist against this church!'}>
                  {cd > 0 ? `⏳ ${Math.ceil(cd / 60)}m` : '🔱 Raid'}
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
  .room-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: 7px 10px;
  }
  .scope-pills,
  .room-actions,
  .room-form {
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .scope-pills button,
  .mini-act {
    padding: 4px 8px;
    font-size: 0.7rem;
    border-radius: 6px;
    background: var(--bg);
    color: var(--muted);
    border: 1px solid var(--line);
  }
  .scope-pills button.on {
    border-color: var(--gold-dim);
    color: var(--gold);
    background: rgba(227, 179, 65, 0.12);
    font-weight: 600;
  }
  .room-form input {
    width: 142px;
    padding: 4px 7px;
    font: inherit;
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    border-radius: 6px;
    border: 1px solid var(--line);
    background: var(--bg);
    color: var(--text);
  }
  .cats {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .cats button {
    flex: 1 1 calc(33.33% - 6px);
    min-width: 96px;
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
  .raid-mini {
    padding: 2px 7px;
    font-size: 0.65rem;
    font-weight: 700;
    border-radius: 5px;
    border: 1px solid rgba(224, 86, 75, 0.55);
    background: rgba(180, 40, 40, 0.22);
    color: #ffb8ad;
  }
  .raid-mini:hover:not(:disabled) {
    background: rgba(201, 42, 34, 0.42);
    color: #fff;
  }
  .haunt-tag {
    margin-top: 2px;
    display: inline-block;
    font-size: 0.65rem;
    padding: 1px 6px;
    border-radius: 999px;
    background: rgba(180, 32, 24, 0.24);
    border: 1px solid rgba(255, 106, 87, 0.42);
    color: #ffc2b8;
  }
  .empty {
    padding: 18px 8px;
    text-align: center;
    font-size: 0.82rem;
    color: var(--muted);
  }
</style>
