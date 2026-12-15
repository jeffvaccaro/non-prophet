<script lang="ts">
  import { dilemmaById, game, GRACE_BONUS, sermonById } from '../game/state.svelte';
  import { START_AGE } from '../game/content';
  import { money, whole } from '../game/format';

  const m = $derived(game.s.modal);
  let name = $state('');
  let showLedger = $state(true);

  function describeDelta(d: import('../game/types').Delta): string {
    const out: string[] = [];
    if (d.cashSeconds && d.cashSeconds > 0) out.push('big offering');
    if (d.cashSeconds && d.cashSeconds < 0) out.push('costs money');
    if (d.faith && d.faith > 0) out.push('+faith');
    if (d.faith && d.faith < 0) out.push('−faith');
    if (d.heat && d.heat > 0) out.push('+heat');
    if (d.wallet && d.wallet < 0) out.push('drains wallets');
    if (d.loyaltyYears) out.push('loyalty');
    return out.join(' · ');
  }
</script>

{#if m}
  <div class="backdrop">
    <div class="modal" class:reckoning={m.kind === 'reckoning'}>
      {#if m.kind === 'welcome'}
        <div class="kicker">Non-Prophet</div>
        <h2>You have a calling.</h2>
        <p>
          You are thirty years old. You have a strip-mall storefront, twelve folding chairs, and the
          unshakable conviction that people need to hear what you have to say.
        </p>
        <p>What do they call you?</p>
        <input bind:value={name} placeholder="Pastor" maxlength="24" />
        <div class="actions">
          <button class="primary" onclick={() => game.setName(name)}>Open the doors</button>
        </div>

      {:else if m.kind === 'sermon'}
        <div class="kicker">Sunday morning</div>
        <h2>Choose your sermon</h2>
        <p>The room is full. The plate is empty. What do you tell them?</p>
        <div class="choices">
          {#each m.ids as id}
            {@const sm = sermonById(id)}
            <button onclick={() => game.chooseSermon(sm)}>
              <b>{sm.title}</b>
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
        <div class="actions">
          <button class="primary" onclick={() => game.closeModal()}>Amen</button>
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
          <button class="primary" onclick={() => game.closeModal()}>Hallelujah</button>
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
        <div class="kicker">Age {Math.floor(START_AGE + s.ageSeconds / 60)} · The Gates</div>
        <h2>{e.title}</h2>
        <p>
          St. Peter is holding two books. One is a sticky note. The other takes both hands.
        </p>
        <div class="book">
          <div class="sticky">
            Souls Saved:<br />
            <b>{whole(s.souls)}</b><br />
            <small>(per the pastor)</small>
          </div>
          <div class="tome">
            The Ledger
            <b>{s.ledger >= 0 ? '+' : ''}{Math.round(s.ledger)}</b>
            {money(s.lifetimeCash)} raised · {s.scandals} scandal{s.scandals === 1 ? '' : 's'} ·
            {s.pastNames.length + 1} church{s.pastNames.length ? 'es' : ''}
          </div>
        </div>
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
