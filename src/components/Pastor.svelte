<script lang="ts">
  import { game, GRACE_BONUS, loadHall, MAX_CUT } from '../game/state.svelte';
  import { ENDINGS, ITEMS, ORATORY_TIERS, PERKS } from '../game/content';
  import { CHALLENGE_BY_ID, CHALLENGES } from '../game/challenges';
  import { buildShareText } from '../game/leaderboard';
  import { ui } from '../game/ui.svelte';
  import { devil } from '../game/devil.svelte';
  import { money, whole } from '../game/format';
  import { shareOrCopy } from '../game/share';
  import TrophyShelf from './TrophyShelf.svelte';

  const s = $derived(game.s);
  const st = $derived(game.stats);
  const worth = $derived(game.netWorth);

  const tiers = [
    [0, 'Studio over the laundromat', 'The radiator talks. You talk back.'],
    [20_000, 'Starter home', 'Two bedrooms. One is the "study." The study is where the treadmill lives.'],
    [150_000, 'Suburban colonial', 'A pool. A boat you do not use. Neighbors who have stopped asking what you do.'],
    [800_000, 'Gated estate', 'The gate has a guard. The guard has a copy of your hardcover book. He has not opened it.'],
    [4_000_000, 'The Compound', 'Three houses, a runway, a chapel that is a home theater. "For the ministry."'],
    [20_000_000, 'Undisclosed location', 'You are no longer sure which country you are in. Neither is the IRS.'],
  ] as const;
  const tier = $derived(Math.max(0, tiers.filter((t) => worth >= t[0]).length - 1));
  const house = $derived(tiers[tier]);
  const artBase = `${import.meta.env.BASE_URL}art/`;
  const homeArt: Record<number, string> = {
    0: `${artBase}home0.jpg`,
    1: `${artBase}home1.jpg`,
    2: `${artBase}home2.jpg`,
    3: `${artBase}home3.jpg`,
    4: `${artBase}home4.jpg`,
    5: `${artBase}home5.jpg`,
  };

  const toys = $derived(ITEMS.filter((i) => i.category === 'pastoral' && (s.owned[i.id] ?? 0) > 0));
  // Re-read when a life ends so the newest entry shows without a reload.
  const hall = $derived((s.ended, loadHall()));
  const endingTitle = (id: string) => ENDINGS.find((e) => e.id === id)?.title ?? id;
  const isLossEnding = (id: string) => Boolean(ENDINGS.find((e) => e.id === id)?.loss);

  let newName = $state('');
  let copiedAt = $state<number | null>(null);
  async function shareHall(h: (typeof hall)[number]) {
    const txt = buildShareText(h);
    const res = await shareOrCopy(txt, 'Non-Prophet');
    if (res !== 'failed') {
      copiedAt = h.at;
      setTimeout(() => {
        if (copiedAt === h.at) copiedAt = null;
      }, 1800);
    }
  }
  const tierRow = $derived([...ORATORY_TIERS].reverse().find(([min]) => s.oratory >= min) ?? ORATORY_TIERS[0]);
  const tierName = $derived(tierRow[1]);
  const tierNote = $derived(tierRow[2]);
  const earnedGrace = $derived(Math.max(s.graceEarned, s.grace));
  const pendingGrace = $derived(Math.max(1, game.graceOnRepent()));
  const nextGraceMult = $derived(1 + (earnedGrace + pendingGrace) * GRACE_BONUS);
</script>

