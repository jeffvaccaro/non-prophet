<script lang="ts">
  import { onMount } from 'svelte';
  import { game } from './game/state.svelte';
  import Header from './components/Header.svelte';
  import Pulpit from './components/Pulpit.svelte';
  import ItemList from './components/ItemList.svelte';
  import Mail from './components/Mail.svelte';
  import Modal from './components/Modal.svelte';
  import type { Category } from './game/types';
  import { DILEMMAS, ITEMS, SERMONS } from './game/content';

  type Tab = 'build' | 'spend' | 'mail';
  let tab = $state<Tab>('build');
  let spend = $state<Category>('church');

  const notes: Record<Category, string> = {
    generator: 'Grow the flock. Grow the plate.',
    ministry: 'Costs money. Keeps costing money. Does not grow the plate.',
    church: 'Bigger, brighter, more parking. Perfectly defensible.',
    pastoral: 'Donors give more to a pastor who looks blessed. This is true.',
  };

  onMount(() => {
    game.start();
    (window as any).np = Object.assign(game, { content: { ITEMS, SERMONS, DILEMMAS } });
  });
</script>

<div class="app">
  <Header />
  <Pulpit />

  <nav class="tabs">
    <button class:on={tab === 'build'} onclick={() => (tab = 'build')}>Build</button>
    <button class:on={tab === 'spend'} onclick={() => (tab = 'spend')}>Spend</button>
    <button class:on={tab === 'mail'} onclick={() => (tab = 'mail')}>Mail</button>
  </nav>

  <main class="panel">
    {#if tab === 'build'}
      <p class="cat-note">{notes.generator}</p>
      <ItemList category="generator" />
    {:else if tab === 'spend'}
      <div class="subtabs">
        <button class:on={spend === 'ministry'} onclick={() => (spend = 'ministry')}>Ministry</button>
        <button class:on={spend === 'church'} onclick={() => (spend = 'church')}>Church</button>
        <button class:on={spend === 'pastoral'} onclick={() => (spend = 'pastoral')}>Pastoral</button>
      </div>
      <p class="cat-note">{notes[spend]}</p>
      <ItemList category={spend} />
    {:else}
      <Mail />
    {/if}
  </main>

  <footer class="footer">
    <span>{game.s.pastorName || 'Pastor'} · {game.s.pastNames.length + 1} church{game.s.pastNames.length ? 'es' : ''}</span>
    <span>
      <button disabled={!game.canRepent} onclick={() => game.requestForgiveness()}>Ask forgiveness</button>
      <button onclick={() => confirm('Start over completely? This cannot be undone.') && game.wipe()}>Reset</button>
    </span>
  </footer>

  <Modal />
</div>
