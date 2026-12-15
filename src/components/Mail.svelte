<script lang="ts">
  import { game } from '../game/state.svelte';
  import { ORATORY_TIERS, SECONDS_PER_YEAR } from '../game/content';
  import type { MailKind } from '../game/types';

  const s = $derived(game.s);
  const year = (t: number) => `Year ${Math.floor(1 + t / SECONDS_PER_YEAR)}`;

  type Filter = 'all' | MailKind;
  let filter = $state<Filter>('all');
  const items = $derived(filter === 'all' ? s.mail : s.mail.filter((m) => m.kind === filter));

  const icon: Record<MailKind, string> = { gossip: '💬', news: '📰', letter: '✉️', note: '📌' };
  const label: Record<MailKind, string> = { gossip: 'Gossip', news: 'News', letter: 'Letters', note: 'Notes' };

  const tier = $derived([...ORATORY_TIERS].reverse().find(([min]) => s.oratory >= min) ?? ORATORY_TIERS[0]);
  const lastSunday = $derived(
    s.buzz >= 3 ? 'The room is electric. Three good Sundays running — people are bringing people.' :
    s.buzz <= -3 ? 'A rough patch. Three bad Sundays — people are drifting, and they are saying so.' :
    s.lastQuality === 'hit' ? 'Last Sunday landed. People are still talking.' :
    s.lastQuality === 'flop' ? 'Last Sunday did not land. People are still talking about that, too.' :
    s.lastQuality === 'fine' ? 'Last Sunday was fine. Nobody is talking about it.' : 'No one has heard you preach yet.'
  );
  const mood = $derived(
    s.heat >= 60 ? 'There is a van outside. People lower their voices when you walk past.' :
    s.heat >= 25 ? 'Some questions are being asked, quietly, in the parking lot.' :
    s.temptation >= 40 ? 'A few families have "been meaning to try" the place across the highway.' :
    s.faith >= 80 ? 'The room is warm. People linger after.' :
    s.faith <= 35 ? 'Attendance is polite. Coffee hour empties fast.' : 'Business as usual. The parking lot needs restriping.'
  );
</script>

<section class="grapevine">
  <div class="rep">
    <div class="k">What they're saying</div>
    <div class="tier">{tier[1]} <span class="pct">· oratory {Math.round(s.oratory)}%</span></div>
    <div class="line">{tier[2]}</div>
    <div class="line">{lastSunday}</div>
    <div class="line">{mood}</div>
  </div>

  <div class="filters">
    <button class:on={filter === 'all'} onclick={() => (filter = 'all')}>All</button>
    {#each ['gossip', 'news', 'letter', 'note'] as const as k}
      <button class:on={filter === k} onclick={() => (filter = k)}>{icon[k]} {label[k]}</button>
    {/each}
  </div>

  {#if items.length === 0}
    <p class="cat-note">Nothing yet. Word gets around eventually.</p>
  {:else}
    <ul class="mail">
      {#each items as m, i (m.t + ':' + i)}
        <li class={m.kind}>
          <span class="from">
            <span class="ic">{icon[m.kind]}</span>
            {m.from ? m.from : label[m.kind]}
            <span class="when">· {year(m.t)}</span>
          </span>
          {m.text}
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .rep {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: 10px 12px;
    margin-bottom: 10px;
  }
  .k {
    font-size: 0.65rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--muted);
  }
  .tier {
    font-size: 1.05rem;
    color: var(--gold);
    margin: 2px 0 4px;
  }
  .pct {
    font-size: 0.75rem;
    color: var(--muted);
  }
  .line {
    font-size: 0.8rem;
    color: var(--muted);
    font-style: italic;
    line-height: 1.4;
  }
  .filters {
    display: flex;
    gap: 6px;
    margin-bottom: 8px;
    overflow-x: auto;
  }
  .filters button {
    padding: 5px 10px;
    font-size: 0.72rem;
    white-space: nowrap;
  }
  .filters button.on {
    border-color: var(--gold);
    color: var(--gold);
  }
  .mail li {
    border-left: 3px solid var(--line);
    padding-left: 10px;
  }
  .mail li.gossip { border-left-color: var(--purple); }
  .mail li.news { border-left-color: var(--heat); }
  .mail li.letter { border-left-color: var(--gold-dim); }
  .mail .from {
    display: block;
    font-size: 0.7rem;
    color: var(--muted);
    text-transform: uppercase;
    letter-spacing: 0.08em;
    margin-bottom: 3px;
  }
  .mail .from .ic {
    text-transform: none;
    letter-spacing: 0;
    margin-right: 2px;
  }
  .mail .from .when {
    text-transform: none;
    letter-spacing: 0;
    opacity: 0.7;
  }
</style>
