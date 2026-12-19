<script lang="ts">
  import { ENDINGS } from '../game/content';
  import { devil } from '../game/devil.svelte';
  import { archetypeMeta, FALLBACK_MARKS, targetFromBoardRow, type DevilTarget } from '../game/devilContent';
  import { whole } from '../game/format';
  import { fetchLeaderboard, getRaidCooldownLeft } from '../game/leaderboard';
  import { ui } from '../game/ui.svelte';

  let marks = $state<DevilTarget[]>([]);
  let loading = $state(false);
  let remote = $state(false);
  let loadSeq = 0;

  // Lazy-load fresh leaderboard marks only when the picker actually opens (zero unnecessary startup queries).
  $effect(() => {
    if (!ui.devilPickerOpen) return;
    const seq = ++loadSeq;
    loading = true;
    void Promise.all([
      fetchLeaderboard('saved', 'alltime'),
      fetchLeaderboard('realdeals', 'alltime'),
    ]).then(([saved, real]) => {
      if (seq !== loadSeq) return;
      remote = saved.remote || real.remote;

      const seen = new Set<string>();
      const list: DevilTarget[] = [];
      for (const r of [...saved.rows, ...real.rows]) {
        if (r.otherSide) continue;
        const key = `${r.name.toLowerCase()}|${r.church.toLowerCase()}`;
        if (seen.has(key)) continue;
        seen.add(key);
        list.push(targetFromBoardRow(r));
        if (list.length >= 8) break;
      }
      for (const fb of FALLBACK_MARKS) {
        if (list.length >= 6) break;
        const key = `${fb.name.toLowerCase()}|${fb.church.toLowerCase()}`;
        if (!seen.has(key)) {
          seen.add(key);
          list.push(fb);
        }
      }
      marks = list;
      loading = false;
    });
  });

  function pickMark(t: DevilTarget) {
    ui.devilPickerOpen = false;
    ui.devilActive = true;
    devil.startContract(t);
    window.scrollTo({ top: 0 });
  }

  function resumeCurrent() {
    ui.devilPickerOpen = false;
    ui.devilActive = true;
    devil.resume();
    window.scrollTo({ top: 0 });
  }

  function close() {
    ui.devilPickerOpen = false;
  }

  const endingName = (id: string) => ENDINGS.find((e) => e.id === id)?.title ?? id;
</script>

