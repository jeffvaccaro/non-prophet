<script lang="ts">
  import { game, inboxTemplateById } from '../game/state.svelte';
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
    s.buzz >= 3 ? 'The room is electric. Three good Sundays running, and people are bringing people.' :
    s.buzz <= -3 ? 'A rough patch. Three bad Sundays, and people are drifting, and they are saying so.' :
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

  const pendingInbox = $derived(s.inbox.filter((m) => !m.resolved));
  const recentAnswered = $derived(s.inbox.filter((m) => m.resolved).slice(0, 3));
</script>

<section class="grapevine">
  {#if pendingInbox.length > 0 || recentAnswered.length > 0}
    <div class="inbox">
      <div class="k">Pastor's Inbox {#if pendingInbox.length > 0}<span class="pill">{pendingInbox.length} awaiting reply</span>{/if}</div>
      {#each pendingInbox as msg (msg.uid)}
        {@const tpl = inboxTemplateById(msg.id)}
        <div class="card pending">
          <div class="meta"><b>{msg.from}</b> · {year(msg.t)}</div>
          <div class="subj">{msg.subject}</div>
          <p>{msg.text}</p>
          {#if tpl}
            <div class="replies">
              {#each tpl.options as opt, i}
                <button onclick={() => game.replyInbox(msg.uid, i as 0 | 1)}>
                  <b>{opt.label}</b>
                </button>
              {/each}
            </div>
          {/if}
        </div>
      {/each}
      {#each recentAnswered as msg (msg.uid)}
        <div class="card done">
          <div class="meta"><b>{msg.from}</b> · {msg.subject}</div>
          <div class="res">✓ {msg.resolved}</div>
        </div>
      {/each}
    </div>
  {/if}

  <div class="rep">
    <div class="k">What they're saying</div>
    <div class="tier">{tier[1]} <span class="pct">· charisma {Math.round(s.oratory)}%</span></div>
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
  .inbox {
    margin-bottom: 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .pill {
    display: inline-block;
    margin-left: 6px;
    padding: 1px 7px;
    border-radius: 999px;
    background: var(--gold);
    color: #1a1206;
    font-weight: bold;
    letter-spacing: 0.04em;
  }
  .card {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: 9px 11px;
  }
  .card.pending {
    border-color: rgba(227, 179, 65, 0.45);
    background: linear-gradient(180deg, rgba(227, 179, 65, 0.06), var(--panel));
  }
  .card.done {
    opacity: 0.72;
    padding: 7px 10px;
  }
  .card .meta {
    font-size: 0.72rem;
    color: var(--muted);
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
  .card .meta b {
    color: var(--gold);
  }
  .card .subj {
    font-size: 0.92rem;
    margin: 2px 0 4px;
  }
  .card p {
    font-size: 0.82rem;
    line-height: 1.4;
    margin: 0 0 8px;
    color: var(--text);
    opacity: 0.9;
  }
  .card .res {
    font-size: 0.78rem;
    font-style: italic;
    color: var(--muted);
    margin-top: 2px;
  }
  .replies {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
  }
  .replies button {
    text-align: left;
    padding: 7px 9px;
    font-size: 0.78rem;
  }
  .replies button b {
    display: block;
    font-weight: normal;
    color: var(--text);
  }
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
