<script lang="ts">
  import { game, GRACE_BONUS, loadHall, MAX_CUT } from '../game/state.svelte';
  import { ENDINGS, ITEMS, ORATORY_TIERS, PERKS, RETIRE_YEAR } from '../game/content';
  import { money, whole } from '../game/format';

  const s = $derived(game.s);
  const st = $derived(game.stats);
  const worth = $derived(game.netWorth);

  const tiers = [
    [0, 'Studio over the laundromat', 'The radiator talks. You talk back.'],
    [20_000, 'Starter home', 'Two bedrooms. One is the "study." The study is where the treadmill lives.'],
    [150_000, 'Suburban colonial', 'A pool. A boat you do not use. Neighbors who have stopped asking what you do.'],
    [800_000, 'Gated estate', 'The gate has a guard. The guard has a Bible. He has not opened it.'],
    [4_000_000, 'The Compound', 'Three houses, a runway, a chapel that is a home theater. "For the ministry."'],
    [20_000_000, 'Undisclosed location', 'You are no longer sure which country you are in. Neither is the IRS.'],
  ] as const;
  const tier = $derived(tiers.filter((t) => worth >= t[0]).length - 1);
  const house = $derived(tiers[Math.max(0, tier)]);

  const toys = $derived(ITEMS.filter((i) => i.category === 'pastoral' && (s.owned[i.id] ?? 0) > 0));
  // Re-read when a life ends so the newest entry shows without a reload.
  const hall = $derived((s.ended, loadHall()));
  const endingTitle = (id: string) => ENDINGS.find((e) => e.id === id)?.title ?? id;

  let newName = $state('');
  const tierRow = $derived([...ORATORY_TIERS].reverse().find(([min]) => s.oratory >= min) ?? ORATORY_TIERS[0]);
  const tierName = $derived(tierRow[1]);
  const tierNote = $derived(tierRow[2]);
  const earnedGrace = $derived(Math.max(s.graceEarned, s.grace));
  const pendingGrace = $derived(Math.max(1, game.graceOnRepent()));
  const nextGraceMult = $derived(1 + (earnedGrace + pendingGrace) * GRACE_BONUS);
</script>

