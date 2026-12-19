<script lang="ts">
  import { dilemmaById, game, GRACE_BONUS, MAX_FORCED_STRIKES, occasionById, sermonById, type BoardSlotKind } from '../game/state.svelte';
  import { sound } from '../game/sound';
  import { COMEBACKS, STAGE_NAMES, TITLES } from '../game/content';
  import { buildShareText } from '../game/leaderboard';
  import { ui } from '../game/ui.svelte';
  import { shareOrCopy } from '../game/share';
  import { getBillingMode, purchaseSku } from '../game/billing';
  import { money, whole } from '../game/format';
  import type { Tone } from '../game/types';

  const m = $derived(game.s.modal);
  let name = $state('');
  let title = $state('Pastor');
  let titleOpen = $state(false);
  let showLedger = $state(true);
  let shared = $state(false);

  async function shareEnding() {
    const s = game.s;
    if (!s.ending) return;
    const txt = buildShareText({
      name: game.displayName,
      church: s.churchName,
      ending: s.ending,
      souls: Math.round(s.souls),
      soulsLost: Math.round(s.soulsLost),
      lives: Math.round(s.lives),
      harmed: Math.round(s.harmed),
      personal: Math.round(game.netWorth),
      years: Math.floor(game.stats.year),
      otherSide: s.otherSide,
    });
    const res = await shareOrCopy(txt, 'Non-Prophet');
    if (res !== 'failed') {
      shared = true;
      setTimeout(() => (shared = false), 2000);
    }
  }

  function randomName() {
    name = STAGE_NAMES[Math.floor(Math.random() * STAGE_NAMES.length)];
  }
  function submitWelcome() {
    if (!name.trim()) return;
    titleOpen = false;
    game.setName(title, name);
  }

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

  const billingMode = getBillingMode();
  async function onPlantSeed() {
    if (billingMode === 'preview') {
      game.plantSeedPreview();
      return;
    }
    const res = await purchaseSku('np_halo_neon', game.displayName);
    if (res.ok && !res.redirected) game.closeModal();
  }

  $effect(() => {
    if (!m) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  });

  // ---- Press Your Luck ("No Whammies!") animated 5-tile sermon reveal & Encore board ----
  let rolling = $state(false);
  let activeSlot = $state(0);

  const slotMeta: Record<BoardSlotKind, { icon: string; label: string }> = {
    flop: { icon: '🦗', label: 'FLOP' },
    fine: { icon: '👍', label: 'FINE' },
    hit: { icon: '✨', label: 'HIT!' },
    whammy: { icon: '🔱', label: 'WHAMMY' },
    miracle: { icon: '🌟', label: 'MIRACLE' },
  };

  $effect(() => {
    if (!m || m.kind !== 'reveal') {
      rolling = false;
      return;
    }
    const seq = m.spinSeq;
    const target = m.landedIdx;
    const count = m.slots.length || 5;
    void seq;
    rolling = true;

    // 11-hop decelerating game-show tick cadence (~1.05s total), guaranteed to land on target!
    const delays = [52, 56, 62, 70, 80, 92, 108, 128, 154, 190, 235];
    const startIdx = (target - (delays.length % count) + count * 4) % count;
    let cur = startIdx;
    activeSlot = cur;

    const timers: ReturnType<typeof setTimeout>[] = [];
    let elapsed = 0;
    delays.forEach((d, step) => {
      elapsed += d;
      const isLast = step === delays.length - 1;
      const tm = setTimeout(() => {
        cur = isLast ? target : (cur + 1) % count;
        activeSlot = cur;
        if (!isLast) {
          sound.wheelTick(step);
        } else {
          rolling = false;
          game.commitRevealSound();
        }
      }, elapsed);
      timers.push(tm);
    });

    return () => {
      for (const tm of timers) clearTimeout(tm);
    };
  });

  function nextEncoreMult(curCount: number): string {
    return curCount === 0 ? '2×' : curCount === 1 ? '3.5×' : '6×';
  }

  const toneLabel: Record<Tone, string> = {
    grift: 'The Ask',
    fear: 'Fire & Brimstone',
    show: 'The Show',
    sincere: 'From the Heart',
    wild: 'Wildcard',
  };

</script>

