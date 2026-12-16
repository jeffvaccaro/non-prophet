<script lang="ts">
  import { game, MAX_FORCED_STRIKES } from '../game/state.svelte';
  import { BUY_SOUNDS, sound, type BuySoundId } from '../game/sound';
  import { fmt, money, pct, whole } from '../game/format';

  let audioOpen = $state(false);
  let muted = $state(sound.prefs.muted);
  let volume = $state(Math.round(sound.prefs.volume * 100));
  let sfxClicks = $state(sound.prefs.clicks);
  let sfxOrgan = $state(sound.prefs.organ);
  let sfxBells = $state(sound.prefs.bells);
  let buySound = $state<BuySoundId>(sound.prefs.buySound);

  function syncAudio() {
    sound.setPrefs({ muted, volume: volume / 100, clicks: sfxClicks, organ: sfxOrgan, bells: sfxBells, buySound });
  }
  function pickBuySound(id: BuySoundId) {
    buySound = id;
    syncAudio();
    if (!muted) sound.buy(id);
  }
  function toggleMute() {
    muted = !muted;
    syncAudio();
    if (!muted) sound.preview();
  }

  const s = $derived(game.s);
  const st = $derived(game.stats);
  const showEvil = $derived(s.soulsLost >= 1 || s.temptation >= 5);
  const totalSoulLoss = $derived(st.soulDrain + st.backslidePerSec);
  const soulLossLabel = $derived.by(() => {
    if (st.backslidePerSec > 0.05 && st.soulDrain > 0.05) {
      return `low faith + Tempt ${pct(s.temptation)} · −${fmt(totalSoulLoss, 1)}/s`;
    }
    if (st.backslidePerSec > 0.05) {
      return `backsliding (faith <30%) · −${fmt(st.backslidePerSec, 1)}/s`;
    }
    return `Temptation ${pct(s.temptation)}${st.soulDrain > 0.05 ? ` · −${fmt(st.soulDrain, 1)}/s` : ''}`;
  });
  const congNet = $derived(st.growth - st.churn);
  const shrinkReason = $derived.by(() => {
    if (congNet >= -0.005) return '';
    if (s.faith < 45) return 'low faith';
    if (s.oratory < 20) return 'low oratory';
    if (s.buzz <= -2) return 'cold room';
    return 'need outreach';
  });
</script>

