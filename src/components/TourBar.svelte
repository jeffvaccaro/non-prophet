<script lang="ts">
  import { ITEMS, SERMON_IDLE_SECONDS, TAPS_PER_SERMON } from '../game/content';
  import { game } from '../game/state.svelte';
  import { tutorial } from '../game/tutorial.svelte';
  import { ui } from '../game/ui.svelte';

  const s = $derived(game.s);
  const step = $derived(tutorial.d.step);
  const active = $derived(tutorial.active && !s.ended && s.modal?.kind !== 'welcome');

  function countCat(cats: string[]): number {
    let total = 0;
    for (const item of ITEMS) {
      if (cats.includes(item.category)) total += s.owned[item.id] ?? 0;
    }
    return total;
  }

  const chairsCount = $derived(s.owned['chairs'] ?? 0);
  const outreachCount = $derived(countCat(['generator']));
  const staffCount = $derived(countCat(['staff']));
  const spendCount = $derived(countCat(['ministry', 'pastoral']));

  const tapsSinceBase = $derived(Math.max(0, s.taps - tutorial.base.taps));
  const sermonTapsLeft = $derived(Math.max(0, TAPS_PER_SERMON - s.tapsSinceSermon));
  const sermonSecsLeft = $derived(Math.max(0, Math.ceil(SERMON_IDLE_SECONDS - (s.ageSeconds - s.lastSermonAt))));

  // Automatic step progression + micro-rewards!
  $effect(() => {
    if (!active || s.modal) return;

    if (step === 1 && (game.hypeMult >= 2 || tapsSinceBase >= 8)) {
      if (tutorial.advanceFrom(1)) {
        game.grantTourBonus(25, 0, '🎓 Tour 1/7 complete: Fervor ignited! +$25');
      }
    } else if (step === 2 && chairsCount > tutorial.base.chairs) {
      if (tutorial.advanceFrom(2)) {
        game.grantTourBonus(40, 0, '🎓 Tour 2/7 complete: Room growing! +$40');
      }
    } else if (step === 3 && game.outreachUnlocked && outreachCount > tutorial.base.outreach) {
      if (tutorial.advanceFrom(3)) {
        game.grantTourBonus(75, 0, '🎓 Tour 3/7 complete: Word is spreading! +$75');
      }
    } else if (step === 4 && game.sermonsUnlocked && s.lastSermonAt > tutorial.base.sermons) {
      if (tutorial.advanceFrom(4)) {
        game.grantTourBonus(0, 10, '🎓 Tour 4/7 complete: First message delivered! +10% Faith');
      }
    } else if (step === 5 && game.staffUnlocked && staffCount > tutorial.base.staff) {
      if (tutorial.advanceFrom(5)) {
        game.grantTourBonus(200, 0, '🎓 Tour 5/7 complete: Team hired! +$200');
      }
    } else if (step === 6 && game.spendUnlocked && spendCount > tutorial.base.spend) {
      if (tutorial.advanceFrom(6)) {
        game.grantTourBonus(400, 0, '🎓 Tour 6/7 complete: Every dollar leaves a mark! +$400');
      }
    }
  });

  function scrollToPanel() {
    const el = document.querySelector('.panel');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function goVenue() {
    ui.show('church');
    setTimeout(() => {
      const el = document.querySelector('.item.coach-glow') ?? document.querySelector('.panel');
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 30);
  }

  function goOutreach() {
    ui.show('generator');
    scrollToPanel();
  }

  function goStaff() {
    ui.show('staff');
    scrollToPanel();
  }

  function goSpend() {
    ui.show('ministry');
    scrollToPanel();
  }

  function goPastor() {
    ui.jumpTo('pastor');
  }

  function graduate() {
    if (tutorial.advanceFrom(7)) {
      game.grantTourBonus(
        500,
        10,
        '🎓 Guided Tour complete! +$500 & +10% Faith — tap ? anytime for the Field Guide or tap Faith/Heat/Charisma!'
      );
    }
  }
</script>

{#if active}
  <div class="tour-bar" role="status">
    <div class="tb-head">
      <span class="tb-badge">🎓 TOUR {step}/7</span>
      <span class="tb-pips" aria-hidden="true">
        {#each Array(7) as _, i}
          <span class:done={i + 1 < step} class:now={i + 1 === step}></span>
        {/each}
      </span>
      <span class="tb-rew">
        {#if step === 1}+$25
        {:else if step === 2}+$40
        {:else if step === 3}+$75
        {:else if step === 4}+10% Faith
        {:else if step === 5}+$200
        {:else if step === 6}+$400
        {:else}+$500{/if}
      </span>
      <button type="button" class="tb-skip" onclick={() => tutorial.skipAll()}>Skip</button>
    </div>

    {#if step === 1}
      <div class="tb-body">
        <div class="tb-text">
          <b>Preach fast to ignite 🔥 Fervor ×2!</b>
          <span>Rapid taps build combo multipliers ({Math.min(8, tapsSinceBase)}/8 taps or hit ×2).</span>
        </div>
        <button type="button" class="tb-act" onclick={() => ui.jumpTo('pulpit')}>Preach ↑</button>
      </div>

    {:else if step === 2}
      <div class="tb-body">
        <div class="tb-text">
          <b>Buy Folding Chairs in Build → Venue</b>
          <span>More seats = larger congregation &amp; steady passive collection.</span>
        </div>
        <button type="button" class="tb-act" onclick={goVenue}>Venue ↓</button>
      </div>

    {:else if step === 3}
      {#if !game.outreachUnlocked}
        <div class="tb-body">
          <div class="tb-text">
            <b>Unlock Chapter 2 (🚨 Heat, Outreach &amp; Sermons)</b>
            <span>Set out 2 Folding Chairs ({chairsCount}/2) or reach 16 members ({Math.floor(s.congregation)}/16).</span>
          </div>
          <button type="button" class="tb-act" onclick={goVenue}>Venue ↓</button>
        </div>
      {:else}
        <div class="tb-body">
          <div class="tb-text">
            <b>Watch 🚨 Heat &amp; buy an Outreach upgrade</b>
            <span>🚨 Heat = Scandal risk (100% = busted!). Now grow your draw in <b>Build → Outreach</b>.</span>
          </div>
          <button type="button" class="tb-act" onclick={goOutreach}>Outreach ↓</button>
        </div>
      {/if}

    {:else if step === 4}
      <div class="tb-body">
        <div class="tb-text">
          <b>Deliver your 1st Press Your Luck Message</b>
          {#if game.sermonReady}
            <span>Match the <b>Crowd Vibe</b>, then Cash Out safe or risk an <b>Encore!</b></span>
          {:else}
            <span>Preach {sermonTapsLeft} more taps (or wait {sermonSecsLeft}s) to trigger your Weekly Message.</span>
          {/if}
        </div>
        {#if game.sermonReady}
          <button type="button" class="tb-act hot" onclick={() => game.deliverSermon()}>Deliver! 📣</button>
        {:else}
          <button type="button" class="tb-act" onclick={() => ui.jumpTo('pulpit')}>Preach ↑</button>
        {/if}
      </div>

    {:else if step === 5}
      {#if !game.staffUnlocked}
        <div class="tb-body">
          <div class="tb-text">
            <b>Unlock Chapter 3 (Staff, 🎤 Charisma &amp; Mail)</b>
            <span>Reach 28 members ({Math.floor(s.congregation)}/28) or 4 Folding Chairs ({chairsCount}/4).</span>
          </div>
          <button type="button" class="tb-act" onclick={goVenue}>Build ↓</button>
        </div>
      {:else}
        <div class="tb-body">
          <div class="tb-text">
            <b>Hire Staff or Train 🎤 Charisma (+ watch Mail!)</b>
            <span>Auto-Preachers tap for you; Training stops Charisma rust. Buy any <b>Staff</b> item!</span>
          </div>
          <button type="button" class="tb-act" onclick={goStaff}>Staff ↓</button>
        </div>
      {/if}

    {:else if step === 6}
      {#if !game.spendUnlocked}
        <div class="tb-body">
          <div class="tb-text">
            <b>Unlock Chapter 4 (Spend, Leaderboards &amp; 🔱 Devil Mode)</b>
            <span>Reach 40 members ({Math.floor(s.congregation)}/40) or upgrade to a Chapel.</span>
          </div>
          <button type="button" class="tb-act" onclick={goOutreach}>Grow ↓</button>
        </div>
      {:else}
        <div class="tb-body stack">
          <div class="tb-text">
            <b>The Core Choice: Spend → Ministry vs. Pastoral</b>
            <div class="tb-split">
              <span class="pill-min">❤️ <b>Ministry:</b> Cools 🚨 Heat &amp; saves real lives</span>
              <span class="pill-pas">💎 <b>Pastoral:</b> Boosts cash, raises 🚨 Heat</span>
            </div>
            <span>Buy your first <b>Ministry</b> or <b>Pastoral</b> item to continue!</span>
          </div>
          <button type="button" class="tb-act" onclick={goSpend}>Open Spend ↓</button>
        </div>
      {/if}

    {:else if step === 7}
      <div class="tb-body">
        <div class="tb-text">
          <b>Final Stop: Pastor Tab &amp; 🔱 Devil Mode!</b>
          <span>Check <b>17+ Endings</b>, live <b>Leaderboards</b>, <b>Blessings</b> &amp; <b>Play as The Adversary</b> (2:00 Devil Heist)!</span>
        </div>
        {#if ui.tab === 'pastor'}
          <button type="button" class="tb-act hot" onclick={graduate}>Graduate! 🎓</button>
        {:else}
          <button type="button" class="tb-act hot" onclick={goPastor}>Open Pastor →</button>
        {/if}
      </div>
    {/if}
  </div>
{/if}

<style>
  .tour-bar {
    padding: 8px 11px;
    background: linear-gradient(135deg, rgba(64, 46, 15, 0.96), rgba(31, 22, 11, 0.98));
    border-bottom: 1.5px solid rgba(246, 213, 122, 0.72);
    box-shadow: inset 0 1px 0 rgba(255, 240, 190, 0.14);
  }
  .tb-head {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 5px;
  }
  .tb-badge {
    font-size: 0.6rem;
    font-weight: 900;
    letter-spacing: 0.07em;
    color: #1a1106;
    background: #f6d57a;
    padding: 1px 6px;
    border-radius: 4px;
    white-space: nowrap;
  }
  .tb-pips {
    display: inline-flex;
    gap: 3px;
    margin-right: auto;
  }
  .tb-pips span {
    width: 7px;
    height: 7px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.16);
    border: 1px solid rgba(246, 213, 122, 0.35);
  }
  .tb-pips span.done {
    background: #6fbf73;
    border-color: #9be8b4;
  }
  .tb-pips span.now {
    background: #ffe082;
    border-color: #fff6d6;
    box-shadow: 0 0 6px #ffe082;
  }
  .tb-rew {
    font-size: 0.62rem;
    font-weight: 800;
    color: #9be8b4;
    background: rgba(111, 191, 115, 0.15);
    border: 1px solid rgba(111, 191, 115, 0.38);
    padding: 1px 6px;
    border-radius: 999px;
    white-space: nowrap;
  }
  .tb-skip {
    background: transparent;
    border: 0;
    color: #c4b39c;
    font-size: 0.64rem;
    text-decoration: underline;
    padding: 2px 3px;
    cursor: pointer;
  }
  .tb-body {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .tb-body.stack {
    align-items: flex-end;
  }
  .tb-text {
    min-width: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
    text-align: left;
  }
  .tb-text b {
    font-size: 0.78rem;
    color: #fff4d2;
    line-height: 1.25;
  }
  .tb-text span {
    font-size: 0.7rem;
    color: #dfd0ba;
    line-height: 1.3;
  }
  .tb-split {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin: 3px 0;
  }
  .pill-min,
  .pill-pas {
    font-size: 0.66rem !important;
    padding: 2px 6px;
    border-radius: 6px;
    line-height: 1.25 !important;
  }
  .pill-min {
    background: rgba(94, 220, 255, 0.13);
    border: 1px solid rgba(94, 220, 255, 0.35);
    color: #c8f6ff !important;
  }
  .pill-pas {
    background: rgba(235, 105, 90, 0.16);
    border: 1px solid rgba(235, 105, 90, 0.4);
    color: #ffc2b8 !important;
  }
  .tb-act {
    background: linear-gradient(180deg, #f3ca60, #c89427);
    border: 0;
    color: #1a1106;
    font-weight: 800;
    font-size: 0.72rem;
    padding: 6px 10px;
    border-radius: 8px;
    white-space: nowrap;
    flex: none;
  }
  .tb-act.hot {
    box-shadow: 0 0 12px rgba(246, 213, 122, 0.55);
    animation: tourBtnPulse 1.2s ease-in-out infinite;
  }
  @keyframes tourBtnPulse {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.04); }
  }
</style>
