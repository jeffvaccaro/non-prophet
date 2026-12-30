<script lang="ts">
  import { game, MAX_FORCED_STRIKES } from '../game/state.svelte';
  import { BUY_SOUNDS, sound, type BuySoundId } from '../game/sound';
  import { cosmetics } from '../game/cosmetics.svelte';
  import { fmt, money, pct, whole } from '../game/format';
  import { copyText } from '../game/share';
  import { getNotifEnabled, isNative, setNotifEnabled } from '../game/native';
  import { tutorial } from '../game/tutorial.svelte';
  import { ui } from '../game/ui.svelte';
  import { VERSION_LABEL } from '../game/version';
  import { CHALLENGE_BY_ID } from '../game/challenges';

  type StatHelpKey = 'faith' | 'heat' | 'oratory' | 'lost';
  let statHelp = $state<StatHelpKey | null>(null);
  let barsEl = $state<HTMLElement | null>(null);

  const STAT_HELP: Record<StatHelpKey, { title: string; body: string; tone?: 'warn' }> = {
    faith: {
      title: '✨ Faith: Room Devotion',
      body: 'Boosts souls & keeps the crowd seated. Drop below 30% and souls start backsliding. Preach or hit sermons to refill.',
    },
    heat: {
      title: '🚨 Heat: Scandal Risk (Keep Low!)',
      body: 'Rises from flashy spending & greedy sermons. Hit 100% and a scandal hits! Cool it with Spend → Community or tapping PRESS on stage.',
      tone: 'warn',
    },
    oratory: {
      title: '🎤 Charisma: Stage Command',
      body: 'Improves Weekly Message odds & unlocks bigger venues. Preach personally or buy Staff → Training so it doesn’t rust.',
    },
    lost: {
      title: '🔱 Souls Lost',
      body: 'Lost to low Faith (<30%), Temptation, or scandals. Tap REBUKE on the Adversary or win Miracles to redeem them back.',
      tone: 'warn',
    },
  };

  function toggleStatHelp(key: StatHelpKey) {
    statHelp = statHelp === key ? null : key;
    if (key === 'heat') tutorial.ackHeat();
  }

  const heatCoachActive = $derived(
    tutorial.active &&
      tutorial.d.step === 3 &&
      !tutorial.d.heatAck &&
      game.heatUnlocked &&
      !game.s.modal &&
      !game.s.ended
  );

  let scrolledForHeat = false;
  $effect(() => {
    if (heatCoachActive && !scrolledForHeat) {
      scrolledForHeat = true;
      ui.jumpTo('stage');
    } else if (!heatCoachActive) {
      scrolledForHeat = false;
    }
  });

  let audioOpen = $state(false);
  let muted = $state(sound.prefs.muted);
  let volume = $state(Math.round(sound.prefs.volume * 100));
  let sfxClicks = $state(sound.prefs.clicks);
  let sfxOrgan = $state(sound.prefs.organ);
  let sfxCrowd = $state(sound.prefs.crowd);
  let sfxBells = $state(sound.prefs.bells);
  let notifOn = $state(getNotifEnabled());
  const nativeMobile = isNative();
  let buySound = $state<BuySoundId>(sound.prefs.buySound);
  let backupMsg = $state('');
  let importOpen = $state(false);
  let importText = $state('');

  let audioEl = $state<HTMLElement | null>(null);

  $effect(() => {
    if (game.s.modal && audioOpen) audioOpen = false;
    if (game.s.modal && statHelp) statHelp = null;
  });

  $effect(() => {
    if (!statHelp) return;
    const onDocDown = (e: PointerEvent) => {
      if (barsEl && !barsEl.contains(e.target as Node)) statHelp = null;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') statHelp = null;
    };
    document.addEventListener('pointerdown', onDocDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDocDown);
      window.removeEventListener('keydown', onKey);
    };
  });

  $effect(() => {
    if (!audioOpen) return;
    const onDocDown = (e: PointerEvent) => {
      if (audioEl && !audioEl.contains(e.target as Node)) audioOpen = false;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') audioOpen = false;
    };
    document.addEventListener('pointerdown', onDocDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDocDown);
      window.removeEventListener('keydown', onKey);
    };
  });

  async function copyBackup() {
    const code = game.exportSaveCode();
    const ok = await copyText(code);
    backupMsg = ok ? '✓ Backup copied to clipboard!' : '⚠️ Clipboard blocked. Try again.';
    setTimeout(() => (backupMsg = ''), 2500);
  }

  function applyImport() {
    const res = game.importSaveCode(importText);
    backupMsg = res.ok ? '✓ Save restored!' : `⚠️ ${res.msg}`;
    if (res.ok) {
      importText = '';
      importOpen = false;
      setTimeout(() => (backupMsg = ''), 2500);
    }
  }

  function syncAudio() {
    sound.setPrefs({ muted, volume: volume / 100, clicks: sfxClicks, organ: sfxOrgan, crowd: sfxCrowd, bells: sfxBells, buySound });
  }
  function pickBuySound(id: BuySoundId) {
    buySound = id;
    syncAudio();
    if (!muted) sound.buy(id);
  }
  const previewTones = ['sincere', 'fear', 'grift', 'show'] as const;
  let previewToneIdx = 0;
  function previewSermon(q: 'hit' | 'fine' | 'flop') {
    if (muted) return;
    const tone = previewTones[previewToneIdx++ % previewTones.length];
    sound.organ(game.s.buildingTier, q, tone, false);
  }
  function toggleMute() {
    muted = !muted;
    syncAudio();
    if (!muted) sound.preview();
  }

  const showAudioPreviews =
    import.meta.env.DEV || (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('dev'));

  const s = $derived(game.s);
  const st = $derived(game.stats);
  const activeChallenge = $derived(s.challenge && s.challenge !== 'standard' ? CHALLENGE_BY_ID[s.challenge] : null);
  const forkStroke = $derived(cosmetics.s.fork === 'gold' ? '#f6d57a' : cosmetics.s.fork === 'chrome' ? '#cfd8e6' : '#e0564b');
  const forkFace = $derived(cosmetics.s.fork === 'gold' ? '#614712' : cosmetics.s.fork === 'chrome' ? '#252932' : '#5a1d1d');
  const showEvil = $derived(s.soulsLost >= 1 || (game.spotlightUnlocked && s.temptation >= 5));
  const totalSoulLoss = $derived(st.soulDrain + st.backslidePerSec);
  const soulLossLabel = $derived.by(() => {
    if (st.backslidePerSec > 0.05 && st.soulDrain > 0.05) {
      return `low faith + Tempt ${pct(s.temptation)} · −${fmt(totalSoulLoss, 1)}/s`;
    }
    if (st.backslidePerSec > 0.05) {
      return `faith <30% · −${fmt(st.backslidePerSec, 1)}/s`;
    }
    return `Tempt ${pct(s.temptation)}${st.soulDrain > 0.05 ? ` · −${fmt(st.soulDrain, 1)}/s` : ''}`;
  });
  const congNet = $derived(st.growth - st.churn);
  const shrinkReason = $derived.by(() => {
    if (congNet >= -0.005) return '';
    if (s.faith < 45) return 'low faith';
    if (s.oratory < 20) return 'low charisma';
    if (s.buzz <= -2) return 'cold room';
    return 'need outreach';
  });