<header class="header" class:boom={st.booming}>
  <div class="church">
    <span>{s.churchName}</span>
    <span class="church-right">
      <span class="age">Year {Math.floor(st.year)}</span>
      <span class="audio-wrap">
        <button
          type="button"
          class="mute"
          onclick={() => (audioOpen = !audioOpen)}
          aria-expanded={audioOpen}
          aria-label="Audio settings"
          title="Audio settings"
        >
          {muted ? '🔇' : '🔊'}
        </button>
        {#if audioOpen}
          <div class="audio-pop" role="dialog" aria-label="Audio settings">
            <div class="ap-head">
              <span>Sound</span>
              <button type="button" class="ap-mute" onclick={toggleMute}>{muted ? 'Unmute' : 'Mute all'}</button>
            </div>
            <label class="ap-vol">
              <span>Volume {volume}%</span>
              <input type="range" min="0" max="100" step="5" bind:value={volume} oninput={syncAudio} onchange={() => !muted && sound.preview()} />
            </label>
            <label class="ap-chk">
              <input type="checkbox" bind:checked={sfxOrgan} onchange={syncAudio} />
              <span>Organ &amp; sermons</span>
            </label>
            <label class="ap-chk">
              <input type="checkbox" bind:checked={sfxBells} onchange={syncAudio} />
              <span>Bells, register &amp; events</span>
            </label>
            <label class="ap-chk">
              <input type="checkbox" bind:checked={sfxClicks} onchange={syncAudio} />
              <span>Preach button clicks</span>
            </label>
            <div class="ap-buy">
              <span>Money sound</span>
              <div class="ap-pills">
                {#each BUY_SOUNDS as opt}
                  <button type="button" class:on={buySound === opt.id} onclick={() => pickBuySound(opt.id)}>{opt.label}</button>
                {/each}
              </div>
            </div>
          </div>
        {/if}
      </span>
    </span>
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
      <div class="lost" title="Souls lost to low Faith (<30% backsliding), Temptation, or scandals. Preach & build Faith-regen to stop backsliding; Rebuke the Adversary or build Ministry to lower Temptation.">
        <svg class="fork" viewBox="0 0 60 60" aria-hidden="true">
          <path d="M30 58 V22 M18 8 V24 q12 10 24 0 V8 M30 6 V22" fill="none" stroke="#e0564b" stroke-width="4" stroke-linecap="round" />
          <circle cx="30" cy="40" r="11" fill="#5a1d1d" />
          <path d="M22 34 l5 4 M38 34 l-5 4" stroke="#ffb3a7" stroke-width="2" />
        </svg>
        <div>
          <div class="n">{whole(s.soulsLost)}</div>
          <div class="l">Souls Lost</div>
          <div class="temp" class:draining={totalSoulLoss > 0.05}>{soulLossLabel}</div>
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
    <div class="stat" title="Joining: +{fmt(st.growth, 2)}/s · Leaving: −{fmt(st.churn, 2)}/s">
      <div class="k">Congregation</div>
      <div class="v">{whole(s.congregation)} <span class="sub">/ {whole(st.capacity)}</span></div>
      <div class="sub" style:color={s.congregation < st.capacity && congNet < -0.005 ? 'var(--red)' : undefined}>
        {#if s.congregation >= st.capacity}
          {st.capacityCapped ? 'fire-code cap · upgrade church' : 'standing room only'}
        {:else}
          {congNet >= 0 ? '+' : ''}{fmt(congNet, 2)}/s{#if shrinkReason} · {shrinkReason}{/if}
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
      Heat {pct(s.heat)}{#if s.forcedCollapses > 0} <span class="strikes" class:final={s.forcedCollapses >= MAX_FORCED_STRIKES - 1} title="Heat-100 collapses before federal indictment">{s.forcedCollapses >= MAX_FORCED_STRIKES - 1 ? '⚠ FINAL' : `⚠ ${s.forcedCollapses}/${MAX_FORCED_STRIKES}`}</span>{/if}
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
  .church-right {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .audio-wrap {
    position: relative;
  }
  .mute {
    padding: 0 4px;
    border: 0;
    background: transparent;
    font-size: 0.85rem;
    line-height: 1;
    opacity: 0.75;
  }
  .mute:hover {
    opacity: 1;
  }
  .audio-pop {
    position: absolute;
    right: 0;
    top: calc(100% + 6px);
    width: 210px;
    z-index: 40;
    background: var(--panel-2);
    border: 1px solid var(--gold-dim);
    border-radius: 10px;
    padding: 10px 12px;
    box-shadow: 0 14px 32px rgba(0, 0, 0, 0.72);
    display: flex;
    flex-direction: column;
    gap: 8px;
    text-transform: none;
    letter-spacing: 0;
    font-family: var(--font);
    font-size: 0.8rem;
    color: var(--text);
  }
  .ap-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--gold);
  }
  .ap-mute {
    padding: 3px 8px;
    font-size: 0.7rem;
    border-radius: 6px;
  }
  .ap-vol {
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-size: 0.75rem;
    color: var(--muted);
  }
  .ap-vol input[type='range'] {
    width: 100%;
    accent-color: var(--gold);
  }
  .ap-chk {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    font-size: 0.8rem;
  }
  .ap-chk input {
    width: auto;
    margin: 0;
    accent-color: var(--gold);
  }
  .ap-buy {
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding-top: 4px;
    border-top: 1px solid var(--line);
    font-size: 0.74rem;
    color: var(--muted);
  }
  .ap-pills {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 4px;
  }
  .ap-pills button {
    padding: 4px 6px;
    font-size: 0.74rem;
    border-radius: 6px;
    border: 1px solid var(--line);
    background: var(--bg);
    color: var(--muted);
  }
  .ap-pills button.on {
    border-color: var(--gold-dim);
    color: var(--gold);
    background: rgba(227, 179, 65, 0.1);
  }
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
  .temp.draining {
    color: #e88a7f;
  }
  .compass {
    font-size: 0.65rem;
    color: var(--muted);
    margin-top: 2px;
  }
  .strikes {
    font-size: 0.62rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: #f0a45a;
    margin-left: 3px;
  }
  .strikes.final {
    color: #ff6a57;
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
