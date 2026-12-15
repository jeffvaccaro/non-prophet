<script lang="ts">
  import { onMount } from 'svelte';
  import { game } from './game/state.svelte';
  import Header from './components/Header.svelte';
  import Sanctuary from './components/Sanctuary.svelte';
  import Pulpit from './components/Pulpit.svelte';
  import ItemList from './components/ItemList.svelte';
  import Mail from './components/Mail.svelte';
  import Pastor from './components/Pastor.svelte';
  import Modal from './components/Modal.svelte';
  import Toasts from './components/Toasts.svelte';
  import type { Category } from './game/types';
  import { ui } from './game/ui.svelte';
  import { DILEMMAS, EVENTS, ITEMS, SERMONS } from './game/content';
  import { money } from './game/format';


  const notes: Record<Category, string> = {
    generator: 'Grow the flock. Grow the plate.',
    staff: "You can't be everywhere. They can be here, for a salary.",
    ministry: 'Costs money. Keeps costing money. Does not grow the plate.',
    church: 'Bigger, brighter, more parking. Perfectly defensible.',
    pastoral: 'Donors give more to a pastor who looks blessed. This is true.',
  };

  onMount(() => {
    game.start();
    (window as any).np = Object.assign(game, { content: { ITEMS, SERMONS, DILEMMAS, EVENTS } });
  });
</script>

<div class="app">
  <Header />
  <Sanctuary />
  <Pulpit />

  <nav class="tabs">
    <button class:on={ui.tab === 'build'} onclick={() => (ui.tab = 'build')}>Build</button>
    <button class:on={ui.tab === 'spend'} onclick={() => (ui.tab = 'spend')}>Spend</button>
    <button class:on={ui.tab === 'pastor'} onclick={() => (ui.tab = 'pastor')}>Pastor</button>
    <button class:on={ui.tab === 'mail'} onclick={() => { ui.tab = 'mail'; game.markMailRead(); }}>Mail{#if game.unread > 0 && ui.tab !== 'mail'}<span class="badge">{game.unread > 9 ? '9+' : game.unread}</span>{/if}</button>
  </nav>

  <div class="wallet">
    <span class="cash">{money(game.s.cash)}</span>
    <span class="rate" style:color={game.stats.net < 0 ? 'var(--red)' : 'var(--green)'}>{game.stats.net >= 0 ? '+' : ''}{money(game.stats.net)}/s</span>
    {#if game.stats.autoTaps > 0}
      <span class="staff">staff {game.stats.autoTaps < 10 ? game.stats.autoTaps.toFixed(1) : Math.round(game.stats.autoTaps)} preaches/s</span>
    {/if}
  </div>

  <main class="panel">
    {#if ui.tab === 'build'}
      {#if game.staffUnlocked}
        <div class="subtabs">
          <button class:on={ui.build === 'generator'} onclick={() => (ui.build = 'generator')}>Grow</button>
          <button class:on={ui.build === 'staff'} onclick={() => (ui.build = 'staff')}>Staff</button>
        </div>
      {/if}
      <p class="cat-note">{notes[ui.build]}</p>
      <ItemList category={ui.build} />
    {:else if ui.tab === 'spend'}
      <div class="subtabs">
        <button class:on={ui.spend === 'ministry'} onclick={() => (ui.spend = 'ministry')}>Ministry</button>
        <button class:on={ui.spend === 'church'} onclick={() => (ui.spend = 'church')}>Church</button>
        <button class:on={ui.spend === 'pastoral'} onclick={() => (ui.spend = 'pastoral')}>Pastoral</button>
      </div>
      <p class="cat-note">{notes[ui.spend]}</p>
      <ItemList category={ui.spend} />
    {:else if ui.tab === 'pastor'}
      <Pastor />
    {:else}
      <Mail />
    {/if}
  </main>

  <footer class="footer">
    <span>{game.displayName || 'Pastor'} · {game.s.pastNames.length + 1} church{game.s.pastNames.length ? 'es' : ''}</span>
    <span>
      <button disabled={!game.canRepent} onclick={() => game.requestForgiveness()}>Ask forgiveness</button>
      <button onclick={() => confirm('Start over completely? This cannot be undone.') && game.wipe()}>Reset</button>
    </span>
  </footer>

  <Modal />
  <Toasts />
</div>

<style>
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
  }
  .wallet {
    position: sticky;
    top: 0;
    z-index: 5;
    display: flex;
    gap: 12px;
    align-items: baseline;
    padding: 6px 14px;
    background: rgba(20, 17, 15, 0.92);
    backdrop-filter: blur(6px);
    border-bottom: 1px solid var(--line);
    font-variant-numeric: tabular-nums;
  }
  .wallet .cash {
    color: var(--gold);
    font-size: 1.1rem;
  }
  .wallet .rate {
    font-size: 0.8rem;
  }
  .wallet .staff {
    margin-left: auto;
    font-size: 0.7rem;
    color: var(--muted);
    letter-spacing: 0.05em;
  }
  @media (max-width: 340px) {
    .wallet { padding: 5px 10px; gap: 8px; }
    .wallet .cash { font-size: 1rem; }
    .wallet .staff { display: none; }
  }
</style>
