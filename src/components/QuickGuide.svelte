<script lang="ts">
  import { ITEMS } from '../game/content';
  import { game } from '../game/state.svelte';
  import { tutorial } from '../game/tutorial.svelte';
  import { ui } from '../game/ui.svelte';

  function close() {
    tutorial.guideOpen = false;
  }

  function countCat(cats: string[]): number {
    let total = 0;
    for (const item of ITEMS) {
      if (cats.includes(item.category)) total += game.s.owned[item.id] ?? 0;
    }
    return total;
  }

  function replay() {
    tutorial.replay({
      taps: game.s.taps,
      chairs: game.s.owned['chairs'] ?? 0,
      outreach: countCat(['generator']),
      sermons: game.s.lastSermonAt,
      staff: countCat(['staff']),
      spend: countCat(['ministry', 'pastoral']),
    });
    ui.jumpTo('pulpit');
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape' && tutorial.guideOpen) close();
  }
</script>

<svelte:window onkeydown={onKey} />

{#if tutorial.guideOpen}
  <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
  <div class="qg-backdrop" onclick={close}>
    <div class="qg-card" role="dialog" aria-modal="true" tabindex="-1" aria-label="How to Play Non-Prophet" onclick={(e) => e.stopPropagation()}>
      <div class="qg-head">
        <div>
          <div class="qg-kicker">Field Guide</div>
          <h3>How to Play in 10 Seconds</h3>
        </div>
        <button type="button" class="qg-x" onclick={close} aria-label="Close guide">✕</button>
      </div>

      <div class="qg-grid">
        <div class="qg-row">
          <span class="qg-ico">🎤</span>
          <div>
            <b>Preach &amp; Fervor (🔥 ×5)</b>
            <p>Tap <b>PREACH</b> fast to stack 🔥 Fervor combos, earn cash &amp; souls, and build toward Sermons.</p>
          </div>
        </div>

        <div class="qg-row warn">
          <span class="qg-ico">🚨</span>
          <div>
            <b>Heat = Scandal Risk (Keep Low!)</b>
            <p>Flashy spending &amp; greedy sermons raise Heat. Hit <b>100%</b> = scandal collapse! Cool it with <b>Community</b> or tapping <b>PRESS</b>.</p>
          </div>
        </div>

        <div class="qg-row">
          <span class="qg-ico">✨</span>
          <div>
            <b>Faith &amp; 🎤 Charisma</b>
            <p>Keep <b>Faith ≥ 30%</b> or souls backslide. Grow <b>Charisma</b> by preaching &amp; training to unlock bigger venues.</p>
          </div>
        </div>

        <div class="qg-row">
          <span class="qg-ico">🎰</span>
          <div>
            <b>Press Your Luck Sermons</b>
            <p>Match the <b>Crowd Vibe</b>. Cash Out safe, risk a 2×–4× <b>Encore</b>, or hit a <b>Miracle</b> to spin the zero-Whammy Bonus Wheel.</p>
          </div>
        </div>

        <div class="qg-row">
          <span class="qg-ico">👆</span>
          <div>
            <b>Tap Live Stage Moments</b>
            <p>Snipe flying <b>Doves/Drones</b>, tap <b>👋 Greet</b> &amp; <b>VIPs</b>, tap <b>PRESS</b> (−12🚨), and <b>REBUKE</b> the Adversary.</p>
          </div>
        </div>

        <div class="qg-row">
          <span class="qg-ico">⚖️</span>
          <div>
            <b>Final Audit &amp; 🔱 Devil Mode</b>
            <p>Your choices unlock <b>17+ endings</b> at retirement. Unlock <b>Play as The Adversary</b> in Pastor to raid leaderboard rivals!</p>
          </div>
        </div>
      </div>

      <div class="qg-foot">
        <button type="button" class="qg-replay" onclick={replay}>↺ Replay 7-Step Guided Tour</button>
        <button type="button" class="qg-done" onclick={close}>Got it!</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .qg-backdrop {
    position: fixed;
    inset: 0;
    z-index: 95;
    background: rgba(8, 6, 5, 0.78);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 14px;
  }
  .qg-card {
    box-sizing: border-box;
    width: 100%;
    max-width: min(440px, 100%);
    max-height: 88dvh;
    overflow-y: auto;
    overflow-x: hidden;
    background: var(--panel, #1b1612);
    border: 1px solid rgba(227, 179, 65, 0.45);
    border-radius: 14px;
    padding: 14px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.65);
    color: var(--ink, #f1e9dc);
  }
  .qg-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 10px;
    margin-bottom: 12px;
  }
  .qg-kicker {
    font-size: 0.64rem;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: var(--gold, #e3b341);
    font-weight: 700;
  }
  .qg-head h3 {
    margin: 2px 0 0;
    font-size: 1.12rem;
    font-weight: 800;
    color: #fff6df;
  }
  .qg-x {
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid var(--line, #3a2f26);
    color: var(--muted, #a3927f);
    width: 30px;
    height: 30px;
    border-radius: 8px;
    font-size: 0.9rem;
    cursor: pointer;
    flex: none;
  }
  .qg-grid {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .qg-row {
    display: flex;
    align-items: flex-start;
    gap: 9px;
    padding: 8px 9px;
    border-radius: 10px;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.06);
  }
  .qg-row > div {
    min-width: 0;
    flex: 1;
  }
  .qg-row.warn {
    background: rgba(224, 86, 75, 0.11);
    border-color: rgba(224, 86, 75, 0.35);
  }
  .qg-ico {
    font-size: 1.25rem;
    line-height: 1.2;
    flex: none;
    width: 26px;
    text-align: center;
  }
  .qg-row b {
    display: block;
    font-size: 0.82rem;
    color: #fff3d1;
    margin-bottom: 2px;
  }
  .qg-row.warn b {
    color: #ffb8ad;
  }
  .qg-row p {
    margin: 0;
    font-size: 0.74rem;
    line-height: 1.35;
    color: #cfc1ae;
  }
  .qg-foot {
    margin-top: 14px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }
  .qg-replay {
    background: transparent;
    border: 1px solid var(--line, #3a2f26);
    color: var(--muted, #a3927f);
    font-size: 0.74rem;
    padding: 8px 11px;
    border-radius: 8px;
    cursor: pointer;
  }
  .qg-replay:hover {
    color: #f6e7c8;
    border-color: rgba(227, 179, 65, 0.45);
  }
  .qg-done {
    background: linear-gradient(180deg, #e8bf59, #c49328);
    border: 0;
    color: #1a1207;
    font-weight: 800;
    font-size: 0.82rem;
    padding: 8px 18px;
    border-radius: 8px;
    cursor: pointer;
  }
</style>
