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
  import QuickGuide from './components/QuickGuide.svelte';
  import TourBar from './components/TourBar.svelte';
  import Toasts from './components/Toasts.svelte';
  import type { Category } from './game/types';
  import { ui } from './game/ui.svelte';
  import { tutorial } from './game/tutorial.svelte';
  import { cosmetics } from './game/cosmetics.svelte';
  import { devil } from './game/devil.svelte';
  import { fetchUnseenIncomingRaids } from './game/leaderboard';
  import { DILEMMAS, EVENTS, ITEMS, SERMONS } from './game/content';
  import { TRACK_META } from './game/goals';
  import { VERSION_LABEL } from './game/version';
  import { money, whole } from './game/format';

  const notes: Record<Category, string> = {
    church: 'Chairs, pews, parking, and a roof that does not leak.',
    generator: 'Spread the word. Grow the reach.',
    staff: "You can't be everywhere. They can be here, for a salary.",
    ministry: 'Costs money. Keeps costing money. Does not grow the plate.',
    pastoral: 'Donors give more to a pastor who looks blessed. This is true.',
  };

  const pev = $derived(game.s.pulpitEvent && game.stats.pulpitEventLeft > 0 ? game.s.pulpitEvent : null);
  const sev = $derived(game.s.sceneEvent && game.s.ageSeconds < game.s.sceneEvent.until ? game.s.sceneEvent : null);
  let stageEl = $state<HTMLElement | null>(null);
  let sanctuaryEl = $state<HTMLElement | null>(null);
  let pulpitEl = $state<HTMLElement | null>(null);
  let deskEl = $state<HTMLElement | null>(null);
  let panelEl = $state<HTMLElement | null>(null);
  let pulpitVisible = $state(true);
  let goalsOpen = $state(false);
  let lastFocusSeq = 0;

  $effect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = cosmetics.s.theme;
    }
  });

  $effect(() => {
    const seq = ui.focusSeq;
    const target = ui.focusTarget;
    if (seq <= lastFocusSeq) return;
    lastFocusSeq = seq;
    if (ui.devilActive || typeof window === 'undefined') return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = reduced ? 'auto' : 'smooth';
    const isDesktop = window.innerWidth >= 840;

    if (target === 'stage' || target === 'pulpit') {
      goalsOpen = false;
      if (isDesktop) {
        stageEl?.scrollTo({ top: 0, behavior });
      } else {
        const pulpitBottom = pulpitEl ? pulpitEl.getBoundingClientRect().bottom + window.scrollY : 0;
        if (!sanctuaryEl || (pulpitBottom > 0 && pulpitBottom <= window.innerHeight + 12)) {
          window.scrollTo({ top: 0, behavior });
        } else {
          sanctuaryEl.scrollIntoView({ behavior, block: 'start' });
        }
      }
    } else if (target === 'board' || target === 'booms' || target === 'pastor' || target === 'mail') {
      if (isDesktop) {
        panelEl?.scrollTo({ top: 0, behavior });
      } else {
        deskEl?.scrollIntoView({ behavior, block: 'start' });
      }
    }
  });

  function fmtGoalNum(n: number, tgt: number): string {
    if (tgt < 5 && !Number.isInteger(tgt)) return n.toFixed(1);
    if (tgt >= 10_000) return whole(n);
    return Math.floor(n).toLocaleString();
  }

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
    tutorial.hydrateForExistingSave(game.chapter, game.s.taps, game.s.owned['chairs'] ?? 0);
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
  <div class="stage" bind:this={stageEl}>
    <Header />
    <div class="sanctuary-wrap" class:stage-pulse={ui.stagePulse} bind:this={sanctuaryEl}>
      <Sanctuary />
    </div>
    <div bind:this={pulpitEl}>
      <Pulpit />
    </div>
    <footer class="footer desk-footer">
      <span>{game.displayName || 'Pastor'} · {game.s.pastNames.length + 1} church{game.s.pastNames.length ? 'es' : ''} · <small class="ver-tag">{VERSION_LABEL}</small></span>
      <span>
        {#if game.pastorTabUnlocked}
          <button disabled={!game.canRepent} onclick={() => game.requestForgiveness()}>Ask forgiveness</button>
        {/if}
        <button onclick={() => game.requestReset()}>Reset</button>
      </span>
    </footer>
  </div>

  <div class="desk" bind:this={deskEl}>
    <div class="sticky-top">
      {#if tutorial.active && !game.s.ended}
        <TourBar />
      {:else if game.chapter < 5}
        <div class="chapter-strip">
          <b>Ch. {game.chapter} · {game.chapterInfo.title}</b>
          <span>{game.chapterInfo.nextHint}</span>
        </div>
      {:else}
        {@const g = game.activeGoal}
        {@const readyCnt = game.goalsReadyCount}
        {@const claimed = game.s.goalsClaimed ?? 0}
        <div class="goal-strip" class:ready={g.ready}>
          <button type="button" class="goal-left goal-toggle" onclick={() => (goalsOpen = !goalsOpen)} aria-expanded={goalsOpen}>
            <span class="goal-title">{g.goal.icon} <b>Goal:</b> {g.goal.title}</span>
            <span class="goal-sub">Reward: {g.goal.reward.label}{#if !g.ready} · {fmtGoalNum(g.current, g.goal.target)}/{fmtGoalNum(g.goal.target, g.goal.target)}{/if}</span>
            <div class="goal-track"><div style:width="{g.pct}%"></div></div>
          </button>
          <div class="goal-acts">
            {#if g.ready}
              <button type="button" class="goal-claim" onclick={() => game.claimGoal(g.trackIdx)}>Claim!</button>
            {/if}
            <button type="button" class="goal-more" class:open={goalsOpen} onclick={() => (goalsOpen = !goalsOpen)} title="View all 3 Goal tracks">
              📋{#if readyCnt > 0}<span class="g-dot">{readyCnt}</span>{/if} {goalsOpen ? '▴' : '▾'}
            </button>
          </div>
        </div>
        {#if goalsOpen}
          {@const toBonus = 5 - (claimed % 5)}
          {@const bonusPct = ((claimed % 5) / 5) * 100}
          <div class="goal-drawer">
            <div class="gd-head">
              <span>🏆 <b>Board Goals</b> · {claimed} claimed</span>
              <span class="gd-bonus">👑 {toBonus} to 5-Goal Bonus</span>
            </div>
            <div class="gd-btrack"><div style:width="{bonusPct}%"></div></div>
            <div class="gd-list">
              {#each game.activeGoals as item (item.goal.id)}
                {@const tm = TRACK_META[item.goal.track]}
                <div class="gd-row" class:ready={item.ready}>
                  <div class="gd-info">
                    <span class="gd-track">{tm.icon} {tm.name}</span>
                    <span class="gd-title">{item.goal.icon} {item.goal.title}</span>
                    <span class="gd-sub">
                      {item.goal.reward.label}{#if !item.ready} · {fmtGoalNum(item.current, item.goal.target)}/{fmtGoalNum(item.goal.target, item.goal.target)}{/if}
                    </span>
                    <div class="goal-track"><div style:width="{item.pct}%"></div></div>
                  </div>
                  {#if item.ready}
                    <button type="button" class="goal-claim" onclick={() => game.claimGoal(item.trackIdx)}>Claim!</button>
                  {/if}
                </div>
              {/each}
            </div>
          </div>
        {/if}
      {/if}
      <nav class="tabs">
        <button class:on={ui.tab === 'build'} class:tour-tab={tutorial.active && (tutorial.d.step === 2 || (tutorial.d.step === 3 && game.outreachUnlocked) || (tutorial.d.step === 5 && game.staffUnlocked))} onclick={() => (ui.tab = 'build')}>Build</button>
        {#if game.spendUnlocked}
          <button class:on={ui.tab === 'spend'} class:tour-tab={tutorial.active && tutorial.d.step === 6} onclick={() => (ui.tab = 'spend')}>Spend</button>
        {/if}
        {#if game.pastorTabUnlocked}
          <button class:on={ui.tab === 'pastor'} class:tour-tab={tutorial.active && tutorial.d.step === 7} onclick={() => (ui.tab = 'pastor')}>Pastor</button>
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
        {#if !pulpitVisible && (sev?.kind === 'donor' || sev?.kind === 'reporter' || game.stats.plateLeft > 0)}
          <button
            type="button"
            class="mini-alert"
            class:press={sev?.kind === 'reporter'}
            onclick={() => ui.jumpTo('stage')}
          >
            {sev?.kind === 'reporter' ? '↑ PRESS!' : sev?.kind === 'donor' ? '↑ VIP!' : '↑ CATCH!'}
          </button>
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

    <main class="panel" bind:this={panelEl}>
      {#if ui.tab === 'build'}
        <div class="subtabs">
          <button class:on={ui.build === 'church'} class:tour-tab={tutorial.active && tutorial.d.step === 2} onclick={() => (ui.build = 'church')}>Venue</button>
          {#if game.outreachUnlocked}
            <button class:on={ui.build === 'generator'} class:tour-tab={tutorial.active && tutorial.d.step === 3} onclick={() => (ui.build = 'generator')}>Outreach</button>
          {/if}
          {#if game.staffUnlocked}
            <button class:on={ui.build === 'staff'} class:tour-tab={tutorial.active && tutorial.d.step === 5} onclick={() => (ui.build = 'staff')}>Staff</button>
          {/if}
        </div>
        <p class="cat-note">{notes[ui.build]}</p>
        <ItemList category={ui.build} />
      {:else if ui.tab === 'spend'}
        <div class="subtabs">
          <button class:on={ui.spend === 'ministry'} class:tour-tab={tutorial.active && tutorial.d.step === 6} onclick={() => (ui.spend = 'ministry')}>Ministry</button>
          <button class:on={ui.spend === 'pastoral'} class:tour-tab={tutorial.active && tutorial.d.step === 6} onclick={() => (ui.spend = 'pastoral')}>Pastoral</button>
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
      <span>{game.displayName || 'Pastor'} · {game.s.pastNames.length + 1} church{game.s.pastNames.length ? 'es' : ''} · <small class="ver-tag">{VERSION_LABEL}</small></span>
      <span>
        {#if game.pastorTabUnlocked}
          <button disabled={!game.canRepent} onclick={() => game.requestForgiveness()}>Ask forgiveness</button>
        {/if}
        <button onclick={() => game.requestReset()}>Reset</button>
      </span>
    </footer>
  </div>

  <Modal />
  <QuickGuide />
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
  .tour-tab:not(.on) {
    color: #ffe28a !important;
    border-color: rgba(246, 213, 122, 0.75) !important;
    background: rgba(227, 179, 65, 0.14) !important;
    animation: tourTabGlow 1.3s ease-in-out infinite;
  }
  @keyframes tourTabGlow {
    0%, 100% { box-shadow: inset 0 0 0 1px rgba(246, 213, 122, 0.35); }
    50% { box-shadow: inset 0 0 10px rgba(246, 213, 122, 0.45); }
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
  .goal-toggle {
    background: transparent;
    border: 0;
    padding: 0;
    text-align: left;
    color: inherit;
    font-family: inherit;
    cursor: pointer;
  }
  .goal-acts {
    display: flex;
    align-items: center;
    gap: 5px;
    flex: none;
  }
  .goal-more {
    position: relative;
    padding: 4px 7px;
    border-radius: 7px;
    font-size: 0.72rem;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid var(--line);
    color: var(--muted);
  }
  .goal-more.open {
    border-color: var(--gold-dim);
    color: var(--gold);
  }
  .g-dot {
    display: inline-block;
    min-width: 14px;
    padding: 0 3px;
    margin-left: 2px;
    border-radius: 999px;
    background: var(--gold);
    color: #1a1206;
    font-size: 0.6rem;
    font-weight: 800;
    line-height: 14px;
    text-align: center;
  }
  .goal-drawer {
    background: #1a1410;
    border-bottom: 1px solid var(--gold-dim);
    padding: 8px 12px 10px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .gd-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 0.72rem;
    color: var(--text);
  }
  .gd-head b {
    color: var(--gold);
  }
  .gd-bonus {
    color: #ffe699;
    font-size: 0.68rem;
  }
  .gd-btrack {
    height: 4px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.08);
    overflow: hidden;
  }
  .gd-btrack div {
    height: 100%;
    background: linear-gradient(90deg, #e3b341, #fff1b5);
    transition: width 0.25s ease;
  }
  .gd-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 2px;
  }
  .gd-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 6px 8px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid var(--line);
  }
  .gd-row.ready {
    border-color: var(--gold);
    background: rgba(227, 179, 65, 0.12);
  }
  .gd-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    flex: 1;
  }
  .gd-track {
    font-size: 0.6rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--gold);
    opacity: 0.85;
  }
  .gd-title {
    font-size: 0.76rem;
    color: var(--text);
    font-weight: 600;
  }
  .gd-sub {
    font-size: 0.67rem;
    color: var(--muted);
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
  .mini-alert {
    margin-left: auto;
    padding: 4px 10px;
    font-size: 0.7rem;
    font-weight: 800;
    letter-spacing: 0.05em;
    border-radius: 999px;
    background: linear-gradient(180deg, #ffe28a, #d49b2c);
    color: #1a1206;
    border: 1px solid #fff0b8;
    box-shadow: 0 0 14px rgba(227, 179, 65, 0.55);
    animation: alertPulse 1.1s ease-in-out infinite;
  }
  .mini-alert.press {
    background: linear-gradient(180deg, #ff7a52, #b82918);
    color: #fff;
    border-color: #ffa285;
    box-shadow: 0 0 14px rgba(255, 106, 61, 0.6);
  }
  .mini-alert + .mini-msg,
  .mini-alert + .mini-preach {
    margin-left: 4px;
  }
  .sanctuary-wrap {
    scroll-margin-top: env(safe-area-inset-top);
    transition: box-shadow 0.3s ease;
  }
  .sanctuary-wrap.stage-pulse {
    box-shadow: inset 0 0 0 2px rgba(246, 209, 107, 0.8), 0 0 22px rgba(227, 179, 65, 0.42);
  }
  @keyframes alertPulse {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.06); }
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
  .wallet .staff + .mini-preach,
  .wallet .staff + .mini-msg,
  .wallet .staff + .mini-alert {
    margin-left: 4px;
  }
  .desk-footer {
    display: none;
  }
  @media (min-width: 840px) {
    .mini-preach,
    .mini-msg,
    .mini-alert,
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
