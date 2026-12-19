<script lang="ts">
  import { onMount } from 'svelte';
  import { game } from './game/state.svelte';
  import Header from './components/Header.svelte';
  import Sanctuary from './components/Sanctuary.svelte';
  import Pulpit from './components/Pulpit.svelte';
  import ItemList from './components/ItemList.svelte';
  import Mail from './components/Mail.svelte';
  import Pastor from './components/Pastor.svelte';
  import Leaderboard from './components/Leaderboard.svelte';
  import Blessings from './components/Blessings.svelte';
  import DevilMode from './components/DevilMode.svelte';
  import DevilTargetModal from './components/DevilTargetModal.svelte';
  import Modal from './components/Modal.svelte';
  import Toasts from './components/Toasts.svelte';
  import type { Category } from './game/types';
  import { ui } from './game/ui.svelte';
  import { cosmetics } from './game/cosmetics.svelte';
  import { devil } from './game/devil.svelte';
  import { fetchUnseenIncomingRaids } from './game/leaderboard';
  import { DILEMMAS, EVENTS, ITEMS, SERMONS } from './game/content';
  import { money } from './game/format';

  const notes: Record<Category, string> = {
    church: 'Chairs, pews, parking, and a roof that does not leak.',
    generator: 'Spread the word. Grow the reach.',
    staff: "You can't be everywhere. They can be here, for a salary.",
    ministry: 'Costs money. Keeps costing money. Does not grow the plate.',
    pastoral: 'Donors give more to a pastor who looks blessed. This is true.',
  };

  const pev = $derived(game.s.pulpitEvent && game.stats.pulpitEventLeft > 0 ? game.s.pulpitEvent : null);
  let pulpitEl = $state<HTMLElement | null>(null);
  let pulpitVisible = $state(true);

  $effect(() => {
    const el = pulpitEl;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        pulpitVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.1 }
    );
    io.observe(el);
    return () => io.disconnect();
  });

  onMount(() => {
    // Set devilActive BEFORE game.start() so Pastor offline gains never fire while resuming Devil Mode.
    const resumingDevil = devil.s.active && devil.s.target && !devil.s.ended;
    if (resumingDevil) ui.devilActive = true;
    game.start();
    if (resumingDevil) devil.resume();
    // Playful friend raid-back alert if someone haunted one of your leaderboard churches in the last 24h!
    void fetchUnseenIncomingRaids().then((raids) => {
      for (const r of raids.slice(0, 2)) {
        game.notifyIncomingRaid(
          `🔱 ${r.raiderName} raided ${r.targetChurch} on the Leaderboard (${r.claimedPct}% claimed)! Open Board to raid them back!`
        );
      }
    });
    if (import.meta.env.DEV) {
      (window as unknown as Record<string, unknown>).np = { game, devil, content: { ITEMS, SERMONS, DILEMMAS, EVENTS } };
    }
  });
</script>

