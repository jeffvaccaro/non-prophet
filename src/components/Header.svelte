<script lang="ts">
  import { game } from '../game/state.svelte';
  import { fmt, money, pct, whole } from '../game/format';

  const s = $derived(game.s);
  const st = $derived(game.stats);
  const showEvil = $derived(s.soulsLost >= 1 || s.temptation >= 5);
</script>

<header class="header" class:boom={st.booming}>
  <div class="church">
    <span>{s.churchName}</span>
    <span class="age">Year {Math.floor(st.year)}</span>
  </div>

  <div class="souls-row">
    <div class="souls">
      <svg class="halo" viewBox="0 0 60 60" aria-hidden="true">
        <ellipse cx="30" cy="12" rx="18" ry="5" fill="none" stroke="#f6d57a" stroke-width="3" class="ring" />
        <circle cx="30" cy="34" r="12" fill="#f1e9dc" opacity="0.9" />
        <path d="M14 58 q16 -22 32 0 z" fill="#f1e9dc" opacity="0.9" />
      </svg>
      <div>
        <div class="n">{whole(s.souls)}</div>
        <div class="l">Souls Saved</div>
        {#if s.perks.includes('radar') && !s.showLedger}
          <div class="compass" title="Examined Conscience: which way the Ledger is moving">
            {st.ledgerPerSec > 0.001 ? '🧭 ↑' : st.ledgerPerSec < -0.001 ? '🧭 ↓' : '🧭 –'}
          </div>
        {/if}
      </div>
    </div>
    {#if showEvil}
      <div class="lost" title="The Adversary's share">
        <svg class="fork" viewBox="0 0 60 60" aria-hidden="true">
          <path d="M30 58 V22 M18 8 V24 q12 10 24 0 V8 M30 6 V22" fill="none" stroke="#e0564b" stroke-width="4" stroke-linecap="round" />
          <circle cx="30" cy="40" r="11" fill="#5a1d1d" />
          <path d="M22 34 l5 4 M38 34 l-5 4" stroke="#ffb3a7" stroke-width="2" />
        </svg>
        <div>
          <div class="n">{whole(s.soulsLost)}</div>
          <div class="l">Souls Lost</div>
          <div class="temp">Temptation {pct(s.temptation)}{#if st.soulDrain > 0.05} · −{fmt(st.soulDrain, 1)}/s{/if}</div>
        </div>
      </div>
    {/if}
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

  <div class="bars three">
    <div class="bar faith">
      Faith {pct(s.faith)}
      <div class="track"><div class="fill" style:width="{s.faith}%"></div></div>
    </div>
    <div class="bar heat">
      Heat {pct(s.heat)}
      <div class="track"><div class="fill" style:width="{s.heat}%"></div></div>
    </div>
    <div class="bar oratory" title="Oratory: how well you preach. Practise, or let it rust.">
      Oratory {pct(s.oratory)}
      <div class="track"><div class="fill" style:width="{s.oratory}%"></div></div>
    </div>
  </div>

  {#if st.graceMult > 1 || s.showLedger}
    <div class="ledger">
      {#if st.graceMult > 1}Grace ×{st.graceMult.toFixed(2)}{/if}
      {#if st.graceMult > 1 && s.showLedger} · {/if}
      {#if s.showLedger}The Ledger: {s.ledger >= 0 ? '+' : ''}{Math.round(s.ledger)}{/if}
    </div>
  {/if}
</header>

<style>
  .souls-row {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 26px;
    margin: 10px 0 6px;
  }
  .souls,
  .lost {
    display: flex;
    align-items: center;
    gap: 12px;
    text-align: left;
  }
  .lost .n {
    padding-top: 2px;
  }
  .lost .l {
    margin-top: 4px;
  }
  .halo,
  .fork {
    width: 44px;
    height: 44px;
    flex: none;
  }
  .ring {
    transform-box: fill-box;
    transform-origin: center;
    animation: haloTilt 4s ease-in-out infinite;
    filter: drop-shadow(0 0 4px #f6d57a);
  }
  .boom .ring {
    animation-duration: 0.6s;
    filter: drop-shadow(0 0 10px #fff2b0);
  }
  .lost .n {
    font-size: 1.4rem;
    color: var(--red);
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  .lost .l {
    font-size: 0.6rem;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: #a3524a;
  }
  .temp {
    font-size: 0.65rem;
    color: var(--muted);
  }
  .compass {
    font-size: 0.65rem;
    color: var(--muted);
    margin-top: 2px;
  }
  .fork {
    animation: forkBob 2.6s ease-in-out infinite;
  }
  @keyframes haloTilt {
    0%, 100% { transform: rotate(-6deg) translateY(0); }
    50% { transform: rotate(6deg) translateY(-2px); }
  }
  @keyframes forkBob {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(2px); }
  }
</style>