{#if m}
  <div class="backdrop" class:unarmed={!armed} role="dialog" aria-modal="true">
    <div class="modal" class:welcome={m.kind === 'welcome' && titleOpen} class:reckoning={m.kind === 'reckoning'} class:loss={m.kind === 'reckoning' && !!game.endingData?.loss} class:sunday={m.kind === 'sermon' || m.kind === 'reveal'} class:scandal={m.kind === 'news' && m.scandal} class:blessing={m.kind === 'news' && !m.scandal}>
      {#if m.kind === 'welcome'}
        <div class="kicker">Non-Prophet</div>
        <h2>You have a calling.</h2>
        <p>
          You are young enough to think this will be easy. You have a strip-mall storefront, twelve
          folding chairs, and the unshakable conviction that people need to hear what you have to say.
        </p>
        <p>What do they call you?</p>
        <div class="namerow">
          <div class="titlepick">
            <button type="button" class="titlebtn" aria-haspopup="listbox" aria-expanded={titleOpen} onclick={() => (titleOpen = !titleOpen)}>
              <span>{title}</span>
              <span class="chev" class:open={titleOpen}>▾</span>
            </button>
            {#if titleOpen}
              <div class="titlemenu" role="listbox">
                {#each TITLES as t}
                  <button type="button" role="option" aria-selected={t === title} class:selected={t === title} onclick={() => { title = t; titleOpen = false; }}>
                    {t}
                  </button>
                {/each}
              </div>
            {/if}
          </div>
          <input
            bind:value={name}
            placeholder="enter your name"
            maxlength="24"
            onfocus={() => (titleOpen = false)}
            onkeydown={(e) => e.key === 'Enter' && submitWelcome()}
          />
          <button type="button" class="dice" title="Random stage name" aria-label="Random stage name" onclick={randomName}>🎲</button>
        </div>
        <div class="actions">
          <button class="primary" disabled={!name.trim()} onclick={submitWelcome}>Open the doors</button>
        </div>

      {:else if m.kind === 'sermon'}
        {@const occ = m.occasion ? occasionById(m.occasion) : undefined}
        <div class="kicker">{occ ? occ.title : 'Sunday'} · {whole(game.s.congregation)} in the room</div>
        <h2>What do you tell them?</h2>
        {#if occ}<div class="occasion">{occ.note}</div>{/if}
        {#if m.vibe}
          <div class="vibe-bar">
            <b>{m.vibe.icon} Crowd Vibe: {m.vibe.label}</b>
            <span>{m.vibe.hint}</span>
          </div>
        {/if}
        <div class="pews" aria-hidden="true">
          {#each Array(24) as _, i}<span style:animation-delay="{(i * 0.17) % 1.4}s"></span>{/each}
        </div>
        <p class="tell">{m.tell}</p>
        <div class="choices sermons">
          {#each m.ids as id}
            {@const sm = sermonById(id)}
            <button class="sermon {sm.tone}" onclick={() => game.chooseSermon(sm)}>
              <span class="tone">{toneLabel[sm.tone]}</span>
              <b>{sm.title}</b>
              <span class="verse">{sm.text}</span>
            </button>
          {/each}
          {#if m.offcuff}
            <button class="sermon offcuff" onclick={() => game.chooseOffCuff()}>
              <span class="tone">No notes</span>
              <b>Off the cuff</b>
              <span class="verse">You close the binder. You see what happens.</span>
            </button>
          {/if}
        </div>

      {:else if m.kind === 'reveal'}
        <div class="reveal {m.whammyBusted ? 'flop' : m.quality}" class:stolen={m.stolen} class:miracle={!!m.miracle && !rolling}>
          <div class="kicker">
            {#if rolling}
              🎲 NO WHAMMIES… NO WHAMMIES…
            {:else if m.whammyBusted}
              🔱 WHAMMY!!
            {:else if m.miracle}
              🌟 MIRACLE LANDING!
            {:else if m.easterEgg === 'tribute' && m.quality === 'hit'}
              🤘 THIS IS JUST A TRIBUTE!
            {:else if m.easterEgg === 'patientzero'}
              😇😈 PATIENT ZERO
            {:else}
              {m.quality === 'hit' ? 'It landed!' : m.quality === 'flop' ? 'It did not land' : 'Sunday'}
            {/if}
          </div>
          <h2>{m.title}</h2>

          <!-- Animated 5-Tile "Press Your Luck" Pulpit Board -->
          <div class="pyl-board" class:spinning={rolling} aria-label="Sermon roll board">
            {#each m.slots as slot, idx}
              {@const sm = slotMeta[slot]}
              <div
                class="pyl-tile {slot}"
                class:lit={activeSlot === idx}
                class:landed={!rolling && m.landedIdx === idx}
              >
                <span class="pyl-ico">{sm.icon}</span>
                <span class="pyl-lbl">{sm.label}</span>
              </div>
            {/each}
          </div>

          <p>{m.text}</p>

          {#if !rolling}
            <div class="stamp" aria-hidden="true">
              {#if m.easterEgg === 'patientzero'}
                <!-- Patient Zero Easter Egg: Golden Halo with tiny Devil perched right underneath on your shoulder! -->
                <svg viewBox="0 0 60 60" class="halo">
                  <ellipse cx="30" cy="11" rx="19" ry="5" fill="none" stroke="#f6d57a" stroke-width="3" />
                  <circle cx="30" cy="34" r="11" fill="#f1e9dc" />
                  <path d="M14 58 q16 -20 32 0 z" fill="#f1e9dc" />
                  <g transform="translate(46 31) scale(0.42)">
                    <path d="M-8 -12 l-4 -9 l7 5 M8 -12 l4 -9 l-7 5" fill="#e03a2d" />
                    <circle cx="0" cy="-6" r="9" fill="#1a1410" stroke="#ff6a57" stroke-width="2" />
                    <circle cx="-3" cy="-7" r="1.8" fill="#ffd54a" />
                    <circle cx="3" cy="-7" r="1.8" fill="#ffd54a" />
                    <path d="M-9 5 h18 l2 18 h-22 Z" fill="#1a1410" />
                  </g>
                </svg>
              {:else if m.whammyBusted || m.quality === 'flop'}
                <svg viewBox="0 0 60 60" class="fork">
                  <path d="M30 58 V22 M18 8 V24 q12 10 24 0 V8 M30 6 V22" fill="none" stroke="#e0564b" stroke-width="4" stroke-linecap="round" />
                  <circle cx="30" cy="40" r="11" fill="#5a1d1d" />
                  <path d="M22 34 l5 4 M38 34 l-5 4" stroke="#ffb3a7" stroke-width="2" />
                </svg>
              {:else if m.quality === 'hit'}
                <svg viewBox="0 0 60 60" class="halo">
                  <ellipse cx="30" cy="12" rx="18" ry="5" fill="none" stroke="#f6d57a" stroke-width="3" />
                  <circle cx="30" cy="34" r="12" fill="#f1e9dc" />
                  <path d="M14 58 q16 -22 32 0 z" fill="#f1e9dc" />
                </svg>
              {:else}
                <svg viewBox="0 0 60 60" class="seal">
                  <circle cx="30" cy="30" r="22" fill="none" stroke="#8a6d1f" stroke-width="2" />
                  <circle cx="30" cy="30" r="16" fill="none" stroke="#8a6d1f" stroke-width="1" />
                  <polygon points="30,14 32.4,25.6 41.3,18.7 34.4,27.6 46,30 34.4,32.4 41.3,41.3 32.4,34.4 30,46 27.6,34.4 18.7,41.3 25.6,32.4 14,30 25.6,27.6 18.7,18.7 27.6,25.6" fill="#e3b341" stroke="#8a6d1f" stroke-width="0.7" stroke-linejoin="round" />
                  <circle cx="30" cy="30" r="2.6" fill="#fff3c4" />
                </svg>
              {/if}
              {#if m.stolen && m.easterEgg !== 'patientzero'}
                <svg viewBox="0 0 60 60" class="thief">
                  <path d="M22 12 l-3 -8 l5 4 M38 12 l3 -8 l-5 4" fill="#b3261e" />
                  <ellipse cx="30" cy="16" rx="7" ry="8" fill="#1a1410" />
                  <circle cx="27" cy="15" r="1.2" fill="#ffd54a" /><circle cx="33" cy="15" r="1.2" fill="#ffd54a" />
                  <path d="M22 24 h16 l3 30 h-22 Z" fill="#1a1410" />
                </svg>
              {/if}
            </div>
            <p class="sub">{m.sub}</p>
            <div class="actions pyl-actions">
              {#if !m.whammyBusted && m.quality !== 'flop' && m.encoreCount < m.maxEncores}
                <button type="button" class="encore-btn" onclick={() => game.pressYourLuckEncore()}>
                  🎲 Encore! Press Your Luck ({nextEncoreMult(m.encoreCount)})
                </button>
              {/if}
              <button class="primary" onclick={() => game.closeModal()}>
                {m.whammyBusted ? 'Walk it off' : m.quality === 'flop' ? 'Cut to commercial' : m.encoreCount > 0 ? `Cash out (${m.encoreMult}×)!` : m.quality === 'hit' ? 'Take a bow' : 'Carry on'}
              </button>
            </div>
          {:else}
            <p class="sub pyl-wait">Passing the plate… hold your breath…</p>
          {/if}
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
            </button>
          {/each}
        </div>

      {:else if m.kind === 'result'}
        <h2>{m.title}</h2>
        <p>{m.text}</p>
        {#if m.sub}<p class="sub">{m.sub}</p>{/if}
        <div class="actions">
          <button class="primary" onclick={() => game.closeModal()}>So be it</button>
        </div>

      {:else if m.kind === 'news'}
        <div class="kicker">{m.scandal ? '🔥 Breaking' : '✨ Good news'}</div>
        <h2>{m.title}</h2>
        <p>{m.text}</p>
        <p class="sub">{m.summary}</p>
        <div class="actions">
          <button class="primary" onclick={() => game.closeModal()}>{m.scandal ? 'No comment' : 'Magnificent'}</button>
        </div>

      {:else if m.kind === 'forgive'}
        <div class="kicker">{m.forced ? 'Breaking news' : 'A quiet moment'}</div>
        <h2>{m.forced ? 'The story has broken.' : 'Get ahead of it?'}</h2>
        {#if m.forced}
          <p>
            It's everywhere. The watch, the house, the "relief fund." There is a van outside with a
            satellite dish on it. There is only one move left.
          </p>
          <p class="strike-warn">
            {#if game.s.forcedCollapses + 1 >= MAX_FORCED_STRIKES - 1}
              ⚠️ <b>Strike {game.s.forcedCollapses + 1} of {MAX_FORCED_STRIKES} — Final warning.</b> Hit Heat 100 one more time and federal indictment ends your ministry.
            {:else}
              ⚠️ <b>Strike {game.s.forcedCollapses + 1} of {MAX_FORCED_STRIKES}.</b> The public buys the tearful apology this time — at {MAX_FORCED_STRIKES} collapses, the feds won't wait for a rebrand.
            {/if}
          </p>
        {:else}
          <p>
            Nothing has broken yet. But you could close {game.s.churchName}, apologize for things
            unspecified, and reopen under a new name with a loyal core and a clean slate.
          </p>
        {/if}
        {@const gain = Math.max(1, game.graceOnRepent())}
        {@const nextMult = 1 + (Math.max(game.s.graceEarned, game.s.grace) + gain) * GRACE_BONUS}
        <p>
          You'll receive <b>+{gain} Grace</b> (bringing you to <b>×{nextMult.toFixed(2)}</b> income &amp; growth, faster Charisma,
          <b>50% off</b> venues you've already reached, plus <b>{gain}</b> to spend on permanent Spiritual Gifts) and a loyal remnant follows you. Your venue, cash, and
          items reset. Your age, Charisma, and Souls Saved do not.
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
          <button class="primary" onclick={() => game.openComeback()}>Onward</button>
        </div>

      {:else if m.kind === 'comeback'}
        <div class="kicker">Two weeks later</div>
        <h2>How do you come back?</h2>
        <p>Every fall has a sequel. Pick the genre.</p>
        <div class="choices">
          {#each COMEBACKS as cb}
            <button onclick={() => game.chooseComeback(cb)}>
              <b>{cb.name}</b>
            </button>
          {/each}
        </div>

      {:else if m.kind === 'offline'}
        {@const hrs = Math.floor(m.seconds / 3600)}
        {@const mins = Math.max(1, Math.round((m.seconds % 3600) / 60))}
        <div class="kicker">While you were away · {hrs > 0 ? `${hrs}h ${Math.floor((m.seconds % 3600) / 60)}m` : `${mins}m`} ({m.boosted ? `Prism Halo 80% · ${m.capHours}h cap` : `${m.capHours}h cap`})</div>
        <h2>The plate kept passing.</h2>
        <div class="offline-grid">
          <div class="og-card">
            <span>Collection</span>
            <b>+{money(m.cash)}</b>
          </div>
          <div class="og-card">
            <span>New Members</span>
            <b>+{whole(m.members)}</b>
          </div>
          <div class="og-card">
            <span>Souls Saved</span>
            <b>+{whole(m.souls)}</b>
          </div>
          <div class="og-card">
            <span>Inbox Waiting</span>
            <b>{m.letters > 0 ? `${m.letters} letter${m.letters === 1 ? '' : 's'}` : 'Quiet desk'}</b>
          </div>
        </div>
        <p class="sub">
          The congregation ran smoothly without you, which is either a tribute to your systems or a quiet comment on your sermons.
        </p>
        <div class="actions">
          <button class="primary" onclick={() => game.closeModal()}>Back to work</button>
        </div>

      {:else if m.kind === 'confirm'}
        <div class="kicker">{m.danger ? '⚠️ Warning' : 'A quiet moment'}</div>
        <h2>{m.title}</h2>
        <p>{m.text}</p>
        <div class="actions">
          <button onclick={() => game.closeModal()}>Cancel</button>
          <button class={m.danger ? 'crimson-btn' : 'primary'} onclick={() => game.confirmModalAction()}>{m.confirmLabel}</button>
        </div>

      {:else if m.kind === 'plate_pitch'}
        <div class="kicker">Year 10 · Special Offering</div>
        <h2>The Collection Plate Comes Around.</h2>
        <p>
          You've made it a decade in the pulpit. In the spirit of complete transparency: Non-Prophet has
          <b>no energy timers, no ads, and will never sell Grace, souls, or cash</b>. Buying your way to heaven
          would defeat the entire joke.
        </p>
        {#if billingMode === 'preview'}
          <p>
            In the full store, we ask once here to <b>plant a seed of $0.99</b>. In this web preview, it's
            <b>$0.00 today</b> — unlocking the <b>Megachurch Neon Halo</b> (20% slower Doves/Drones + bigger hitbox),
            the <b>1× / 2× Speed toggle</b>, and your official Stewardship Thank-You Note.
          </p>
        {:else}
          <p>
            If you're enjoying the ride, you can plant a one-time <b>$0.99 seed</b> for the
            <b>Megachurch Neon Halo</b> (20% slower Doves/Drones + bigger hitbox) — or explore the Blessings Store any time.
          </p>
        {/if}
        <div class="actions">
          <button onclick={() => game.passCollectionPlate()}>Pass the plate along</button>
          <button class="primary" onclick={onPlantSeed}>
            {billingMode === 'preview' ? 'Plant a $0.99 seed (Free)' : 'Plant a $0.99 seed'}
          </button>
        </div>

      {:else if m.kind === 'reckoning'}
        {@const e = game.endingData!}
        {@const s = game.s}
        <div class="kicker" class:loss-kicker={e.loss}>Year {Math.floor(game.stats.year)} · {e.loss ? 'Movement Ended' : 'The Final Audit'}</div>
        <h2>{e.title}</h2>
        <p>
          {#if e.loss}Your career ended early. Here is what it actually added up to:{:else}The Gatekeeper is holding two books. One is a sticky note. The other takes both hands.{/if}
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
        <p class="sub">{#if e.loss}Your Spiritual Gifts carry into the next life.{:else}They set the sticky note down without comment, and read the other two numbers twice.{/if}</p>
        <div class="lines">
          {#each game.reckoningLines as line}<p>{line}</p>{/each}
        </div>
        <label style="display:flex;gap:8px;align-items:center;font-size:0.85rem;margin-top:8px">
          <input type="checkbox" bind:checked={showLedger} style="width:auto;margin:0" />
          Next life, let me see the Ledger
        </label>
        <div class="actions">
          <button onclick={shareEnding}>{shared ? '✓ Copied!' : '📋 Share'}</button>
          {#if game.otherSideUnlocked}
            <button class="crimson-btn" onclick={() => { game.bornAgain(showLedger, false); ui.devilPickerOpen = true; }}>🔱 Play Devil Mode</button>
          {/if}
          <button class="primary" onclick={() => game.bornAgain(showLedger, false)}>{e.loss ? 'Start a new life' : 'Be born again'}</button>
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
  .modal.welcome {
    overflow: visible;
  }
  .vibe-bar {
    background: rgba(155, 123, 209, 0.14);
    border: 1px solid rgba(155, 123, 209, 0.4);
    border-radius: 8px;
    padding: 6px 10px;
    font-size: 0.76rem;
    margin: 6px 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .vibe-bar b {
    color: #e4d4ff;
    font-size: 0.74rem;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .vibe-bar span {
    color: var(--muted);
    font-style: italic;
  }
  .offline-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin: 12px 0;
  }
  .og-card {
    background: var(--bg);
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 8px 10px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .og-card span {
    font-size: 0.66rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--muted);
  }
  .og-card b {
    font-size: 1rem;
    color: var(--gold);
    font-variant-numeric: tabular-nums;
  }
  .namerow {
    display: flex;
    gap: 8px;
    align-items: stretch;
  }
  .titlepick {
    position: relative;
    margin: 8px 0 12px;
  }
  .titlebtn {
    height: 100%;
    min-width: 112px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-family: var(--font);
    font-size: 0.92rem;
    font-weight: 500;
    letter-spacing: 0.02em;
    padding: 0 12px;
    border-radius: 8px;
    border: 1px solid var(--line);
    background: var(--bg);
    color: var(--text);
  }
  .titlebtn:hover,
  .titlebtn[aria-expanded='true'] {
    border-color: var(--gold-dim);
  }
  .chev {
    font-size: 0.75rem;
    color: var(--muted);
    transition: transform 0.15s;
  }
  .chev.open {
    transform: rotate(180deg);
  }
  .titlemenu {
    position: absolute;
    left: 0;
    top: calc(100% + 4px);
    min-width: 146px;
    max-height: 224px;
    overflow-y: auto;
    z-index: 30;
    background: var(--panel-2);
    border: 1px solid var(--gold-dim);
    border-radius: 10px;
    padding: 4px;
    box-shadow: 0 14px 32px rgba(0, 0, 0, 0.72);
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .titlemenu button {
    font-family: var(--font);
    font-size: 0.88rem;
    font-weight: 400;
    text-align: left;
    padding: 7px 10px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--text);
  }
  .titlemenu button:hover {
    background: rgba(227, 179, 65, 0.14);
    color: var(--gold);
  }
  .titlemenu button.selected {
    background: rgba(227, 179, 65, 0.22);
    color: var(--gold);
    font-weight: 600;
  }
  .namerow input {
    flex: 1;
    min-width: 0;
    font-family: var(--font);
    font-size: 0.95rem;
  }
  .dice {
    margin: 8px 0 12px;
    padding: 0 10px;
    font-size: 1rem;
    border-radius: 8px;
    background: var(--bg);
    border: 1px solid var(--line);
  }
  .dice:hover {
    border-color: var(--gold-dim);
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
  .sermon.offcuff {
    border-left-color: var(--muted);
    background: repeating-linear-gradient(135deg, var(--panel-2) 0 8px, #241e19 8px 16px);
  }
  .sermon.offcuff b { color: var(--muted); }
  .tell {
    font-size: 0.85rem;
    font-style: italic;
    color: var(--muted);
    margin: -4px 0 10px;
  }
  .occasion {
    font-size: 0.78rem;
    color: var(--gold);
    background: rgba(227, 179, 65, 0.1);
    border: 1px solid rgba(227, 179, 65, 0.35);
    border-radius: 8px;
    padding: 6px 10px;
    margin: 4px 0 10px;
    line-height: 1.35;
  }
  /* ---- the reveal ---- */
  .reveal { position: relative; }
  .reveal h2, .reveal > p:first-of-type { padding-right: 90px; }
  .reveal .stamp {
    position: absolute;
    top: 8px;
    right: 8px;
    width: 84px;
    height: 84px;
    pointer-events: none;
  }
  .reveal .stamp svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    animation: stampDrop 0.45s cubic-bezier(0.2, 1.4, 0.4, 1) 0.8s forwards;
  }
  .reveal .stamp .thief {
    animation: thiefIn 0.5s ease-out 1.9s forwards;
    transform: translateX(40px);
  }
  .reveal .halo { filter: drop-shadow(0 0 10px rgba(246, 213, 122, 0.8)); }
  .reveal .fork { filter: drop-shadow(0 0 8px rgba(224, 86, 75, 0.7)); }
  .reveal .seal { opacity: 0.8; }
  .reveal .sub { opacity: 0; animation: fadeIn 0.4s ease-out 1.3s forwards; }
  .reveal .actions { opacity: 0; animation: fadeIn 0.3s ease-out 1.5s forwards; }
  .reveal.hit h2 { color: var(--gold); text-shadow: 0 0 18px rgba(227, 179, 65, 0.5); }
  .reveal.flop h2 { color: var(--red); }
  .modal:has(.reveal.hit) { box-shadow: 0 0 60px rgba(227, 179, 65, 0.35); }
  .modal:has(.reveal.flop) { box-shadow: 0 0 60px rgba(224, 86, 75, 0.3); animation: settle 0.35s ease-out, flinch 0.4s ease-in-out 0.8s; }
  @keyframes stampDrop {
    from { opacity: 0; transform: scale(2.2) rotate(-12deg); }
    60% { opacity: 1; transform: scale(0.95) rotate(-8deg); }
    to { opacity: 1; transform: scale(1) rotate(-8deg); }
  }
  @keyframes thiefIn { from { opacity: 0; transform: translateX(40px); } to { opacity: 1; transform: translateX(10px); } }
  @keyframes fadeIn { to { opacity: 1; } }
  @keyframes flinch { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-4px); } 75% { transform: translateX(4px); } }
  .modal.loss {
    border-color: #c93b2b;
    box-shadow: 0 0 54px rgba(201, 59, 43, 0.35);
  }
  .loss-kicker {
    color: #ff7a6b;
  }
  .strike-warn {
    font-size: 0.84rem;
    color: #ffb8a8;
    background: rgba(160, 32, 24, 0.22);
    border: 1px solid rgba(224, 86, 75, 0.45);
    border-radius: 8px;
    padding: 8px 10px;
  }
  .crimson-btn {
    background: #7c1f1f;
    border-color: #c9473d;
    color: #fff;
  }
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
  .pyl-board {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 5px;
    margin: 10px 0 12px;
  }
  .pyl-tile {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    padding: 7px 2px;
    border-radius: 8px;
    border: 1.5px solid rgba(255, 255, 255, 0.12);
    background: rgba(18, 13, 10, 0.72);
    opacity: 0.45;
    transition: transform 0.06s ease, opacity 0.06s ease, box-shadow 0.08s ease;
  }
  .pyl-ico {
    font-size: 1rem;
    line-height: 1;
  }
  .pyl-lbl {
    font-size: 0.56rem;
    font-weight: 800;
    letter-spacing: 0.05em;
    color: var(--muted);
  }
  .pyl-tile.whammy {
    border-color: rgba(224, 86, 75, 0.45);
    background: rgba(90, 18, 18, 0.5);
  }
  .pyl-tile.miracle {
    border-color: rgba(250, 212, 108, 0.45);
    background: rgba(78, 56, 16, 0.48);
  }
  .pyl-tile.lit {
    opacity: 1;
    transform: translateY(-2px) scale(1.06);
    border-color: #fae094;
    background: rgba(227, 179, 65, 0.28);
    box-shadow: 0 0 14px rgba(250, 212, 108, 0.55);
  }
  .pyl-tile.lit .pyl-lbl {
    color: #fff;
  }
  .pyl-tile.whammy.lit {
    border-color: #ff5a4d;
    background: rgba(210, 38, 28, 0.65);
    box-shadow: 0 0 18px rgba(255, 82, 71, 0.8);
  }
  .pyl-tile.landed {
    opacity: 1;
    transform: scale(1.09);
    animation: pylPop 0.35s ease-out;
  }
  @keyframes pylPop {
    0% { transform: scale(0.95); }
    50% { transform: scale(1.16); }
    100% { transform: scale(1.09); }
  }
  .pyl-wait {
    font-style: italic;
    opacity: 0.8;
    min-height: 2.2em;
  }
  .pyl-actions {
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
  }
  .encore-btn {
    background: linear-gradient(135deg, #9b2226, #c94726);
    border: 1.5px solid #ffd26a;
    color: #fff9e6;
    font-weight: 800;
    box-shadow: 0 0 14px rgba(227, 130, 45, 0.38);
    animation: encoreGlow 1.1s ease-in-out infinite alternate;
  }
  .encore-btn:hover {
    filter: brightness(1.12);
  }
  @keyframes encoreGlow {
    from { box-shadow: 0 0 8px rgba(250, 212, 108, 0.3); }
    to { box-shadow: 0 0 18px rgba(255, 130, 72, 0.72); }
  }
  .reveal.miracle h2 {
    color: #fff2b2;
    text-shadow: 0 0 14px rgba(250, 212, 108, 0.65);
  }
</style>