{#if ui.devilActive && devil.s.target}
  <DevilMode />
{:else}
<div class="app theme-{cosmetics.s.theme}" class:other-side={game.s.otherSide}>
  <div class="stage">
    <Header />
    <Sanctuary />
    <div bind:this={pulpitEl}>
      <Pulpit />
    </div>
    <footer class="footer desk-footer">
      <span>{game.displayName || 'Pastor'} · {game.s.pastNames.length + 1} church{game.s.pastNames.length ? 'es' : ''}</span>
      <span>
        {#if game.pastorTabUnlocked}
          <button disabled={!game.canRepent} onclick={() => game.requestForgiveness()}>Ask forgiveness</button>
        {/if}
        <button onclick={() => game.requestReset()}>Reset</button>
      </span>
    </footer>
  </div>

  <div class="desk">
    <div class="sticky-top">
      {#if game.chapter < 5}
        <div class="chapter-strip">
          <b>Ch. {game.chapter} · {game.chapterInfo.title}</b>
          <span>{game.chapterInfo.nextHint}</span>
        </div>
      {:else}
        {@const g = game.activeGoal}
        <div class="goal-strip" class:ready={g.ready}>
          <div class="goal-left">
            <span class="goal-title">{g.goal.icon} <b>Goal:</b> {g.goal.title}</span>
            <span class="goal-sub">Reward: {g.goal.reward.label}{#if !g.ready} · {g.goal.target < 5 && !Number.isInteger(g.goal.target) ? `${g.current.toFixed(1)}/${g.goal.target}` : `${Math.floor(g.current)}/${g.goal.target}`}{/if}</span>
            <div class="goal-track"><div style:width="{g.pct}%"></div></div>
          </div>
          {#if g.ready}
            <button type="button" class="goal-claim" onclick={() => game.claimGoal()}>Claim!</button>
          {/if}
        </div>
      {/if}
      <nav class="tabs">
        <button class:on={ui.tab === 'build'} onclick={() => (ui.tab = 'build')}>Build</button>
        {#if game.spendUnlocked}
          <button class:on={ui.tab === 'spend'} onclick={() => (ui.tab = 'spend')}>Spend</button>
        {/if}
        {#if game.pastorTabUnlocked}
          <button class:on={ui.tab === 'pastor'} onclick={() => (ui.tab = 'pastor')}>Pastor</button>
        {/if}
        {#if game.mailUnlocked}
          <button class:on={ui.tab === 'mail'} onclick={() => { ui.tab = 'mail'; game.markMailRead(); }}>Mail{#if game.inboxPending > 0}<span class="badge">{game.inboxPending}</span>{/if}</button>
        {/if}
      </nav>

      <div class="wallet">
        <span class="cash">{money(game.s.cash)}</span>
        <span class="rate" style:color={game.stats.net < 0 ? 'var(--red)' : 'var(--green)'}>{game.stats.net >= 0 ? '+' : ''}{money(game.stats.net)}/s</span>
        {#if game.stats.autoTaps > 0}
          <span class="staff">staff {game.stats.autoTaps < 10 ? game.stats.autoTaps.toFixed(1) : Math.round(game.stats.autoTaps)}/s</span>
        {/if}
        {#if !pulpitVisible && game.sermonReady}
          <button type="button" class="mini-msg" onclick={() => game.deliverSermon()}>
            📣 Message!
          </button>
        {/if}
        {#if !pulpitVisible}
          <button
            class="mini-preach"
            class:hotmic={pev?.kind === 'hotmic'}
            class:silence={pev?.kind === 'silence'}
            onclick={() => game.preach()}
            disabled={game.s.ended}
          >
            {pev?.kind === 'hotmic'
              ? 'HOT MIC!'
              : pev?.kind === 'silence'
                ? 'Shhh…'
                : pev?.kind === 'feedback'
                  ? 'FIX MIC!'
                  : pev?.kind === 'ovation'
                    ? 'TAP ×3!'
                    : pev?.kind === 'onair'
                      ? (pev.readyAt && game.s.ageSeconds < pev.readyAt ? 'WAIT…' : 'ON AIR!')
                      : 'Preach'}
          </button>
        {/if}
      </div>
    </div>

    <main class="panel">
      {#if ui.tab === 'build'}
        <div class="subtabs">
          <button class:on={ui.build === 'church'} onclick={() => (ui.build = 'church')}>Venue</button>
          {#if game.outreachUnlocked}
            <button class:on={ui.build === 'generator'} onclick={() => (ui.build = 'generator')}>Outreach</button>
          {/if}
          {#if game.staffUnlocked}
            <button class:on={ui.build === 'staff'} onclick={() => (ui.build = 'staff')}>Staff</button>
          {/if}
        </div>
        <p class="cat-note">{notes[ui.build]}</p>
        <ItemList category={ui.build} />
      {:else if ui.tab === 'spend'}
        <div class="subtabs">
          <button class:on={ui.spend === 'ministry'} onclick={() => (ui.spend = 'ministry')}>Ministry</button>
          <button class:on={ui.spend === 'pastoral'} onclick={() => (ui.spend = 'pastoral')}>Pastoral</button>
        </div>
        <p class="cat-note">{notes[ui.spend]}</p>
        <ItemList category={ui.spend} />
      {:else if ui.tab === 'pastor'}
        <div class="subtabs">
          <button class:on={ui.pastor === 'profile'} onclick={() => (ui.pastor = 'profile')}>Profile</button>
          <button class:on={ui.pastor === 'board'} onclick={() => (ui.pastor = 'board')}>Board</button>
          <button class:on={ui.pastor === 'blessings'} onclick={() => (ui.pastor = 'blessings')}>Blessings</button>
        </div>
        {#if ui.pastor === 'profile'}
          <Pastor />
        {:else if ui.pastor === 'board'}
          <Leaderboard />
        {:else}
          <Blessings />
        {/if}
      {:else}
        <Mail />
      {/if}
    </main>

    <footer class="footer mob-footer">
      <span>{game.displayName || 'Pastor'} · {game.s.pastNames.length + 1} church{game.s.pastNames.length ? 'es' : ''}</span>
      <span>
        {#if game.pastorTabUnlocked}
          <button disabled={!game.canRepent} onclick={() => game.requestForgiveness()}>Ask forgiveness</button>
        {/if}
        <button onclick={() => game.requestReset()}>Reset</button>
      </span>
    </footer>
  </div>

  <Modal />
  <Toasts />
</div>
{/if}
<DevilTargetModal />

<style>
  .chapter-strip {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px;
    padding: 6px 12px;
    background: linear-gradient(90deg, rgba(227, 179, 65, 0.14), rgba(227, 179, 65, 0.03));
    border-bottom: 1px solid rgba(227, 179, 65, 0.28);
    font-size: 0.74rem;
    line-height: 1.3;
  }
  .chapter-strip b {
    color: var(--gold);
    letter-spacing: 0.04em;
    text-transform: uppercase;
    font-size: 0.68rem;
  }
  .chapter-strip span {
    color: var(--muted);
  }
  .goal-strip {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 12px;
    background: linear-gradient(90deg, rgba(227, 179, 65, 0.1), rgba(20, 17, 15, 0.4));
    border-bottom: 1px solid rgba(227, 179, 65, 0.22);
    font-size: 0.74rem;
  }
  .goal-strip.ready {
    background: linear-gradient(90deg, rgba(227, 179, 65, 0.24), rgba(110, 200, 130, 0.14));
    border-bottom-color: var(--gold);
  }
  .goal-left {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .goal-title {
    color: var(--text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .goal-title b {
    color: var(--gold);
    text-transform: uppercase;
    font-size: 0.66rem;
    letter-spacing: 0.06em;
  }
  .goal-sub {
    font-size: 0.68rem;
    color: var(--muted);
  }
  .goal-track {
    height: 3px;
    background: rgba(255, 255, 255, 0.08);
    border-radius: 2px;
    overflow: hidden;
    margin-top: 2px;
  }
  .goal-track div {
    height: 100%;
    background: linear-gradient(90deg, var(--gold-dim), var(--gold));
    transition: width 0.2s;
  }
  .goal-claim {
    flex: none;
    padding: 5px 12px;
    border-radius: 999px;
    font-size: 0.74rem;
    font-weight: 700;
    color: #1a1206;
    background: linear-gradient(180deg, #fae094, #d49b2c);
    border: 1px solid #ffe9aa;
    box-shadow: 0 0 14px rgba(227, 179, 65, 0.5);
  }
  .badge {
    display: inline-block;
    min-width: 16px;
    margin-left: 4px;
    padding: 0 4px;
    border-radius: 8px;
    background: var(--gold);
    color: #1a1206;
    font-size: 0.6rem;
    line-height: 16px;
    letter-spacing: 0;
    vertical-align: 2px;
    font-weight: bold;
  }
  .sticky-top {
    position: sticky;
    top: 0;
    z-index: 6;
    background: var(--bg);
  }
  .wallet {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 10px;
    align-items: center;
    padding: 5px 12px;
    background: rgba(20, 17, 15, 0.94);
    backdrop-filter: blur(6px);
    border-bottom: 1px solid var(--line);
    font-variant-numeric: tabular-nums;
  }
  .wallet .cash {
    color: var(--gold);
    font-size: 1.05rem;
  }
  .wallet .rate {
    font-size: 0.78rem;
  }
  .wallet .staff {
    margin-left: auto;
    font-size: 0.7rem;
    color: var(--muted);
    letter-spacing: 0.04em;
  }
  .mini-preach {
    margin-left: auto;
    padding: 4px 12px;
    font-size: 0.72rem;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    font-weight: bold;
    border-radius: 999px;
    background: linear-gradient(180deg, #f0c552, #b8862a);
    color: #1a1206;
    border-color: #d9a83a;
  }
  .mini-msg {
    margin-left: auto;
    padding: 4px 10px;
    font-size: 0.7rem;
    font-weight: 700;
    border-radius: 999px;
    background: linear-gradient(180deg, #fae094, #d49b2c);
    color: #1a1206;
    border: 1px solid #ffe9aa;
    box-shadow: 0 0 12px rgba(227, 179, 65, 0.45);
  }
  .mini-msg + .mini-preach {
    margin-left: 4px;
  }
  .mini-preach.hotmic {
    background: linear-gradient(180deg, #ff6a3d, #a82315);
    color: #fff;
    border-color: #ff8e6b;
  }
  .mini-preach.silence {
    background: linear-gradient(180deg, #5d4f7a, #302745);
    color: #e6def8;
    border-color: #9b7bd1;
  }
  .wallet .staff + .mini-preach {
    margin-left: 4px;
  }
  .desk-footer {
    display: none;
  }
  @media (min-width: 840px) {
    .mini-preach,
    .mini-msg,
    .mob-footer {
      display: none;
    }
    .desk-footer {
      display: flex;
      margin-top: auto;
    }
  }
  @media (max-width: 340px) {
    .wallet { padding: 5px 10px; gap: 8px; }
    .wallet .cash { font-size: 1rem; }
    .wallet .staff { display: none; }
  }
</style>