<section class="pastor">
  <div class="card house t{Math.max(0, tier)}">
    <svg viewBox="0 0 200 90" aria-hidden="true">
      <rect width="200" height="90" fill="transparent" />
      <!-- house scales with tier -->
      {#each Array(Math.min(3, Math.max(1, tier))) as _, i}
        {@const w = 50 + tier * 10}
        {@const x = 100 - w / 2 + (i - (Math.min(3, Math.max(1, tier)) - 1) / 2) * (w + 6)}
        <g transform="translate({x} {80 - 24 - tier * 4})">
          <rect width={w} height={24 + tier * 4} fill={tier >= 3 ? '#f0e6d2' : '#c9b48f'} />
          <polygon points="-4,0 {w / 2},{-14 - tier * 2} {w + 4},0" fill={tier >= 2 ? '#8a3b2b' : '#5a3b2b'} />
          {#each Array(Math.max(1, Math.floor(w / 16))) as _, j}
            <rect x={6 + j * 16} y="6" width="7" height="8" fill="#ffd27a" />
          {/each}
          <rect x={w / 2 - 4} y={24 + tier * 4 - 12} width="8" height="12" fill="#3a2414" />
        </g>
      {/each}
      {#if tier >= 2}<ellipse cx="160" cy="84" rx="22" ry="5" fill="#5fb0ff" opacity="0.7" />{/if}
      {#if tier >= 3}<rect x="0" y="86" width="200" height="4" fill="#444" /><rect x="94" y="70" width="2" height="16" fill="#888" /><rect x="104" y="70" width="2" height="16" fill="#888" />{/if}
      {#if tier >= 4}<rect x="10" y="78" width="60" height="3" fill="#777" /><text x="12" y="76" font-size="5" fill="#aaa">RWY 27</text>{/if}
      <rect y="86" width="200" height="4" fill="#2a3a1a" />
    </svg>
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
    <div class="truth">Fed, housed, counseled, bled, or buried. These numbers do not appear on the Jumbotron. St. Peter reads them twice.</div>
  </div>

  <div class="card">
    <div class="k">Oratory</div>
    <div class="v">{tierName} <span class="truth">· {Math.round(s.oratory)}%</span></div>
    <div class="truth">{tierNote} Practise at the pulpit and on Sundays; train with the night class, the coach, the prompter. Let the staff do all the talking and it rusts.</div>
    <div class="truth">Right now: word of mouth ×{st.oratoryMult.toFixed(2)} · {(st.oratoryPerSec - st.oratoryRust) * 60 >= 0 ? '+' : ''}{((st.oratoryPerSec - st.oratoryRust) * 60).toFixed(1)}%/yr net{#if s.oratory < 30} · people are quietly leaving because of the preaching{/if}.</div>
    {#if s.bestBoomTaps > 0 || s.taps > 0}
      <div class="truth">Records: {s.taps.toLocaleString()} preaches{#if s.bestCps > 0} · peak {s.bestCps}/s{/if}{#if s.bestBoomTaps > 0} · Soul Boom PB {s.bestBoomTaps} taps ({(s.bestBoomTaps / 20).toFixed(1)}/s, {whole(s.bestBoomSouls)} souls){/if}.</div>
    {/if}
  </div>

  <div class="card">
    <div class="k">Grace</div>
    <div class="cutrow">
      <div style="flex:1">
        <div class="v">{earnedGrace} Grace · ×{st.graceMult.toFixed(2)} income &amp; growth{#if earnedGrace > 0} <span class="truth">· {s.grace} to spend</span>{/if}</div>
        {#if game.canRepent}
          <div class="truth">Ask forgiveness now to claim <b>+{pendingGrace} Grace</b> (→ ×{nextGraceMult.toFixed(2)} income &amp; growth, plus {pendingGrace} to spend on permanent Spiritual Gifts).</div>
        {:else}
          <div class="truth">🔒 Reach a congregation of 50 to unlock Ask forgiveness (prestige).</div>
        {/if}
      </div>
      <button disabled={!game.canRepent} onclick={() => game.requestForgiveness()}>Ask forgiveness</button>
    </div>
    {#if earnedGrace > 0 || s.perks.length > 0}
      <div class="k" style="margin-top:10px">Spiritual Gifts · {s.grace} ✝ available</div>
      <div class="truth" style="margin-bottom:6px">Permanent — spending Grace here never reduces your ×{st.graceMult.toFixed(2)} bonus.</div>
      {#each PERKS as p (p.id)}
        {@const owned = s.perks.includes(p.id)}
        <div class="perk {p.side}" class:owned>
          <span class="picon">{p.icon}</span>
          <div style="flex:1">
            <div class="pname">{p.name}{#if owned} <small>✓</small>{/if}</div>
            <div class="truth">{owned ? p.truth : p.blurb}</div>
          </div>
          {#if !owned}
            <button disabled={!game.canBuyPerk(p)} onclick={() => game.buyPerk(p)} title={p.truth}>{p.cost} ✝</button>
          {/if}
        </div>
      {/each}
    {/if}
  </div>

  <div class="card">
    <div class="k">The Pastor's Cut</div>
    <div class="cutrow">
      <input type="range" min="0" max={MAX_CUT * 100} step="5" value={Math.round(s.cut * 100)} oninput={(e) => game.setCut(Number((e.target as HTMLInputElement).value) / 100)} />
      <b>{Math.round(s.cut * 100)}%</b>
    </div>
    <div class="truth">
      {#if s.cut === 0}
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
        <button onclick={() => confirm('Retire from the pulpit? This ends the run and brings the Reckoning.') && game.retire()}>Retire</button>
      </div>
    {:else}
      <div class="truth">🔒 Retirement opens in year {RETIRE_YEAR}. Until then, the pulpit is yours.</div>
    {/if}
  </div>

  {#if hall.length}
    <div class="card">
      <div class="k">Hall of Pastors</div>
      <ul class="hall">
        {#each hall.slice(0, 8) as h}
          <li>
            <b>{h.name}</b> of {h.church} — <i>{endingTitle(h.ending)}</i><br />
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
  .house svg {
    display: block;
    width: 100%;
    height: 110px;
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
</style>
