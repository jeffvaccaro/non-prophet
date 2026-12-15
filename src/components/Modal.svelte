<script lang="ts">
  import { dilemmaById, game, GRACE_BONUS, sermonById } from '../game/state.svelte';
  import { COMEBACKS, TITLES } from '../game/content';
  import { money, whole } from '../game/format';
  import type { Tone } from '../game/types';

  const m = $derived(game.s.modal);
  let name = $state('');
  let title = $state('Pastor');
  let showLedger = $state(true);

  // Fast tappers: ignore input for a beat after a modal pops up *unprompted*, so a stray tap can't
  // pick a choice. Modals that follow your own click (result, apology) are live immediately.
  let armed = $state(false);
  let hadModal = false;
  $effect(() => {
    const open = !!m;
    const unprompted = open && !hadModal;
    hadModal = open;
    if (!open) return;
    if (!unprompted) {
      armed = true;
      return;
    }
    armed = false;
    const t = setTimeout(() => (armed = true), 600);
    return () => clearTimeout(t);
  });

  const toneLabel: Record<Tone, string> = {
    grift: 'The Ask',
    fear: 'Fire & Brimstone',
    show: 'The Show',
    sincere: 'From the Heart',
    wild: 'Wildcard',
  };

  function describeDelta(d: import('../game/types').Delta): string {
    const out: string[] = [];
    if ((d.cashSeconds && d.cashSeconds > 0) || (d.cashPct && d.cashPct > 0)) out.push('big offering');
    if ((d.cashSeconds && d.cashSeconds < 0) || (d.cashPct && d.cashPct < 0)) out.push('costs money');
    if (d.gamble) out.push('a gamble');
    if (d.faith && d.faith > 0) out.push('+faith');
    if (d.faith && d.faith < 0) out.push('−faith');
    if (d.heat && d.heat > 0) out.push('+heat');
    if (d.heat && d.heat < 0) out.push('−heat');
    if (d.wallet && d.wallet < 0) out.push('drains wallets');
    if (d.souls && d.souls > 0) out.push('+souls');
    if ((d.soulsPct && d.soulsPct < 0) || (d.congregationPct && d.congregationPct < 0)) out.push('people leave');
    if (d.loyaltyYears) out.push('loyalty');
    if (d.lives) out.push('real people helped');
    if (d.harmed || d.harmedPct) out.push('real people hurt');
    if (d.temptation && d.temptation > 0) out.push('the Adversary notices');
    return out.join(' · ');
  }
</script>