{#if ui.devilPickerOpen}
  <div class="backdrop" role="dialog" aria-modal="true" aria-label="Choose your mark">
    <div class="modal devil-pick">
      <div class="kicker">🔱 The Other Side · Play as the Adversary</div>
      <h2>Choose Your Mark.</h2>
      <p class="intro">
        Put on the very good suit and lean on their fence. You have a <b>2:00 timed heist</b> to push their
        <b>Temptation</b> or <b>Heat</b> to 100% — or claim <b>25%+</b> of their souls to <b>🔱 Haunt their church on the Leaderboard for 24h!</b>
        <i>(Your main Pastor save stays paused and untouched.)</i>
      </p>

      {#if devil.s.target && !devil.s.ended}
        <div class="resume-bar">
          <div>
            <b>Active Heist:</b> {devil.s.target.name} ({devil.s.target.church})<br />
            <small>⏱ {Math.floor(devil.stats.timeLeft / 60)}:{String(Math.floor(devil.stats.timeLeft % 60)).padStart(2, '0')} left · {whole(devil.s.soulsClaimed)} souls claimed</small>
          </div>
          <button class="primary" onclick={resumeCurrent}>Resume</button>
        </div>
      {/if}

      <div class="subhead">
        <span>{remote ? '🌐 Live Leaderboard Marks' : '🏛️ Available Marks'}</span>
        <small>Pick a church for a 2-minute Devil Heist</small>
      </div>

      {#if loading}
        <div class="loading">Scanning the leaderboard for vulnerable megachurches…</div>
      {:else}
        <div class="mark-list">
          {#each marks as m, i (m.id)}
            {@const arch = archetypeMeta(m.archetype)}
            {@const cdLeft = m.fromBoard ? getRaidCooldownLeft(m.id) : 0}
            <button class="mark-row" class:top={i === 0} disabled={cdLeft > 0} onclick={() => pickMark(m)}>
              <div class="m-left">
                <div class="m-name">
                  {#if i === 0}<span class="crown">👑 #1</span>{/if}
                  <b>{m.name}</b>
                  <span class="arch {m.archetype}">{arch.icon} {arch.label}</span>
                  {#if cdLeft > 0}<span class="cd-pill">⏳ {Math.ceil(cdLeft / 60)}m</span>{/if}
                </div>
                <div class="m-church">{m.church} · <i>{endingName(m.ending)}</i></div>
                <div class="m-note">{arch.note}</div>
              </div>
              <div class="m-right">
                <b>{whole(m.souls)}</b>
                <small>souls</small>
              </div>
            </button>
          {/each}
        </div>
      {/if}

      <div class="actions">
        <button onclick={close}>Cancel</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .devil-pick {
    max-width: 520px;
    border-color: #9e2d26;
    box-shadow: 0 0 50px rgba(190, 42, 34, 0.3);
  }
  .kicker {
    color: #ff7a6b;
  }
  .intro {
    font-size: 0.84rem;
    line-height: 1.45;
  }
  .resume-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    background: rgba(168, 34, 34, 0.22);
    border: 1px solid rgba(224, 86, 75, 0.55);
    border-radius: 10px;
    padding: 9px 11px;
    margin-bottom: 10px;
    font-size: 0.82rem;
  }
  .resume-bar small {
    color: #f4b7ae;
  }
  .subhead {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--gold);
    margin: 6px 0;
  }
  .subhead small {
    text-transform: none;
    letter-spacing: 0;
    color: var(--muted);
  }
  .loading {
    text-align: center;
    padding: 20px 8px;
    color: var(--muted);
    font-size: 0.84rem;
  }
  .mark-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    max-height: 310px;
    overflow-y: auto;
    padding-right: 2px;
  }
  .mark-row {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: 10px;
    text-align: left;
    padding: 9px 11px;
    border-radius: 9px;
    background: var(--bg);
    border: 1px solid var(--line);
    transition: border-color 0.15s, background 0.15s;
  }
  .mark-row.top {
    border-color: var(--gold-dim);
    background: rgba(227, 179, 65, 0.06);
  }
  .mark-row:hover {
    border-color: #ff6a57;
    background: rgba(168, 34, 34, 0.16);
  }
  .m-name {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 5px;
    font-size: 0.88rem;
  }
  .crown {
    font-size: 0.66rem;
    font-weight: 700;
    background: var(--gold);
    color: #1a1206;
    padding: 1px 5px;
    border-radius: 4px;
  }
  .arch {
    font-size: 0.66rem;
    padding: 1px 6px;
    border-radius: 999px;
    border: 1px solid var(--line);
  }
  .arch.saint {
    color: #8ee094;
    border-color: rgba(111, 191, 115, 0.45);
    background: rgba(111, 191, 115, 0.1);
  }
  .arch.televangelist {
    color: #ff9c7a;
    border-color: rgba(255, 106, 61, 0.5);
    background: rgba(255, 106, 61, 0.12);
  }
  .arch.balanced {
    color: #d6c5ae;
  }
  .cd-pill {
    font-size: 0.64rem;
    padding: 1px 6px;
    border-radius: 999px;
    background: rgba(180, 40, 40, 0.22);
    color: #ffb8ad;
    border: 1px solid rgba(224, 86, 75, 0.4);
  }
  .mark-row:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .m-church {
    font-size: 0.76rem;
    color: var(--muted);
    margin-top: 2px;
  }
  .m-note {
    font-size: 0.7rem;
    color: var(--muted);
    opacity: 0.85;
  }
  .m-right {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .m-right b {
    display: block;
    font-size: 0.96rem;
    color: var(--gold);
  }
  .m-right small {
    font-size: 0.66rem;
    color: var(--muted);
  }
</style>
