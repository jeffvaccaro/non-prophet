<script lang="ts">
  import { game } from '../game/state.svelte';
  import { fmt, money, pct, whole } from '../game/format';

  const s = $derived(game.s);
  const st = $derived(game.stats);
</script>

<header class="header">
  <div class="church">
    <span>{s.churchName}</span>
    <span class="age">Age {Math.floor(st.age)}</span>
  </div>

  <div class="souls">
    <div class="n">{whole(s.souls)}</div>
    <div class="l">Souls Saved</div>
  </div>

  <div class="row">
    <div class="stat">
      <div class="k">Collection</div>
      <div class="v">{money(s.cash)}</div>
      <div class="sub" style:color={st.net < 0 ? 'var(--red)' : 'var(--green)'}>
        {st.net >= 0 ? '+' : ''}{money(st.net)}/s
      </div>
    </div>
    <div class="stat">
      <div class="k">Congregation</div>
      <div class="v">{whole(s.congregation)} <span class="sub">/ {whole(st.capacity)}</span></div>
      <div class="sub">
        {#if s.congregation >= st.capacity}
          standing room only
        {:else}
          {(st.growth - st.churn) >= 0 ? '+' : ''}{fmt(st.growth - st.churn, 2)}/s
        {/if}
      </div>
    </div>
  </div>

  <div class="bars">
    <div class="bar faith">
      Faith {pct(s.faith)}
      <div class="track"><div class="fill" style:width="{s.faith}%"></div></div>
    </div>
    <div class="bar heat">
      Heat {pct(s.heat)}
      <div class="track"><div class="fill" style:width="{s.heat}%"></div></div>
    </div>
  </div>

  {#if s.grace > 0 || s.showLedger}
    <div class="ledger">
      {#if s.grace > 0}Grace ×{st.graceMult.toFixed(2)}{/if}
      {#if s.grace > 0 && s.showLedger} · {/if}
      {#if s.showLedger}The Ledger: {s.ledger >= 0 ? '+' : ''}{Math.round(s.ledger)}{/if}
    </div>
  {/if}
</header>