{#if m}
  <div class="backdrop" class:unarmed={!armed}>
    <div class="modal" class:reckoning={m.kind === 'reckoning'} class:sunday={m.kind === 'sermon'} class:scandal={m.kind === 'news' && m.scandal} class:blessing={m.kind === 'news' && !m.scandal}>
      {#if m.kind === 'welcome'}
        <div class="kicker">Non-Prophet</div>
        <h2>You have a calling.</h2>
        <p>
          You are young enough to think this will be easy. You have a strip-mall storefront, twelve
          folding chairs, and the unshakable conviction that people need to hear what you have to say.
        </p>
        <p>What do they call you?</p>
        <div class="namerow">
          <select bind:value={title}>
            {#each TITLES as t}<option value={t}>{t}</option>{/each}
          </select>
          <input bind:value={name} placeholder="your name" maxlength="24" />
        </div>
        <div class="actions">
          <button class="primary" onclick={() => game.setName(title, name)}>Open the doors</button>
        </div>

      {:else if m.kind === 'sermon'}
        <div class="kicker">Sunday · {whole(game.s.congregation)} in the room · faith {Math.round(game.s.faith)}%</div>
        <h2>What do you tell them?</h2>
        <div class="pews" aria-hidden="true">
          {#each Array(24) as _, i}<span style:animation-delay="{(i * 0.17) % 1.4}s"></span>{/each}
        </div>
        <div class="choices sermons">
          {#each m.ids as id}
            {@const sm = sermonById(id)}
            <button class="sermon {sm.tone}" onclick={() => game.chooseSermon(sm)}>
              <span class="tone">{toneLabel[sm.tone]}</span>
              <b>{sm.title}</b>
              <span class="verse">{sm.text}</span>
              <i>{describeDelta(sm.delta)}</i>
            </button>
          {/each}
        </div>

      {:else if m.kind === 'dilemma'}
        {@const d = dilemmaById(m.id)}
        <div class="kicker">A knock at the office door</div>
        <h2>{d.title}</h2>
        <p>{d.text}</p>
        <div class="choices">
          {#each d.options as opt, i}
            <button onclick={() => game.chooseDilemma(d, i)}>
              <b>{opt.label}</b>
              <i>{describeDelta(opt.delta)}</i>
            </button>
          {/each}
        </div>

      {:else if m.kind === 'result'}
        <h2>{m.title}</h2>
        <p>{m.text}</p>
        {#if m.sub}<p class="sub">{m.sub}</p>{/if}
        <div class="actions">
          <button class="primary" onclick={() => game.closeModal()}>Amen</button>
        </div>

      {:else if m.kind === 'news'}
        <div class="kicker">{m.scandal ? '🔥 Breaking' : '✨ Good news'}</div>
        <h2>{m.title}</h2>
        <p>{m.text}</p>
        <p class="sub">{m.summary}</p>
        <div class="actions">
          <button class="primary" onclick={() => game.closeModal()}>{m.scandal ? 'No comment' : 'Praise be'}</button>
        </div>

      {:else if m.kind === 'forgive'}
        <div class="kicker">{m.forced ? 'Breaking news' : 'A quiet moment'}</div>
        <h2>{m.forced ? 'The story has broken.' : 'Get ahead of it?'}</h2>
        {#if m.forced}
          <p>
            It's everywhere. The watch, the house, the "relief fund." There is a van outside with a
            satellite dish on it. There is only one move left.
          </p>
        {:else}
          <p>
            Nothing has broken yet. But you could close {game.s.churchName}, apologize for things
            unspecified, and reopen under a new name with a loyal core and a clean slate.
          </p>
        {/if}
        <p>
          You'll receive <b>{Math.max(1, game.graceOnRepent())} Grace</b> (permanent +{GRACE_BONUS * 100}% income and
          growth each) and a loyal remnant follows you. Your church, cash, and buildings reset. Your age does not.
        </p>
        <div class="actions">
          {#if !m.forced}<button onclick={() => game.closeModal()}>Not yet</button>{/if}
          <button class="primary" onclick={() => game.askForgiveness()}>Ask forgiveness</button>
        </div>

      {:else if m.kind === 'apology'}
        <div class="kicker">The apology</div>
        <h2>You are forgiven.</h2>
        <p>{m.text}</p>
        <p>
          <b>{m.oldName}</b> closes its doors. Two weeks later, <b>{m.newName}</b> opens. You gained
          <b>{m.grace} Grace</b>. You are, somehow, stronger than before.
        </p>
        <div class="actions">
          <button class="primary" onclick={() => game.openComeback()}>Hallelujah</button>
        </div>

      {:else if m.kind === 'comeback'}
        <div class="kicker">Two weeks later</div>
        <h2>How do you come back?</h2>
        <p>Every fall has a sequel. Pick the genre.</p>
        <div class="choices">
          {#each COMEBACKS as cb}
            <button onclick={() => game.chooseComeback(cb)}>
              <b>{cb.name}</b>
              <i>{describeDelta(cb.delta)}</i>
            </button>
          {/each}
        </div>

      {:else if m.kind === 'offline'}
        <div class="kicker">While you were away</div>
        <h2>The plate kept passing.</h2>
        <p>
          {Math.round(m.seconds / 60)} minutes. <b>{money(m.cash)}</b>. The congregation did not need
          you there, which is either a tribute to your systems or a comment on your sermons.
        </p>
        <div class="actions">
          <button class="primary" onclick={() => game.closeModal()}>Praise be</button>
        </div>

      {:else if m.kind === 'reckoning'}
        {@const e = game.endingData!}
        {@const s = game.s}
        <div class="kicker">Year {Math.floor(game.stats.year)} · The Gates</div>
        <h2>{e.title}</h2>
        <p>
          St. Peter is holding two books. One is a sticky note. The other takes both hands.
        </p>
        <div class="book">
          <div class="sticky">
            Souls Saved:<br />
            <b>{whole(s.souls)}</b><br />
            <small>(per the pastor)</small>
            {#if s.soulsLost >= 1}<br /><small style="color:#a33">lost: {whole(s.soulsLost)}</small>{/if}
          </div>
          <div class="tome">
            The Ledger
            <b>{s.ledger >= 0 ? '+' : ''}{Math.round(s.ledger)}</b>
            <span class="real">{Math.floor(s.lives).toLocaleString()} {Math.floor(s.lives) === 1 ? 'life' : 'lives'} changed</span>
            <span class="real harm">{Math.floor(s.harmed).toLocaleString()} {Math.floor(s.harmed) === 1 ? 'person' : 'people'} harmed</span>
            {money(s.lifetimeCash)} raised · {money(game.netWorth)} kept · {s.scandals} scandal{s.scandals === 1 ? '' : 's'} ·
            {s.pastNames.length + 1} church{s.pastNames.length ? 'es' : ''}
          </div>
        </div>
        <p class="sub">He sets the sticky note down without comment. He reads the other two numbers twice.</p>
        <div class="lines">
          {#each e.lines as line}<p>{line}</p>{/each}
        </div>
        <label style="display:flex;gap:8px;align-items:center;font-size:0.85rem;margin-top:8px">
          <input type="checkbox" bind:checked={showLedger} style="width:auto;margin:0" />
          Next life, let me see the Ledger
        </label>
        <div class="actions">
          <button class="primary" onclick={() => game.bornAgain(showLedger)}>Be born again</button>
        </div>
      {/if}
    </div>
  </div>
{/if}

<style>
  .backdrop.unarmed,
  .backdrop.unarmed * {
    pointer-events: none !important;
  }
  .backdrop.unarmed :global(.modal button) {
    opacity: 0.5;
  }
  .modal :global(button) {
    transition: opacity 0.4s ease;
  }
  .modal {
    animation: settle 0.35s ease-out;
  }
  @keyframes settle {
    from { transform: translateY(16px) scale(0.97); opacity: 0; }
    to { transform: none; opacity: 1; }
  }
  .namerow {
    display: flex;
    gap: 8px;
  }
  .namerow select {
    font: inherit;
    font-size: 1.1rem;
    padding: 10px 8px;
    border-radius: 8px;
    border: 1px solid var(--line);
    background: var(--bg);
    color: var(--text);
    margin: 8px 0 12px;
  }
  .namerow input {
    flex: 1;
  }
  .real {
    display: block;
    font-size: 0.95rem;
    color: var(--green);
    margin: 2px 0;
  }
  .real.harm {
    color: var(--heat);
  }
  .sub {
    font-size: 0.85rem;
    color: var(--muted);
    font-style: italic;
  }
  .sunday {
    background: radial-gradient(ellipse at top, #2d2238, var(--panel) 70%);
  }
  .pews {
    display: grid;
    grid-template-columns: repeat(12, 1fr);
    gap: 5px;
    margin: 6px 0 14px;
  }
  .pews span {
    display: block;
    height: 12px;
    border-radius: 6px 6px 2px 2px;
    background: #6b5a7a;
    animation: sway 1.4s ease-in-out infinite;
  }
  .sermon {
    border-left: 4px solid var(--line);
  }
  .sermon .tone {
    display: block;
    font-size: 0.6rem;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .sermon .verse {
    display: block;
    font-size: 0.75rem;
    color: var(--gold-dim);
  }
  .sermon.grift { border-left-color: var(--gold); }
  .sermon.fear { border-left-color: var(--heat); }
  .sermon.show { border-left-color: #5fb0ff; }
  .sermon.sincere { border-left-color: var(--green); }
  .sermon.wild { border-left-color: var(--purple); }
  .scandal {
    border-color: var(--heat);
    box-shadow: 0 0 40px rgba(255, 106, 61, 0.25);
  }
  .blessing {
    border-color: var(--green);
    box-shadow: 0 0 40px rgba(111, 191, 115, 0.2);
  }
  @keyframes sway {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-2px); }
  }
</style>