</script>

<header class="header" class:boom={st.booming}>
  <div class="church">
    <span>
      {s.churchName}{#if s.otherSide} <span class="other-pill">🔱 OTHER SIDE</span>{/if}{#if activeChallenge} <span class="challenge-pill" title={activeChallenge.rules}>{activeChallenge.badge}</span>{/if}
    </span>
    <span class="church-right">
      {#if cosmetics.has('keepsake-thankyou')}
        <button
          type="button"
          class="spd"
          class:fast={game.speed === 2}
          onclick={() => game.toggleFastSpeed()}
          title="Supporter perk: toggle 1× / 2× game speed"
        >
          {game.speed}×
        </button>
      {/if}
      <span class="age">Year {Math.floor(st.year)}{#if s.challenge === 'speedrun'}/20{/if}</span>
      <button
        type="button"
        class="pause-pill"
        class:paused={ui.paused}
        onclick={() => (ui.paused = !ui.paused)}
        aria-pressed={ui.paused}
        aria-label={ui.paused ? 'Resume game' : 'Pause to read'}
        title={ui.paused ? 'Resume game' : 'Pause game to read upgrades & mail'}
      >
        {ui.paused ? '▶ Paused' : '⏸ Pause'}
      </button>
      <button
        type="button"
        class="mute guide-btn"
        onclick={() => { audioOpen = false; tutorial.guideOpen = true; }}
        aria-label="How to play"
        title="How to play"
      >
        ?
      </button>
      <span class="audio-wrap" bind:this={audioEl}>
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
              <span>Organ &amp; sermon stingers</span>
            </label>
            <label class="ap-chk">
              <input type="checkbox" bind:checked={sfxCrowd} onchange={syncAudio} />
              <span>Crowd cheers, coughs &amp; crickets</span>
            </label>
            <label class="ap-chk">
              <input type="checkbox" bind:checked={sfxBells} onchange={syncAudio} />
              <span>Bells, coins &amp; pulpit cues</span>
            </label>
            <label class="ap-chk">
              <input type="checkbox" bind:checked={sfxClicks} onchange={syncAudio} />
              <span>Preach button clicks</span>
            </label>
            {#if nativeMobile}
              <label class="ap-chk">
                <input type="checkbox" bind:checked={notifOn} onchange={() => setNotifEnabled(notifOn)} />
                <span>Offline vault-full alerts</span>
              </label>
            {/if}
            <div class="ap-buy">
              <span>Money sound</span>
              <div class="ap-pills">
                {#each BUY_SOUNDS as opt}
                  <button type="button" class:on={buySound === opt.id} onclick={() => pickBuySound(opt.id)}>{opt.label}</button>
                {/each}
              </div>
            </div>
            {#if showAudioPreviews}
              <div class="ap-buy">
                <span>Preview sermon</span>
                <div class="ap-pills">
                  <button type="button" onclick={() => previewSermon('hit')}>✨ Hit</button>
                  <button type="button" onclick={() => previewSermon('fine')}>👍 Fine</button>
                  <button type="button" onclick={() => previewSermon('flop')}>🦗 Flop</button>
                </div>
              </div>
              <div class="ap-buy">
                <span>Preview music &amp; endings</span>
                <div class="ap-pills">
                  <button type="button" onclick={() => sound.tributeStinger(s.buildingTier)}>🤘 Tribute</button>
                  <button type="button" onclick={() => sound.patientZeroStinger(s.buildingTier)}>😇😈 Halo</button>
                </div>
                <div class="ap-pills">
                  <button type="button" onclick={() => sound.celestialEnding()}>✨ Choir</button>
                  <button type="button" onclick={() => sound.showbizEnding()}>🎺 Finale</button>
                </div>
              </div>
            {/if}
            <div class="ap-buy">
              <span>Save backup</span>
              <div class="ap-pills">
                <button type="button" onclick={copyBackup}>📋 Export</button>
                <button type="button" class:on={importOpen} onclick={() => (importOpen = !importOpen)}>📥 Import</button>
              </div>
              {#if importOpen}
                <div class="ap-imp">
                  <input bind:value={importText} placeholder="Paste NP1:… code" />
                  <button type="button" disabled={!importText.trim()} onclick={applyImport}>Restore</button>
                </div>
              {/if}
              {#if backupMsg}<div class="ap-msg">{backupMsg}</div>{/if}
            </div>
            <div class="ap-ver">Non-Prophet {VERSION_LABEL}</div>
          </div>
        {/if}
      </span>
    </span>
  </div>

  <div class="souls-row" class:split={showEvil}>
    <div class="souls">
      <svg class="halo skin-{cosmetics.s.halo}" viewBox="0 0 60 60" aria-hidden="true">
        {#if cosmetics.s.halo === 'crown'}
          <path d="M13 15 L18 6 L24 12 L30 4 L36 12 L42 6 L47 15 Z" fill="none" stroke="#ffd86b" stroke-width="2.4" stroke-linejoin="round" class="ring" />
        {:else if cosmetics.s.halo === 'neon'}
          <ellipse cx="30" cy="12" rx="19" ry="5.5" fill="none" stroke="#5ef2ff" stroke-width="3.4" class="ring neon" />
        {:else if cosmetics.s.halo === 'prism'}
          <ellipse cx="30" cy="12" rx="19" ry="5.5" fill="none" stroke="url(#prismHalo)" stroke-width="3.4" class="ring prism" />
          <defs>
            <linearGradient id="prismHalo" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#ff6b9d" />
              <stop offset="33%" stop-color="#ffd86b" />
              <stop offset="66%" stop-color="#6ef2b8" />
              <stop offset="100%" stop-color="#7aa2ff" />
            </linearGradient>
          </defs>
        {:else}
          <ellipse cx="30" cy="12" rx="18" ry="5" fill="none" stroke="#f6d57a" stroke-width="3" class="ring" />
        {/if}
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
      <button
        type="button"
        class="lost lost-btn"
        onclick={() => toggleStatHelp('lost')}
        title="Tap to see why souls are lost"
      >
        <svg class="fork skin-{cosmetics.s.fork}" viewBox="0 0 60 60" aria-hidden="true">
          <path d="M30 58 V22 M18 8 V24 q12 10 24 0 V8 M30 6 V22" fill="none" stroke={forkStroke} stroke-width="4" stroke-linecap="round" />
          <circle cx="30" cy="40" r="11" fill={forkFace} />
          <path d="M22 34 l5 4 M38 34 l-5 4" stroke="#ffb3a7" stroke-width="2" />
        </svg>
        <div>
          <div class="n">{whole(s.soulsLost)}</div>
          <div class="l">Souls Lost <span class="q-dot">ⓘ</span></div>
          <div class="temp" class:draining={totalSoulLoss > 0.05}>{soulLossLabel}</div>
        </div>
      </button>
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

  <div class="bars-wrap" bind:this={barsEl}>
    <div class="bars" class:one={!game.heatUnlocked} class:three={game.oratoryUnlocked}>
      <button
        type="button"
        class="bar faith bar-btn"
        class:active={statHelp === 'faith'}
        class:low={s.faith < 30}
        onclick={() => toggleStatHelp('faith')}
        aria-expanded={statHelp === 'faith'}
      >
        <span class="bar-lbl">✨ Faith {pct(s.faith)} <span class="q-dot">ⓘ</span></span>
        <div class="track"><div class="fill" style:width="{s.faith}%"></div></div>
      </button>
      {#if game.heatUnlocked}
        <button
          type="button"
          class="bar heat bar-btn"
          class:active={statHelp === 'heat'}
          class:hot={s.heat >= 70}
          class:coach-glow={heatCoachActive}
          onclick={() => toggleStatHelp('heat')}
          aria-expanded={statHelp === 'heat'}
        >
          <span class="bar-lbl">
            🚨 Heat {pct(s.heat)}{#if s.heat >= 70} <span class="heat-warn">⚠</span>{/if}{#if s.forcedCollapses > 0} <span class="strikes" class:final={s.forcedCollapses >= MAX_FORCED_STRIKES - 1} title="Heat-100 collapses before federal indictment">{s.forcedCollapses >= MAX_FORCED_STRIKES - 1 ? 'FINAL' : `${s.forcedCollapses}/${MAX_FORCED_STRIKES}`}</span>{/if}
            <span class="q-dot">ⓘ</span>
          </span>
          <div class="track"><div class="fill" style:width="{s.heat}%"></div></div>
        </button>
      {/if}
      {#if game.oratoryUnlocked}
        <button
          type="button"
          class="bar oratory bar-btn"
          class:active={statHelp === 'oratory'}
          onclick={() => toggleStatHelp('oratory')}
          aria-expanded={statHelp === 'oratory'}
        >
          <span class="bar-lbl">🎤 Charisma {pct(s.oratory)} <span class="q-dot">ⓘ</span></span>
          <div class="track"><div class="fill" style:width="{s.oratory}%"></div></div>
        </button>
      {/if}
    </div>

    {#if statHelp}
      {@const info = STAT_HELP[statHelp]}
      <div class="stat-pop" class:warn={info.tone === 'warn'} role="status">
        <div>
          <b>{info.title}</b>
          <span>{info.body}</span>
        </div>
        <button type="button" class="sp-x" onclick={() => (statHelp = null)} aria-label="Close">✕</button>
      </div>
    {:else if heatCoachActive}
      <div class="stat-pop warn coach-pop" role="status">
        <div>
          <div class="cp-badge">🚨 NEW STAT · TOUR 3/7</div>
          <b>👆 Watch 🚨 Heat: That's Scandal Risk!</b>
          <span>Keep it under <b>100%</b> or a scandal hits! Cool it with <b>Spend → Ministry</b> or tapping <b>PRESS</b> on stage.</span>
        </div>
        <div class="cp-acts">
          <button type="button" class="cp-ok" onclick={() => tutorial.ackHeat()}>Got it!</button>
          <button type="button" class="cp-skip" onclick={() => tutorial.skipAll()}>Skip</button>
        </div>
      </div>
    {/if}
  </div>

  {#if ui.paused && !s.modal && !s.ended}
    <div class="paused-strip" role="status">
      <span>⏸ <b>PAUSED</b> · Take your time reading</span>
      <button type="button" onclick={() => (ui.paused = false)}>▶ Resume</button>
    </div>
  {/if}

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
  .spd {
    padding: 1px 6px;
    font-size: 0.68rem;
    font-weight: 700;
    border-radius: 5px;
    border: 1px solid var(--line);
    background: var(--panel-2);
    color: var(--muted);
    letter-spacing: 0.04em;
  }
  .spd.fast {
    border-color: var(--gold);
    color: #1a1206;
    background: var(--gold);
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
    z-index: 20;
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
  .ap-imp {
    display: flex;
    gap: 4px;
    margin-top: 2px;
  }
  .ap-imp input {
    flex: 1;
    min-width: 0;
    padding: 4px 6px;
    font: inherit;
    font-size: 0.7rem;
    border-radius: 5px;
    border: 1px solid var(--line);
    background: var(--bg);
    color: var(--text);
  }
  .ap-imp button {
    padding: 4px 7px;
    font-size: 0.7rem;
    border-radius: 5px;
  }
  .ap-msg {
    font-size: 0.68rem;
    color: var(--gold);
  }
  .ap-ver {
    padding-top: 5px;
    border-top: 1px solid var(--line);
    font-size: 0.66rem;
    color: var(--muted);
    text-align: center;
    letter-spacing: 0.04em;
    opacity: 0.85;
  }
  .souls-row {
    display: flex;
    flex-wrap: nowrap;
    justify-content: center;
    align-items: center;
    gap: 10px;
    margin: 4px 0 4px;
  }
  .souls-row.split {
    justify-content: space-between;
  }
  .souls,
  .lost {
    display: flex;
    align-items: center;
    gap: 8px;
    text-align: left;
    margin: 0;
    min-width: 0;
  }
  .souls-row.split .souls {
    flex: 1 1 auto;
  }
  .souls-row.split .lost {
    flex: 0 1 auto;
    padding-left: 10px;
    border-left: 1px solid var(--line);
  }
  .souls-row.split .souls > div,
  .souls-row.split .lost > div {
    min-width: 0;
  }
  .souls-row.split .souls .n {
    font-size: clamp(1.5rem, 6.2vw, 2.05rem);
    line-height: 1;
    padding-top: 0;
  }
  .souls-row.split .souls .l {
    margin-top: 2px;
    font-size: 0.62rem;
    letter-spacing: 0.14em;
    white-space: nowrap;
  }
  .lost .n {
    padding-top: 0;
  }
  .lost .l {
    margin-top: 2px;
    white-space: nowrap;
  }
  .halo,
  .fork {
    width: 36px;
    height: 36px;
    flex: none;
  }
  .souls-row.split .halo,
  .souls-row.split .fork {
    width: 32px;
    height: 32px;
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
    font-size: clamp(1.2rem, 4.8vw, 1.45rem);
    color: var(--red);
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  .lost .l {
    font-size: 0.58rem;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: #a3524a;
  }
  .temp {
    font-size: 0.62rem;
    color: var(--muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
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
  .other-pill {
    display: inline-block;
    font-size: 0.58rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: #ffd0c7;
    background: rgba(168, 34, 34, 0.45);
    border: 1px solid rgba(224, 86, 75, 0.65);
    border-radius: 4px;
    padding: 1px 5px;
    margin-left: 5px;
    vertical-align: middle;
  }
  .ring.neon {
    filter: drop-shadow(0 0 7px #5ef2ff);
  }
  .ring.prism {
    filter: drop-shadow(0 0 7px #ff8fd2);
  }
  .fork.skin-gold {
    filter: drop-shadow(0 0 5px rgba(246, 213, 122, 0.7));
  }
  .fork.skin-chrome {
    filter: drop-shadow(0 0 4px rgba(190, 210, 240, 0.55));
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
  .guide-btn {
    font-weight: 800;
    font-size: 0.78rem;
    min-width: 24px;
    padding: 2px 6px;
    border-radius: 999px;
    border: 1px solid rgba(227, 179, 65, 0.4);
    color: var(--gold);
    background: rgba(227, 179, 65, 0.08);
  }
  .lost-btn {
    background: transparent;
    border: 0;
    padding: 0;
    color: inherit;
    font: inherit;
    cursor: pointer;
    text-align: left;
  }
  .bars-wrap {
    position: relative;
  }
  .bar-btn {
    min-width: 0;
    width: 100%;
    background: transparent;
    border: 1px solid transparent;
    border-radius: 7px;
    padding: 3px 2px;
    margin: 0;
    color: var(--muted);
    font-family: inherit;
    font-size: 0.62rem;
    font-weight: 600;
    letter-spacing: 0.015em;
    text-transform: uppercase;
    text-align: left;
    cursor: pointer;
    overflow: hidden;
    transition: background 0.15s, border-color 0.15s;
  }
  .bar-btn:hover,
  .bar-btn.active {
    background: rgba(255, 255, 255, 0.05);
    border-color: rgba(227, 179, 65, 0.35);
  }
  .bar-btn.coach-glow {
    background: rgba(224, 86, 75, 0.14);
    border-color: rgba(255, 160, 120, 0.85);
    animation: barCoachPulse 1.4s ease-in-out infinite;
  }
  @keyframes barCoachPulse {
    0%, 100% { box-shadow: 0 0 0 0 rgba(255, 130, 100, 0.45); }
    50% { box-shadow: 0 0 12px 2px rgba(255, 130, 100, 0.65); }
  }
  .bar-lbl {
    display: flex;
    align-items: center;
    gap: 2px;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .q-dot {
    font-size: 0.58rem;
    opacity: 0.45;
    margin-left: auto;
    flex: none;
  }
  .cp-badge {
    display: inline-block;
    font-size: 0.58rem;
    font-weight: 800;
    letter-spacing: 0.09em;
    color: #1a1008;
    background: #ffd166;
    padding: 1px 6px;
    border-radius: 4px;
    margin-bottom: 4px;
  }
  .heat-warn {
    font-size: 0.56rem;
    font-weight: 800;
    color: #fff;
    background: #c93328;
    border-radius: 4px;
    padding: 0 4px;
    letter-spacing: 0.03em;
    animation: warnBlink 1.1s ease-in-out infinite;
  }
  @keyframes warnBlink {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.55; }
  }
  .bar-btn.low .bar-lbl {
    color: #ff9c8e;
  }
  .stat-pop {
    margin-top: 7px;
    padding: 8px 10px;
    border-radius: 9px;
    background: rgba(26, 21, 16, 0.96);
    border: 1px solid rgba(227, 179, 65, 0.45);
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
    font-size: 0.72rem;
    line-height: 1.35;
    color: #e6dac8;
    text-align: left;
  }
  .stat-pop.warn {
    background: rgba(44, 15, 14, 0.96);
    border-color: rgba(235, 105, 90, 0.65);
  }
  .stat-pop b {
    display: block;
    font-size: 0.75rem;
    color: #fae094;
    margin-bottom: 2px;
  }
  .stat-pop.warn b {
    color: #ffb8ad;
  }
  .sp-x {
    background: transparent;
    border: 0;
    color: var(--muted);
    font-size: 0.8rem;
    padding: 2px 4px;
    cursor: pointer;
    flex: none;
  }
  .cp-acts {
    display: flex;
    flex-direction: column;
    gap: 4px;
    flex: none;
  }
  .cp-ok {
    background: linear-gradient(180deg, #e8bf59, #c49328);
    border: 0;
    color: #1a1207;
    font-weight: 800;
    font-size: 0.68rem;
    padding: 4px 10px;
    border-radius: 6px;
    cursor: pointer;
    white-space: nowrap;
  }
  .cp-skip {
    background: transparent;
    border: 0;
    color: var(--muted);
    font-size: 0.62rem;
    padding: 2px;
    cursor: pointer;
    text-decoration: underline;
  }
  .challenge-pill {
    display: inline-block;
    margin-left: 4px;
    padding: 1px 6px;
    border-radius: 999px;
    font-size: 0.58rem;
    font-weight: 800;
    letter-spacing: 0.06em;
    vertical-align: middle;
    color: #ffe8a6;
    background: rgba(227, 179, 65, 0.16);
    border: 1px solid rgba(246, 213, 122, 0.55);
  }
  .pause-pill {
    padding: 2px 7px;
    border-radius: 999px;
    font-size: 0.64rem;
    font-weight: 700;
    letter-spacing: 0.03em;
    border: 1px solid var(--line);
    background: rgba(255, 255, 255, 0.05);
    color: var(--muted);
    white-space: nowrap;
    cursor: pointer;
  }
  .pause-pill:hover {
    border-color: var(--gold-dim);
    color: var(--text);
  }
  .pause-pill.paused {
    background: linear-gradient(180deg, #f3ca60, #c89427);
    border-color: #ffe8a6;
    color: #1a1106;
    font-weight: 800;
  }
  .paused-strip {
    margin-top: 6px;
    padding: 5px 10px;
    border-radius: 8px;
    background: rgba(227, 179, 65, 0.16);
    border: 1px solid rgba(246, 213, 122, 0.65);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 0.72rem;
    color: #fff1c7;
  }
  .paused-strip b {
    color: #ffe285;
    letter-spacing: 0.06em;
  }
  .paused-strip button {
    padding: 3px 10px;
    border-radius: 999px;
    border: 0;
    background: linear-gradient(180deg, #f3ca60, #c89427);
    color: #1a1106;
    font-size: 0.68rem;
    font-weight: 800;
    white-space: nowrap;
  }
</style>