<section class="pastor">
  <div class="card house t{tier}">
    <img class="house-img" src={homeArt[tier]} alt={house[1]} />
    <div class="house-text">
      <div class="k">Residence</div>
      <div class="v">{house[1]}</div>
      <div class="truth">{house[2]}</div>
    </div>
  </div>

  <div class="grid">
    <div class="card">
      <div class="k">Personal net worth</div>
      <div class="v big">{money(worth)}</div>
      <div class="truth">{money(s.personal)} banked · {money(worth - s.personal)} in toys</div>
    </div>
    <div class="card">
      <div class="k">{game.displayName}</div>
      <div class="v">Year {Math.floor(st.year)}</div>
      <div class="truth">{s.pastNames.length + 1} church{s.pastNames.length ? 'es' : ''} · {s.scandals} scandal{s.scandals === 1 ? '' : 's'}</div>
    </div>
  </div>

  <div class="card real">
    <div class="k">The real count</div>
    <div class="grid2">
      <div>
        <div class="v big green">{Math.floor(s.lives).toLocaleString()}</div>
        <div class="truth">{Math.floor(s.lives) === 1 ? 'life' : 'lives'} actually changed{#if st.livesPerSec > 0} · +{(st.livesPerSec * 60).toFixed(1)}/yr{/if}</div>
      </div>
      <div>
        <div class="v big red">{Math.floor(s.harmed).toLocaleString()}</div>
        <div class="truth">{Math.floor(s.harmed) === 1 ? 'person' : 'people'} actually harmed{#if st.harmPerSec > 0} · +{(st.harmPerSec * 60).toFixed(1)}/yr{/if}</div>
      </div>
    </div>
    <div class="truth">Fed, housed, counseled, bled, or buried. These numbers do not appear on the Jumbotron. The Gatekeeper reads them twice.</div>
  </div>

  <TrophyShelf />

  <div class="card">
    <div class="k">Charisma</div>
    <div class="v">{tierName} <span class="truth">· {Math.round(s.oratory)}%</span></div>
    <div class="truth">{tierNote} Preach, deliver messages, or train with the night class, coach &amp; prompter. Let staff do all the talking and it rusts.</div>
    <div class="truth">Right now: word of mouth ×{st.oratoryMult.toFixed(2)} · {(st.oratoryPerSec - st.oratoryRust) * 60 >= 0 ? '+' : ''}{((st.oratoryPerSec - st.oratoryRust) * 60).toFixed(1)}%/yr net{#if s.oratory < 20} · people are quietly leaving because of the preaching{/if}.</div>
    {#if s.bestBoomTaps > 0 || s.taps > 0}
      <div class="truth">Records: {s.taps.toLocaleString()} preaches{#if s.bestCps > 0} · peak {s.bestCps}/s{/if}{#if s.bestBoomTaps > 0} · Best Soul Boom: {s.bestBoomTaps} clicks ({(s.bestBoomTaps / game.boomDuration).toFixed(1)}/s, {whole(s.bestBoomSouls)} souls){/if}.</div>
    {/if}
  </div>

  <div class="card">
    <div class="k">Grace</div>
    <div class="cutrow">
      <div style="flex:1">
        <div class="v">{earnedGrace} Grace · ×{st.graceMult.toFixed(2)} income &amp; growth{#if earnedGrace > 0} <span class="truth">· {s.grace} to spend</span>{/if}</div>
        {#if game.canRepent}
          <div class="truth">Rebrand now for <b>+{pendingGrace} Grace</b> (→ ×{nextGraceMult.toFixed(2)} income &amp; growth, faster Charisma, <b>50% off</b> venues you've already reached, plus {pendingGrace} to spend on permanent Spiritual Gifts).</div>
        {:else}
          <div class="truth">🔒 Reach a congregation of 50 to unlock Ask forgiveness (prestige).</div>
        {/if}
      </div>
      <button disabled={!game.canRepent} onclick={() => game.requestForgiveness()}>Ask forgiveness</button>
    </div>
    {#if earnedGrace > 0 || s.perks.length > 0}
      <div class="k" style="margin-top:10px">Spiritual Gifts · {s.grace} ✦ available</div>
      <div class="truth" style="margin-bottom:6px">Permanent: spending Grace here never reduces your ×{st.graceMult.toFixed(2)} bonus.</div>
      {#each PERKS as p (p.id)}
        {@const owned = s.perks.includes(p.id)}
        <div class="perk {p.side}" class:owned>
          <span class="picon">{p.icon}</span>
          <div style="flex:1">
            <div class="pname">{p.name}{#if owned} <small>✓</small>{/if}</div>
            <div class="truth">{owned ? p.truth : p.blurb}</div>
          </div>
          {#if !owned}
            <button disabled={!game.canBuyPerk(p)} onclick={() => game.buyPerk(p)} title={p.truth}>{p.cost} ✦</button>
          {/if}
        </div>
      {/each}
    {/if}
  </div>

  <div class="card">
    <div class="k">The Pastor's Cut</div>
    <div class="cutrow">
      <input
        type="range"
        min="0"
        max={MAX_CUT * 100}
        step="5"
        disabled={s.challenge === 'poverty'}
        value={Math.round(s.cut * 100)}
        oninput={(e) => game.setCut(Number((e.target as HTMLInputElement).value) / 100)}
      />
      <b>{Math.round(s.cut * 100)}%</b>
    </div>
    <div class="truth">
      {#if s.challenge === 'poverty'}
        🕊️ Vow of Poverty active: locked at 0% for this career. Your accountant has stopped calling.
      {:else if s.cut === 0}
        Every dollar stays in the church. Your accountant finds this confusing.
      {:else}
        {money(st.cutPerSec)}/s to a "housing allowance." Nobody checks. Someone will.
      {/if}
    </div>
  </div>

  {#if toys.length}
    <div class="card">
      <div class="k">Possessions</div>
      <div class="toys">
        {#each toys as t}
          <span title={t.truth}>{t.icon} {t.name}{#if s.owned[t.id] > 1} ×{s.owned[t.id]}{/if}</span>
        {/each}
      </div>
    </div>
  {/if}

  <div class="card">
    <div class="k">The sign out front</div>
    {#if game.canRename}
      <div class="cutrow">
        <input class="rename" placeholder={s.churchName} bind:value={newName} maxlength="40" />
        <button onclick={() => { game.renameChurch(newName); newName = ''; }} disabled={!newName.trim()}>Rename</button>
      </div>
      <div class="truth">New name, same parking lot.</div>
    {:else}
      <div class="truth">🔒 Reach a congregation of 100 to choose your own name.</div>
    {/if}
  </div>

  <div class="card">
    <div class="k">The next season</div>
    {#if game.canRetire}
      <div class="cutrow">
        <div class="truth" style="flex:1">You've put in the years. You can hand it off whenever you're ready and find out what it added up to.</div>
        <button onclick={() => game.requestRetire()}>Retire</button>
      </div>
    {:else}
      <div class="truth">🔒 Retirement opens in year {game.retireYear}. Until then, the pulpit is yours.</div>
    {/if}
  </div>

  <div class="card chal-card">
    <div class="k">New Game+ · Challenge Modes</div>
    {#if !game.challengesUnlocked}
      <div class="truth" style="margin-bottom:6px">🔒 Finish any career once to unlock Challenge Modes (your Spiritual Gifts &amp; Trophy Shelf carry over).</div>
    {:else}
      <div class="truth" style="margin-bottom:6px">Start a fresh Year 1 career with special rules while keeping your Spiritual Gifts &amp; Trophy Shelf.</div>
    {/if}
    <div class="chal-list">
      {#each CHALLENGES.filter((c) => c.id !== 'standard' || (s.challenge && s.challenge !== 'standard')) as c (c.id)}
        {@const isCurrent = (s.challenge ?? 'standard') === c.id}
        <div class="chal-row" class:active={isCurrent}>
          <span class="chal-ico">{c.icon}</span>
          <div class="chal-body">
            <div class="chal-name">{c.name}{#if isCurrent} <small>ACTIVE</small>{/if}</div>
            <div class="truth">{c.rules}</div>
          </div>
          {#if game.challengesUnlocked && !isCurrent}
            <button onclick={() => game.requestChallengeStart(c.id)}>Start</button>
          {/if}
        </div>
      {/each}
    </div>
  </div>

  <div class="card other-card">
    <div class="k">New Game+ · Devil Mode (The Other Side)</div>
    {#if game.otherSideUnlocked}
      <div class="cutrow">
        <div class="truth" style="flex:1">
          🔱 Unlocked! Put on the very good suit, pick a #1 pastor from the live leaderboard, and corrupt their church in a 10-year contract.
          <i>(Your Pastor save stays paused and safe.)</i>
        </div>
        <button class="crimson" onclick={() => (ui.devilPickerOpen = true)}>
          {devil.s.target && !devil.s.ended ? 'Resume / Pick Mark' : 'Play Devil Mode'}
        </button>
      </div>
    {:else}
      <div class="truth">🔒 Finish a life as <b>The Fraud</b>, <b>The Indictment</b>, or <b>Hostile Takeover</b> (or unlock the <b>24K Gold Pitchfork</b> in Blessings) to play as the Adversary.</div>
    {/if}
  </div>

    {#if hall.length}
    <div class="card">
      <div class="k">Hall of Pastors</div>
      <ul class="hall">
        {#each hall.slice(0, 8) as h}
          <li>
            <b>{h.name}</b>{#if h.blessed} ✨{/if}{#if h.otherSide} 🔱{/if}{#if h.challenge && h.challenge !== 'standard'} <span class="chal-tag">{CHALLENGE_BY_ID[h.challenge].icon} {CHALLENGE_BY_ID[h.challenge].short}</span>{/if} of {h.church} · <i class:loss-end={isLossEnding(h.ending)}>{endingTitle(h.ending)}</i>{#if isLossEnding(h.ending)} <span class="loss-tag">DEFEATED</span>{/if}
            <button class="share-hall" onclick={() => shareHall(h)}>{copiedAt === h.at ? 'Copied!' : 'Share'}</button><br />
            <small>{whole(h.souls)} "saved" · {(h.lives ?? 0).toLocaleString()} lives changed · {(h.harmed ?? 0).toLocaleString()} harmed · {money(h.personal)} kept · {h.years} yrs</small>
          </li>
        {/each}
      </ul>
    </div>
  {/if}
</section>

<style>
  .pastor {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .card {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: 10px 12px;
  }
  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .k {
    font-size: 0.65rem;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--muted);
  }
  .v {
    font-size: 1.05rem;
  }
  .v.big {
    font-size: 1.5rem;
    color: var(--gold);
  }
  .truth {
    font-size: 0.75rem;
    color: var(--muted);
    font-style: italic;
    margin-top: 2px;
  }
  .house {
    padding: 0;
    overflow: hidden;
    background: linear-gradient(180deg, #2a2138, #1f1a16);
  }
  .house-img,
  .house-svg {
    display: block;
    width: 100%;
    aspect-ratio: 16 / 9;
    max-height: 185px;
    object-fit: cover;
  }
  .house-text {
    padding: 8px 12px 10px;
  }
  .cutrow {
    display: flex;
    gap: 10px;
    align-items: center;
    margin: 6px 0 2px;
  }
  .cutrow input[type='range'] {
    flex: 1;
    accent-color: var(--heat);
  }
  .cutrow .rename {
    flex: 1;
    min-width: 0;
    font: inherit;
    padding: 8px 10px;
    border-radius: 8px;
    border: 1px solid var(--line);
    background: var(--bg);
    color: var(--text);
  }
  .toys {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 6px;
  }
  .toys span {
    background: var(--panel-2);
    border: 1px solid var(--line);
    border-radius: 999px;
    padding: 4px 10px;
    font-size: 0.8rem;
  }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 4px 0 6px; }
  .green { color: var(--green); }
  .red { color: var(--heat); }
  .card.real { border-color: #3f4a3a; }
  .perk { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-top: 1px solid var(--line); }
  .perk .picon { font-size: 1.3rem; width: 28px; text-align: center; }
  .perk .pname { font-size: 0.95rem; }
  .perk.good .pname { color: var(--green); }
  .perk.evil .pname { color: var(--heat); }
  .perk.owned { opacity: 0.75; }
  .perk button { min-width: 48px; }
  .hall {
    list-style: none;
    margin: 6px 0 0;
    padding: 0;
  }
  .hall li {
    padding: 6px 0;
    border-top: 1px solid var(--line);
    font-size: 0.85rem;
  }
  .hall small {
    color: var(--muted);
  }
  .hall i.loss-end {
    color: var(--red);
  }
  .loss-tag {
    display: inline-block;
    font-size: 0.62rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: #fff;
    background: #8f2424;
    border-radius: 4px;
    padding: 1px 5px;
    margin-left: 4px;
    vertical-align: middle;
  }
  .other-card {
    border-color: rgba(224, 86, 75, 0.35);
  }
  .crimson {
    background: #7c1f1f;
    border-color: #c9473d;
    color: #fff;
  }
  .share-hall {
    padding: 2px 6px;
    font-size: 0.66rem;
    border-radius: 5px;
    margin-left: 6px;
    vertical-align: middle;
  }
  .chal-card {
    border-color: rgba(227, 179, 65, 0.35);
  }
  .chal-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .chal-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 7px 8px;
    border-radius: 8px;
    background: var(--bg);
    border: 1px solid var(--line);
  }
  .chal-row.active {
    border-color: var(--gold);
    background: rgba(227, 179, 65, 0.1);
  }
  .chal-ico {
    font-size: 1.15rem;
    flex: none;
  }
  .chal-body {
    flex: 1;
    min-width: 0;
  }
  .chal-name {
    font-size: 0.84rem;
    font-weight: 700;
    color: var(--text);
  }
  .chal-name small {
    margin-left: 4px;
    font-size: 0.6rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    color: #1a1106;
    background: var(--gold);
    padding: 1px 5px;
    border-radius: 4px;
    vertical-align: middle;
  }
  .chal-tag {
    display: inline-block;
    font-size: 0.62rem;
    font-weight: 700;
    color: #ffe8a6;
    background: rgba(227, 179, 65, 0.14);
    border: 1px solid rgba(246, 213, 122, 0.4);
    border-radius: 4px;
    padding: 0 4px;
    margin-left: 3px;
    vertical-align: middle;
  }
</style>
