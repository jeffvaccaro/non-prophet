<script lang="ts">
  import { untrack } from 'svelte';
  import { dilemmaById, game, GRACE_BONUS, MAX_FORCED_STRIKES, occasionById, sermonById, type BoardSlotKind, type BonusPrizeId } from '../game/state.svelte';
  import { sound } from '../game/sound';
  import { COMEBACKS, PERKS, STAGE_NAMES, TITLES } from '../game/content';
  import { buildShareText } from '../game/leaderboard';
  import { ui } from '../game/ui.svelte';
  import { tutorial } from '../game/tutorial.svelte';
  import { TROPHY_META } from '../game/trophies';
  import { STORY_ARCS, arcRecapLine } from '../game/storyArcs';
  import { CHALLENGE_BY_ID, CHALLENGES } from '../game/challenges';
  import { renderAuditCardPng } from '../game/shareCard';
  import { shareImageCard, shareOrCopy } from '../game/share';
  import { getBillingMode, purchaseSku } from '../game/billing';
  import { nativeStore } from '../game/nativeBilling.svelte';
  import { money, whole } from '../game/format';
  import type { ChallengeId, Tone } from '../game/types';

  const m = $derived(game.s.modal);
  let name = $state('');
  let title = $state('Pastor');
  let titleOpen = $state(false);
  let showLedger = $state(true);
  let nextChallenge = $state<ChallengeId>('standard');
  let shared = $state(false);
  let cardState = $state<'idle' | 'busy' | 'shared' | 'saved'>('idle');

  async function shareAuditCard() {
    const s = game.s;
    const e = game.endingData;
    if (!s.ending || !e || cardState === 'busy') return;
    cardState = 'busy';
    try {
      const dark = Boolean(e.loss || e.id === 'fraud' || e.id === 'overlord');
      const blob = await renderAuditCardPng({
        pastorName: game.displayName,
        churchName: s.churchName,
        endingId: e.id,
        endingTitle: e.title,
        dark,
        years: Math.max(1, Math.floor(game.stats.year)),
        souls: Math.round(s.souls),
        soulsLost: Math.round(s.soulsLost),
        ledger: Math.round(s.ledger),
        lives: Math.floor(s.lives),
        harmed: Math.floor(s.harmed),
        lifetimeCash: s.lifetimeCash,
        netWorth: game.netWorth,
        scandals: s.scandals,
        churches: s.pastNames.length + 1,
        exhibitA,
        challenge: s.challenge,
      });
      const caption = buildShareText({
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
      const res = await shareImageCard(blob, `non-prophet-audit-${e.id}.png`, 'Non-Prophet Final Audit', caption);
      cardState = res === 'shared' ? 'shared' : res === 'downloaded' ? 'saved' : 'idle';
      if (cardState !== 'idle') setTimeout(() => (cardState = 'idle'), 2400);
    } catch {
      cardState = 'idle';
    }
  }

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
    if (game.s.taps === 0) tutorial.onFreshCareer();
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
  const seedPrice = $derived(nativeStore.prices['np_halo_neon'] || '$0.99');
  let plateBusy = $state(false);
  let plateStatus = $state('');
  async function onPlantSeed() {
    if (plateBusy) return;
    if (billingMode === 'preview') {
      game.plantSeedPreview();
      return;
    }
    plateBusy = true;
    plateStatus = '';
    try {
      const res = await purchaseSku('np_halo_neon', game.displayName);
      if (res.ok && !res.redirected) {
        game.closeModal();
      } else if (!res.ok) {
        plateStatus = res.msg;
      }
    } finally {
      plateBusy = false;
    }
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

  // ---- Theatrical 3-beat Gatekeeper Reckoning reveal (tap modal to skip ahead) ----
  let reckonBeat = $state(1);
  let stampSlammed = $state(false);
  let dispLedger = $state(0);
  let dispLives = $state(0);
  let dispHarmed = $state(0);

  function snapReckonFinal() {
    const s = untrack(() => game.s);
    stampSlammed = true;
    reckonBeat = 3;
    dispLedger = Math.round(s.ledger);
    dispLives = Math.floor(s.lives);
    dispHarmed = Math.floor(s.harmed);
  }

  $effect(() => {
    if (m?.kind !== 'reckoning') return;
    const targetLedger = untrack(() => Math.round(game.s.ledger));
    const targetLives = untrack(() => Math.floor(game.s.lives));
    const targetHarmed = untrack(() => Math.floor(game.s.harmed));
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      snapReckonFinal();
      return;
    }

    reckonBeat = 1;
    stampSlammed = false;
    dispLedger = 0;
    dispLives = 0;
    dispHarmed = 0;

    let rafId = 0;
    const tStamp = setTimeout(() => {
      if (reckonBeat >= 3) return;
      stampSlammed = true;
      sound.stamp();
    }, 1000);

    const tRoll = setTimeout(() => {
      if (reckonBeat >= 3) return;
      reckonBeat = 2;
      const start = performance.now();
      const dur = 1100;
      let lastTick = 0;
      let tickStep = 0;
      const frame = (now: number) => {
        if (reckonBeat >= 3) return;
        const p = Math.min(1, (now - start) / dur);
        const ease = 1 - Math.pow(1 - p, 3);
        dispLedger = Math.round(targetLedger * ease);
        dispLives = Math.floor(targetLives * ease);
        dispHarmed = Math.floor(targetHarmed * ease);
        if (p < 0.96 && now - lastTick >= 105) {
          lastTick = now;
          sound.wheelTick(tickStep++);
        }
        if (p < 1) {
          rafId = requestAnimationFrame(frame);
        } else {
          dispLedger = targetLedger;
          dispLives = targetLives;
          dispHarmed = targetHarmed;
        }
      };
      rafId = requestAnimationFrame(frame);
    }, 2200);

    const tFinal = setTimeout(() => {
      snapReckonFinal();
      sound.stamp();
    }, 4600);

    return () => {
      clearTimeout(tStamp);
      clearTimeout(tRoll);
      clearTimeout(tFinal);
      if (rafId) cancelAnimationFrame(rafId);
    };
  });

  /** Dynamic satirical "Exhibit A" career highlight printed at the bottom of Form 1040-G. */
  const exhibitA = $derived.by(() => {
    const s = game.s;
    const e = game.endingData;
    const yacht = s.owned['yacht'] ?? 0;
    const jet = s.owned['jet'] ?? 0;
    const ministries = ['soup', 'pantry', 'shelter', 'recovery', 'childcare', 'counsel', 'clinic', 'hospital'].filter(
      (id) => (s.owned[id] ?? 0) > 0
    ).length;

    if (yacht > 0 && jet > 0) {
      return `Owned ${yacht} yacht${yacht > 1 ? 's' : ''} and ${jet} private jet${jet > 1 ? 's' : ''} while taking a ${Math.round(s.cut * 100)}% personal cut.`;
    }
    if (jet > 0) {
      return `Expensed ${jet} private jet${jet > 1 ? 's' : ''} under "regional outreach travel."`;
    }
    if (yacht > 0) {
      return `Maintained ${yacht} tax-exempt yacht${yacht > 1 ? 's' : ''} in the church parking ledger.`;
    }
    if (e?.id === 'headliner') {
      return 'Packed an arena with stage pyro, forgot the lyrics, and still sold out the tour shirts.';
    }
    if (e?.id === 'patient_zero') {
      return `Changed ${Math.floor(s.lives).toLocaleString()} real lives while keeping a devil perched comfortably under the halo.`;
    }
    const arcOutcomes = Object.values(s.storyArcs ?? {})
      .map((a) => a?.outcome)
      .filter((x): x is string => Boolean(x));
    if (arcOutcomes.length > 0) {
      return arcOutcomes[arcOutcomes.length - 1];
    }
    if ((s.encoreWins ?? 0) >= 3 || e?.id === 'no_whammies') {
      return `Cashed out ${Math.max(3, s.encoreWins ?? 0)} Press Your Luck sermon Encores without folding.`;
    }
    if (s.pastNames.length >= 2) {
      return `Issued ${s.pastNames.length} tearful apologies and reopened over the exact same parking lot.`;
    }
    if (s.cut >= 0.3) {
      return `Quietly routed ${Math.round(s.cut * 100)}% of every collection plate into a "housing allowance."`;
    }
    if (ministries >= 3 && s.lives >= 200) {
      return `Funded ${ministries} community programs (${Math.floor(s.lives).toLocaleString()} lives changed) on ${money(game.netWorth)} personal net worth.`;
    }
    if (s.bestBoomTaps >= 120) {
      return `Strummed ${s.bestBoomTaps} clicks in a single Soul Boom, wrists still smoking.`;
    }
    if (s.scandals >= 2) {
      return `Survived ${s.scandals} front-page scandals while the fog machine never stopped running.`;
    }
    if (s.cut === 0 && s.lifetimeCash >= 50_000) {
      return `Raised ${money(s.lifetimeCash)} and took a 0% personal cut. Your accountant still has questions.`;
    }
    return `Preached ${s.taps.toLocaleString()} times across ${Math.floor(game.stats.year)} years starting from 12 folding chairs.`;
  });
  const baseUrl = import.meta.env.BASE_URL;

  const slotMeta: Record<BoardSlotKind, { icon: string; label: string }> = {
    flop: { icon: '🦗', label: 'FLOP' },
    fine: { icon: '👍', label: 'FINE' },
    hit: { icon: '✨', label: 'HIT!' },
    whammy: { icon: '🔱', label: 'WHAMMY' },
    miracle: { icon: '🌟', label: 'MIRACLE' },
  };

  const bonusSlotMeta: Record<BonusPrizeId, { icon: string; label: string }> = {
    double_pot: { icon: '💰', label: '2× POT' },
    mega_boom: { icon: '⚡', label: '16s BOOM' },
    charisma_boost: { icon: '👑', label: '+3% CHAR' },
    redeem_wave: { icon: '🕊️', label: 'REDEEM' },
    crowd_surge: { icon: '🏟️', label: '+CROWD' },
  };

  // Key spin effect ONLY on spinSeq so updating redeemed souls / bonus banners NEVER triggers a duplicate spin!
  const revealSpinSeq = $derived(m?.kind === 'reveal' ? m.spinSeq : 0);

  $effect(() => {
    if (!revealSpinSeq) {
      rolling = false;
      return;
    }
    const curModal = untrack(() => game.s.modal);
    if (!curModal || curModal.kind !== 'reveal') {
      rolling = false;
      return;
    }
    const isBonus = curModal.miracleBonusPhase === 'spinning';
    const target = isBonus ? (curModal.bonusLandedIdx ?? 0) : curModal.landedIdx;
    const count = (isBonus ? curModal.bonusSlots?.length : curModal.slots.length) || 5;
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
        <p class="welcome-sub">
          Start with 12 folding chairs in a strip mall. Build a megachurch without getting busted.
        </p>
        <div class="welcome-strip" aria-label="Core game loop">
          <div><span>🎤</span><b>Tap &amp; Build</b><small>Grow crowd &amp; cash</small></div>
          <div><span>🎰</span><b>Risk Sermons</b><small>Dodge Whammies</small></div>
          <div><span>🚨</span><b>Watch Heat</b><small>100% = Scandal!</small></div>
        </div>
        <p class="welcome-ask">What do they call you?</p>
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
        <div class="welcome-note">✨ A 7-step rewarded Guided Tour walks you through every system as it unlocks (skip anytime).</div>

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
        {#if !tutorial.d.skipped && !tutorial.d.doneSermonTip}
          <div class="tut-tip">💡 Match the <b>Crowd Vibe</b> above for better odds, then cash out safe or risk an Encore!</div>
        {/if}
        <p class="tell">{m.tell}</p>
        <div class="choices sermons">
          {#each m.ids as id}
            {@const sm = sermonById(id)}
            <button class="sermon {sm.tone}" onclick={() => { tutorial.completeSermonTip(); game.chooseSermon(sm); }}>
              <span class="tone">{toneLabel[sm.tone]}</span>
              <b>{sm.title}</b>
              <span class="verse">{sm.text}</span>
            </button>
          {/each}
          {#if m.offcuff}
            <button class="sermon offcuff" onclick={() => { tutorial.completeSermonTip(); game.chooseOffCuff(); }}>
              <span class="tone">No notes</span>
              <b>Off the cuff</b>
              <span class="verse">You close the binder. You see what happens.</span>
            </button>
          {/if}
        </div>

      {:else if m.kind === 'reveal'}
        {@const showingBonusBoard = (m.miracleBonusPhase === 'spinning' || m.miracleBonusPhase === 'won') && !!m.bonusSlots?.length}
        <div
          class="reveal {m.whammyBusted ? 'flop whammy-hit' : m.quality}"
          class:stolen={m.stolen}
          class:miracle={!!m.miracle && !rolling}
        >
          <!-- Clean non-overlapping header: title left, Art Deco outcome medallion right -->
          <div class="rev-head">
            <div class="rev-meta">
              <div class="kicker">
                {#if rolling && m.miracleBonusPhase === 'spinning'}
                  <span class="k-gold">★</span> FREE MIRACLE BONUS SPIN · ZERO WHAMMIES!
                {:else if rolling}
                  <span class="k-live">●</span> NO WHAMMIES… NO WHAMMIES…
                {:else if m.whammyBusted}
                  🔱 WHAMMY!!
                {:else if m.miracleBonusPhase === 'won'}
                  🌟 MIRACLE BONUS WON!
                {:else if m.miracle}
                  🌟 MIRACLE LANDING!
                {:else if m.easterEgg === 'tribute' && m.quality === 'hit'}
                  🤘 THIS IS JUST A TRIBUTE!
                {:else if m.easterEgg === 'patientzero'}
                  😇😈 PATIENT ZERO
                {:else if m.encoreCount > 0}
                  🎲 ENCORE #{m.encoreCount} ({m.encoreMult}×) LANDED!
                {:else}
                  {m.quality === 'hit' ? '✨ IT LANDED!' : m.quality === 'flop' ? '🦗 IT DID NOT LAND' : '✦ SUNDAY SERVICE'}
                {/if}
              </div>
              <h2>{m.title}</h2>
            </div>

            <!-- Dedicated non-overlapping Art Deco outcome badge -->
            <div class="rev-badge" class:ready={!rolling} aria-hidden="true">
              {#if rolling}
                <svg viewBox="0 0 60 60" class="spin-sun">
                  <circle cx="30" cy="30" r="23" fill="rgba(227,179,65,0.08)" stroke="#9e721f" stroke-width="1.5" stroke-dasharray="4 3" />
                  <polygon points="30,11 33,24.5 43.5,16.5 35.5,27 49,30 35.5,33 43.5,43.5 33,35.5 30,49 27,35.5 16.5,43.5 24.5,33 11,30 24.5,27 16.5,16.5 27,24.5" fill="#e3b341" opacity="0.6" />
                </svg>
              {:else if m.easterEgg === 'patientzero'}
                <svg viewBox="0 0 60 60" class="medallion gold">
                  <circle cx="30" cy="30" r="26" fill="rgba(34,24,14,0.9)" stroke="#f6d57a" stroke-width="2" />
                  <ellipse cx="26" cy="14" rx="13" ry="3.8" fill="none" stroke="#fae094" stroke-width="2.6" />
                  <circle cx="26" cy="31" r="8.5" fill="#efe4cf" />
                  <path d="M13 51 q13 -16 26 0 z" fill="#efe4cf" />
                  <g transform="translate(43 29) scale(0.46)">
                    <path d="M-7 -11 l-4 -9 l7 5 M7 -11 l4 -9 l-7 5" fill="#e03a2d" />
                    <circle cx="0" cy="-5" r="8.5" fill="#1a1214" stroke="#ff6a57" stroke-width="2" />
                    <circle cx="-2.8" cy="-6" r="1.7" fill="#ffd54a" />
                    <circle cx="2.8" cy="-6" r="1.7" fill="#ffd54a" />
                    <path d="M-8 5 h16 l2 15 h-20 Z" fill="#1a1214" />
                  </g>
                </svg>
              {:else if m.whammyBusted || m.stolen}
                <svg viewBox="0 0 60 60" class="medallion crimson">
                  <circle cx="30" cy="30" r="26" fill="rgba(56,12,14,0.95)" stroke="#ff5e4d" stroke-width="2.2" />
                  <path d="M20 20 l-5 -11 l10 6 M40 20 l5 -11 l-10 6" fill="#ff3b30" />
                  <ellipse cx="30" cy="27" rx="11" ry="12" fill="#160d0e" stroke="#ff6a57" stroke-width="1.6" />
                  <polygon points="23,24 28,26 24,28" fill="#ffd54a" />
                  <polygon points="37,24 32,26 36,28" fill="#ffd54a" />
                  <path d="M23 33 Q30 38 37 33" fill="none" stroke="#ff9c8e" stroke-width="1.8" stroke-linecap="round" />
                  <path d="M18 52 L21 39 H39 L42 52 Z" fill="#160d0e" stroke="#ff5e4d" stroke-width="1.2" />
                </svg>
              {:else if m.quality === 'flop'}
                <svg viewBox="0 0 60 60" class="medallion crimson">
                  <circle cx="30" cy="30" r="26" fill="rgba(42,14,16,0.9)" stroke="#c9473d" stroke-width="2" />
                  <path d="M30 48 V24 M20 14 V25 q10 8 20 0 V14 M30 12 V24" fill="none" stroke="#e0564b" stroke-width="3.2" stroke-linecap="round" />
                  <circle cx="30" cy="38" r="8" fill="#5a1d1d" />
                  <path d="M25 35 l3.5 3 M35 35 l-3.5 3" stroke="#ffb3a7" stroke-width="1.8" stroke-linecap="round" />
                </svg>
              {:else if m.miracle || m.quality === 'hit'}
                <svg viewBox="0 0 60 60" class="medallion gold">
                  <circle cx="30" cy="30" r="26" fill="rgba(46,32,12,0.92)" stroke="#fae094" stroke-width="2.2" />
                  <circle cx="30" cy="30" r="21" fill="none" stroke="#c8962c" stroke-width="1" stroke-dasharray="3 2" />
                  <polygon points="30,8 33.6,23.5 46,14 36.5,26.4 52,30 36.5,33.6 46,46 33.6,36.5 30,52 26.4,36.5 14,46 23.5,33.6 8,30 23.5,26.4 14,14 26.4,23.5" fill="#fae094" stroke="#8a6216" stroke-width="0.9" stroke-linejoin="round" />
                  <circle cx="30" cy="30" r="4.2" fill="#fffaf0" />
                </svg>
              {:else}
                <svg viewBox="0 0 60 60" class="medallion">
                  <circle cx="30" cy="30" r="25" fill="rgba(32,24,14,0.85)" stroke="#b3882c" stroke-width="1.8" />
                  <circle cx="30" cy="30" r="19" fill="none" stroke="#7c5d1d" stroke-width="1" />
                  <polygon points="30,13 32.5,25.5 42,18 34.5,27.5 47,30 34.5,32.5 42,42 32.5,34.5 30,47 27.5,34.5 18,42 25.5,32.5 13,30 25.5,27.5 18,18 27.5,25.5" fill="#e3b341" stroke="#7c5d1d" stroke-width="0.7" stroke-linejoin="round" />
                  <circle cx="30" cy="30" r="2.8" fill="#fff3c4" />
                </svg>
              {/if}
            </div>
          </div>

          <!-- Art Deco Studio Marquee Frame around the 5-Tile Board (switches to Zero-Whammy Golden Bonus Board on Miracle!) -->
          <div class="pyl-frame" class:spinning={rolling} class:bonus-mode={showingBonusBoard} class:busted={!rolling && m.whammyBusted}>
            <div class="pyl-bulbs" aria-hidden="true">
              {#each Array(12) as _, bi}<span class:alt={bi % 2 === (activeSlot % 2)}></span>{/each}
            </div>
            {#if showingBonusBoard && m.bonusSlots}
              <div class="pyl-board" aria-label="Miracle bonus prize board">
                {#each m.bonusSlots as prize, idx}
                  {@const bm = bonusSlotMeta[prize]}
                  <div
                    class="pyl-tile bonus-tile"
                    class:lit={activeSlot === idx}
                    class:landed={!rolling && m.bonusLandedIdx === idx}
                  >
                    <span class="pyl-ico">{bm.icon}</span>
                    <span class="pyl-lbl">{bm.label}</span>
                  </div>
                {/each}
              </div>
            {:else}
              <div class="pyl-board" aria-label="Sermon roll board">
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
            {/if}
          </div>

          <p class="rev-quote">{m.text}</p>

          {#if !rolling}
            <div class="rev-outcome">
              {#if (m.reclaimedSouls ?? 0) > 0}
                <div class="redeem-banner">
                  🕊️ <b>MIRACLE REDEMPTION!</b>
                  {#if m.lostBefore !== undefined && m.lostAfter !== undefined}
                    Souls Lost: <b>{whole(m.lostBefore)}</b> → <b>{whole(m.lostAfter)}</b> (<b>−{whole(m.reclaimedSouls ?? 0)}</b> won back!)
                  {:else}
                    Won back <b>+{whole(m.reclaimedSouls ?? 0)}</b> Lost Souls!
                  {/if}
                </div>
              {/if}
              {#if m.miracleBonusPhase === 'won' && m.miracleBonusText}
                <div class="bonus-won">
                  🌟 <b>MIRACLE BONUS PRIZE:</b> {m.miracleBonusText}
                </div>
              {/if}
              <p class="sub">{m.sub}</p>
              {#if m.miracleBonusPhase === 'ready'}
                <div class="bonus-launch">
                  <div class="bl-copy">
                    <b>🌟 FREE MIRACLE BONUS WHEEL UNLOCKED!</b>
                    <span>Zero Whammies! Guaranteed prize: 2× Pot, 16s Boom, +3% Charisma, Redemption Wave, or +Crowd!</span>
                  </div>
                </div>
                <div class="actions pyl-actions">
                  <button type="button" class="bonus-spin-btn" onclick={() => game.startMiracleBonusSpin()}>
                    🌟 Spin Free Bonus Wheel!
                  </button>
                </div>
              {:else}
                {#if !m.whammyBusted && m.quality !== 'flop' && m.encoreCount < m.maxEncores}
                  {#if !tutorial.d.skipped && !tutorial.d.doneEncoreTip}
                    <div class="tut-tip">💡 Bank safely with the gold button, or tap <b>Encore!</b> to risk your pot for 2×–4×!</div>
                  {/if}
                  <div class="pot-strip">
                    <span>Safe pot: <b>{money(m.bankedCash)}</b> · <b>+{whole(m.bankedSouls)}</b> souls</span>
                    <small>Next Encore risks pot for <b>{nextEncoreMult(m.encoreCount)}</b>!</small>
                    {#if game.s.soulsLost >= 1}
                      <small class="redeem-hint">🕊️ Land a <b>MIRACLE</b> on Encore to win back Lost Souls + a Free Bonus Spin!</small>
                    {/if}
                  </div>
                {/if}
                <div class="actions pyl-actions">
                  {#if !m.whammyBusted && m.quality !== 'flop' && m.encoreCount < m.maxEncores}
                    <button type="button" class="encore-btn" onclick={() => { tutorial.completeEncoreTip(); game.pressYourLuckEncore(); }}>
                      🎲 Encore! ({nextEncoreMult(m.encoreCount)})
                    </button>
                  {/if}
                  <button class="primary" onclick={() => { tutorial.completeEncoreTip(); game.closeModal(); }}>
                    {m.whammyBusted ? 'Walk it off' : m.quality === 'flop' ? 'Cut to commercial' : m.encoreCount > 0 ? `Cash out (${m.encoreMult}×)!` : m.quality === 'hit' ? 'Take a bow' : 'Carry on'}
                  </button>
                </div>
              {/if}
            </div>
          {:else}
            <div class="rev-rolling">
              {m.miracleBonusPhase === 'spinning' ? '🌟 Spinning the risk-free Miracle Bonus Wheel…' : 'Passing the plate… hold your breath…'}
            </div>
          {/if}
        </div>

      {:else if m.kind === 'dilemma'}
        {@const d = dilemmaById(m.id)}
        {@const arcMeta = d.arcId ? STORY_ARCS[d.arcId] : null}
        {@const recap = d.arcId && d.arcPart ? arcRecapLine(d.arcId, d.arcPart, game.s.storyArcs?.[d.arcId]) : null}
        {#if arcMeta && d.arcPart}
          <div class="arc-banner">
            <div class="ab-top">
              <span class="ab-tag">{arcMeta.icon} {arcMeta.kicker.toUpperCase()}</span>
              <span class="ab-dots" title="Chapter {d.arcPart} of 3" aria-label="Chapter {d.arcPart} of 3">
                {#each [1, 2, 3] as p}
                  <span class:done={p < d.arcPart} class:now={p === d.arcPart}></span>
                {/each}
              </span>
            </div>
            <div class="ab-who">{arcMeta.character}</div>
          </div>
          {#if recap}
            <div class="arc-recap">{recap}</div>
          {/if}
        {:else}
          <div class="kicker">A knock at the office door</div>
        {/if}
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
              ⚠️ <b>Strike {game.s.forcedCollapses + 1} of {MAX_FORCED_STRIKES}: Final warning.</b> Hit Heat 100 one more time and federal indictment ends your ministry.
            {:else}
              ⚠️ <b>Strike {game.s.forcedCollapses + 1} of {MAX_FORCED_STRIKES}.</b> The public buys the tearful apology this time. At {MAX_FORCED_STRIKES} collapses, the feds won't wait for a rebrand.
            {/if}
          </p>
        {:else}
          <p>
            Nothing has broken yet. But you could close {game.s.churchName}, apologize for things
            unspecified, and reopen under a new name with a loyal core and a clean slate.
          </p>
        {/if}
        {@const gain = Math.max(1, game.graceOnRepent())}
        {@const curMult = game.stats.graceMult}
        {@const nextMult = 1 + (Math.max(game.s.graceEarned, game.s.grace) + gain) * GRACE_BONUS}
        {@const nextBudget = game.s.grace + gain}
        {@const nextGift = PERKS.filter((p) => !game.s.perks.includes(p.id) && p.cost <= nextBudget).sort((a, b) => b.cost - a.cost)[0]}
        <div class="prestige-card">
          <div class="pc-row">
            <div>
              <span>Grace Earned</span>
              <b>+{gain} Grace</b>
            </div>
            <div>
              <span>Permanent Boost</span>
              <b>×{curMult.toFixed(2)} → ×{nextMult.toFixed(2)}</b>
            </div>
          </div>
          <div class="pc-keep">
            <b>Kept forever:</b> Charisma, Souls Saved, Spiritual Gifts, Endings, Blessings, &amp; <b>25% off</b> venues you've reached.
          </div>
          {#if nextGift}
            <div class="pc-gift">
              ✦ Ready to unlock right away: <b>{nextGift.icon} {nextGift.name}</b> ({nextGift.cost} Grace)
            </div>
          {/if}
        </div>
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
        <h2>
          {#if m.gambleState === 'won'}🎉 DONOR MATCHED 2×!
          {:else if m.gambleState === 'lost'}📋 The Accountant Stopped By…
          {:else}The plate kept passing.{/if}
        </h2>
        <div class="digest-note">
          <span>📋 Associate Pastor's Note</span>
          <p>"{m.digest}"</p>
        </div>
        <div class="offline-grid">
          <div class="og-card" class:og-win={m.gambleState === 'won'} class:og-cut={m.gambleState === 'lost'}>
            <span>Collection{m.gambleState === 'won' ? ' (2×!)' : m.gambleState === 'lost' ? ' (65%)' : ''}</span>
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
        {#if m.bonusBoom}
          <div class="wb-boom">⚡ <b>Welcome-Back Bonus:</b> Collecting starts a free <b>10-second Soul Boom!</b></div>
        {/if}
        <div class="actions pyl-actions">
          {#if m.gambleState === 'idle' && m.cash >= 1}
            <button type="button" class="encore-btn" onclick={() => game.collectOffline(true)}>
              🎲 Press Your Luck (2× Cash!)
            </button>
            <button class="primary" onclick={() => game.collectOffline(false)}>
              {m.bonusBoom ? 'Collect + 10s Boom!' : 'Collect safely'}
            </button>
          {:else}
            <button class="primary" onclick={() => game.collectOffline(false)}>
              {m.bonusBoom ? 'Collect & Start 10s Boom!' : 'Collect & Back to Pulpit'}
            </button>
          {/if}
        </div>

      {:else if m.kind === 'farewell'}
        <div class="kicker">Year {Math.floor(game.stats.year)} · Final Curtain</div>
        <h2>{m.reason === 'retire' ? 'Your Farewell Service' : 'The Final Sunday'}</h2>
        <p>
          {m.reason === 'retire'
            ? `You've decided it's time to step down from ${game.s.churchName}. Before you meet The Gatekeeper, how do you leave the building?`
            : `The decades have caught up with you. Every spotlight in ${game.s.churchName} is warm. Pick your final act before The Final Audit.`}
        </p>
        <div class="choices farewell-choices">
          <button onclick={() => game.chooseFarewell('torch')}>
            <b>🕊️ Pass the Torch Quietly</b>
            <span>Leave the keys with Ruth &amp; the community board and give away 85% of your personal savings.</span>
          </button>
          <button onclick={() => game.chooseFarewell('broadcast')}>
            <b>📺 One Last Global Stadium Broadcast</b>
            <span>Rent every satellite uplink for a 3-hour farewell crusade: pyro, confetti, and one massive final plate.</span>
          </button>
          <button class="belize" onclick={() => game.chooseFarewell('belize')}>
            <b>✈️ Liquidate &amp; Catch a Charter to Belize</b>
            <span>Quietly transfer the building fund to an island LLC and vanish into the sunset.</span>
          </button>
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
            <b>$0.00 today</b>, unlocking the <b>Megachurch Neon Halo</b> (20% slower Doves/Drones + bigger hitbox),
            the <b>1× / 2× Speed toggle</b>, and your official Stewardship Thank-You Note.
          </p>
        {:else}
          <p>
            If you're enjoying the ride, you can plant a one-time <b>{seedPrice} seed</b> for the
            <b>Megachurch Neon Halo</b> (20% slower Doves/Drones + bigger hitbox), or explore the Blessings Store any time.
          </p>
        {/if}
        {#if plateStatus}
          <p style="font-size:0.8rem;color:var(--gold);margin-top:-4px">{plateStatus}</p>
        {/if}
        <div class="actions">
          <button disabled={plateBusy} onclick={() => game.passCollectionPlate()}>Pass the plate along</button>
          <button class="primary" disabled={plateBusy} onclick={onPlantSeed}>
            {plateBusy
              ? 'Working…'
              : billingMode === 'preview'
                ? 'Plant a $0.99 seed (Free)'
                : `Plant a ${seedPrice} seed`}
          </button>
        </div>

      {:else if m.kind === 'reckoning'}
        {@const e = game.endingData!}
        {@const s = game.s}
        {@const meta = TROPHY_META[e.id]}
        {@const darkAudit = Boolean(e.loss || e.id === 'fraud' || e.id === 'overlord')}
        {@const teaser = game.nextEndingTeaser}
        <div class="reckon-wrap" onclick={() => { if (reckonBeat < 3) snapReckonFinal(); }} role="presentation">
          <div class="reckon-hero" class:dark={darkAudit}>
            <img src="{baseUrl}art/{darkAudit ? 'gates-bad.jpg' : 'gates-good.jpg'}" alt="" />
            <div class="rh-scrim"></div>
            {#if reckonBeat >= 3}
              <div class="rh-motes" class:dark={darkAudit} aria-hidden="true">
                {#each Array(10) as _, mi}
                  <span style:left="{8 + mi * 9}%" style:animation-delay="{(mi * 0.37) % 2.4}s"></span>
                {/each}
              </div>
            {/if}
            <div class="rh-kicker" class:loss-kicker={e.loss}>
              Year {Math.floor(game.stats.year)} · {e.loss ? 'Movement Ended' : 'The Gatekeeper’s Final Audit'}
            </div>
            {#if reckonBeat >= 3}
              <div class="verdict-stamp tier-{meta.tier}" class:bad={darkAudit}>
                <small class="vs-tier">{meta.icon} {meta.tierLabel} Ending</small>
                <span>{e.title}</span>
              </div>
            {:else}
              <div class="rh-wait">{reckonBeat === 2 ? 'Weighing the Ledger…' : 'Opening the Ledger…'} <small>(tap to skip)</small></div>
            {/if}
          </div>

          <!-- Unified Art Deco Celestial Audit Folio (Form 1040-G) -->
          <div class="audit-folio" class:dark={darkAudit} class:thump={stampSlammed}>
            <div class="af-head">
              <span>✦ CELESTIAL STEWARDSHIP AUDIT</span>
              <span class="af-form">
                {#if s.challenge && s.challenge !== 'standard'}{CHALLENGE_BY_ID[s.challenge].badge} · {/if}FORM 1040-G
              </span>
            </div>

            <!-- Line 1: Self-Reported Jumbotron Numbers + Deadpan "NOTED" Rubber Stamp -->
            <div class="af-line1">
              <div class="af-l1-left">
                <div class="af-label">Line 1 · Claimed Souls (Per Pastor)</div>
                <div class="af-claimed">
                  <b>{whole(s.souls)}</b> saved{#if s.soulsLost >= 1} <span class="af-lost">· {whole(s.soulsLost)} lost</span>{/if}
                </div>
              </div>
              <div class="af-stamp" class:slammed={stampSlammed} aria-label="Stamped: Noted">NOTED</div>
            </div>

            <div class="af-rule" aria-hidden="true"><span>✦</span></div>

            <!-- Lines 2–4: Audited Official Ledger (Reveals & Rolls Up on Beat 2) -->
            <div class="af-audited" class:beat-show={reckonBeat >= 2}>
              <div class="af-ledger-row">
                <div>
                  <div class="af-label">Line 2 · Official Ledger Score</div>
                  <div class="af-ledger-sub">Weighed, audited &amp; non-negotiable</div>
                </div>
                <div class="af-score" class:neg={dispLedger < 0}>
                  {dispLedger >= 0 ? '+' : ''}{dispLedger}
                </div>
              </div>

              <div class="af-truth-grid">
                <div class="af-truth good">
                  <span>🕊️ Actual Lives Changed</span>
                  <b>{dispLives.toLocaleString()}</b>
                </div>
                <div class="af-truth harm">
                  <span>⚠️ People Harmed</span>
                  <b>{dispHarmed.toLocaleString()}</b>
                </div>
              </div>

              <div class="af-sched">
                <div><span>Raised</span><b>{money(s.lifetimeCash)}</b></div>
                <div><span>Kept</span><b>{money(game.netWorth)}</b></div>
                <div><span>Scandals</span><b>{s.scandals}</b></div>
                <div><span>Churches</span><b>{s.pastNames.length + 1}</b></div>
              </div>

              {#if reckonBeat >= 3}
                <div class="af-verdict {meta.verdictTone}">
                  <span class="af-v-lbl">FINAL GATE VERDICT</span>
                  <b>{meta.verdictTone === 'admitted' ? '✅' : meta.verdictTone === 'special' ? '✨' : meta.verdictTone === 'limbo' ? '⏳' : '⬇️'} {meta.verdict}</b>
                </div>
                <div class="af-exhibit">
                  <span class="af-ex-tag">EXHIBIT A</span>
                  <span class="af-ex-txt">{exhibitA}</span>
                </div>
              {/if}
            </div>
          </div>

          {#if reckonBeat >= 3}
            <div class="beat-final">
              <p class="sub">{#if e.loss}Your Spiritual Gifts carry into the next life.{:else}The Gatekeeper stamps Line 1 "NOTED" without looking up, and reads the heavy Ledger twice.{/if}</p>
              <div class="lines">
                {#each game.reckoningLines as line}<p>{line}</p>{/each}
              </div>

              {#if teaser}
                <div class="trophy-teaser">
                  <div class="tt-head">
                    <span>🏆 Trophy Shelf</span>
                    <b>{teaser.unlocked} / {teaser.total} Endings Unlocked</b>
                  </div>
                  <div class="tt-hint">
                    Next ending to chase: <b>{teaser.title}</b>: <i>{teaser.hint}</i>
                  </div>
                </div>
              {/if}

              <div class="ng-picker">
                <div class="ng-k">Next Life Mode (Optional Challenge)</div>
                <div class="ng-pills">
                  {#each CHALLENGES as c (c.id)}
                    <button
                      type="button"
                      class="ng-pill"
                      class:on={nextChallenge === c.id}
                      onclick={() => (nextChallenge = c.id)}
                    >
                      {c.icon} {c.short}
                    </button>
                  {/each}
                </div>
                <div class="ng-rule">{CHALLENGE_BY_ID[nextChallenge].rules}</div>
              </div>

              <label style="display:flex;gap:8px;align-items:center;font-size:0.85rem;margin-top:8px">
                <input type="checkbox" bind:checked={showLedger} style="width:auto;margin:0" />
                Next life, let me see the Ledger
              </label>
              <div class="actions">
                <button onclick={shareAuditCard} disabled={cardState === 'busy'}>
                  {cardState === 'busy' ? 'Rendering…' : cardState === 'shared' ? '✓ Shared!' : cardState === 'saved' ? '✓ Card Saved!' : '🖼️ Share Card'}
                </button>
                <button onclick={shareEnding}>{shared ? '✓ Copied!' : '📋 Copy Text'}</button>
                {#if game.otherSideUnlocked}
                  <button class="crimson-btn" onclick={() => { game.bornAgain(showLedger, false, 'standard'); ui.devilPickerOpen = true; }}>🔱 Play Devil Mode</button>
                {/if}
                <button class="primary" onclick={() => game.bornAgain(showLedger, false, nextChallenge)}>
                  {nextChallenge !== 'standard' ? `Start ${CHALLENGE_BY_ID[nextChallenge].short}` : e.loss ? 'Start a new life' : 'Be born again'}
                </button>
              </div>
            </div>
          {/if}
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
  .og-card.og-win {
    border-color: #6ce89c;
    background: rgba(56, 168, 96, 0.16);
  }
  .og-card.og-win b { color: #9effc2; }
  .og-card.og-cut {
    border-color: rgba(255, 106, 61, 0.5);
  }
  .digest-note {
    background: rgba(227, 179, 65, 0.08);
    border-left: 3px solid var(--gold);
    border-radius: 6px;
    padding: 7px 10px;
    margin: 8px 0 10px;
  }
  .digest-note span {
    display: block;
    font-size: 0.64rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--gold);
  }
  .digest-note p {
    margin: 2px 0 0;
    font-size: 0.84rem;
    font-style: italic;
    color: var(--text);
  }
  .wb-boom {
    margin: 0 0 10px;
    padding: 6px 10px;
    border-radius: 8px;
    background: linear-gradient(90deg, rgba(227, 179, 65, 0.18), rgba(111, 191, 115, 0.14));
    border: 1px solid rgba(227, 179, 65, 0.45);
    font-size: 0.76rem;
    color: #fff2c2;
    text-align: center;
  }
  .prestige-card {
    background: rgba(227, 179, 65, 0.08);
    border: 1px solid rgba(227, 179, 65, 0.35);
    border-radius: 10px;
    padding: 10px 12px;
    margin: 10px 0;
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .pc-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .pc-row div {
    background: var(--bg);
    border: 1px solid var(--line);
    border-radius: 7px;
    padding: 6px 9px;
  }
  .pc-row span {
    display: block;
    font-size: 0.62rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--muted);
  }
  .pc-row b {
    font-size: 0.92rem;
    color: var(--gold);
  }
  .pc-keep {
    font-size: 0.76rem;
    color: var(--muted);
    line-height: 1.4;
  }
  .pc-keep b { color: var(--text); }
  .pc-gift {
    font-size: 0.78rem;
    color: #a6f0b2;
    padding-top: 4px;
    border-top: 1px dashed rgba(227, 179, 65, 0.25);
  }
  .farewell-choices button {
    display: flex;
    flex-direction: column;
    gap: 3px;
    text-align: left;
  }
  .farewell-choices button span {
    font-size: 0.76rem;
    color: var(--muted);
    font-weight: 400;
    line-height: 1.35;
  }
  .farewell-choices button.belize {
    border-color: rgba(224, 72, 60, 0.45);
  }
  /* ---- Theatrical 3-Beat Gatekeeper Reckoning ---- */
  .reckon-hero {
    position: relative;
    margin: -18px -18px 12px;
    height: 148px;
    overflow: hidden;
    border-bottom: 2px solid var(--gold);
    background: #140f0c;
  }
  .reckon-hero.dark {
    border-bottom-color: #d9534f;
  }
  .reckon-hero img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .rh-scrim {
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, rgba(16, 11, 8, 0.55) 0%, rgba(16, 11, 8, 0.15) 45%, rgba(16, 11, 8, 0.88) 100%);
  }
  .rh-kicker {
    position: absolute;
    top: 10px;
    left: 14px;
    right: 14px;
    font-size: 0.66rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    font-weight: 700;
    color: #ffe8a3;
    text-shadow: 0 1px 4px #000;
  }
  .rh-wait {
    position: absolute;
    bottom: 12px;
    left: 14px;
    right: 14px;
    text-align: center;
    font-size: 0.85rem;
    color: #fae3a2;
    font-style: italic;
    text-shadow: 0 1px 4px #000;
  }
  .rh-wait small { opacity: 0.7; }
  .verdict-stamp {
    position: absolute;
    left: 50%;
    bottom: 12px;
    transform: translateX(-50%) rotate(-2deg);
    padding: 5px 16px;
    border-radius: 8px;
    border: 2.5px solid #ffe494;
    background: rgba(24, 16, 8, 0.88);
    box-shadow: 0 0 24px rgba(246, 206, 98, 0.55), 0 6px 18px rgba(0, 0, 0, 0.65);
    animation: stampSlam 0.36s cubic-bezier(0.2, 1.5, 0.4, 1);
    max-width: 90%;
    text-align: center;
  }
  .verdict-stamp span {
    display: block;
    font-size: 1.08rem;
    font-weight: 900;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: #fff2be;
    line-height: 1.15;
  }
  .vs-tier {
    display: block;
    font-size: 0.6rem;
    font-weight: 800;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #f6d57a;
    margin-bottom: 2px;
  }
  .verdict-stamp.tier-secret {
    border-color: #d6b4ff;
    box-shadow: 0 0 24px rgba(185, 130, 255, 0.55), 0 6px 18px rgba(0, 0, 0, 0.7);
  }
  .verdict-stamp.tier-secret .vs-tier {
    color: #e3ccff;
  }
  .verdict-stamp.bad {
    border-color: #ff6a57;
    background: rgba(48, 10, 12, 0.9);
    box-shadow: 0 0 24px rgba(255, 82, 71, 0.6), 0 6px 18px rgba(0, 0, 0, 0.7);
  }
  .verdict-stamp.bad .vs-tier { color: #ff9c8e; }
  .verdict-stamp.bad span { color: #ffd4cc; }
  @keyframes stampSlam {
    0% { transform: translateX(-50%) scale(1.9) rotate(-8deg); opacity: 0; }
    100% { transform: translateX(-50%) scale(1) rotate(-2deg); opacity: 1; }
  }

  /* ---- Unified Art Deco Celestial Audit Folio (Form 1040-G) ---- */
  .audit-folio {
    margin: 0 0 10px;
    padding: 11px 12px 10px;
    border-radius: 12px;
    background: linear-gradient(180deg, rgba(44, 34, 21, 0.96), rgba(24, 18, 12, 0.98));
    border: 1.5px solid rgba(235, 192, 86, 0.58);
    box-shadow: inset 0 0 0 3px rgba(14, 10, 7, 0.65), inset 0 0 0 4px rgba(235, 192, 86, 0.2), 0 8px 24px rgba(0, 0, 0, 0.45);
  }
  .audit-folio.dark {
    background: linear-gradient(180deg, rgba(48, 17, 17, 0.96), rgba(24, 10, 11, 0.98));
    border-color: rgba(232, 92, 82, 0.6);
    box-shadow: inset 0 0 0 3px rgba(16, 6, 7, 0.7), inset 0 0 0 4px rgba(232, 92, 82, 0.22), 0 8px 24px rgba(0, 0, 0, 0.5);
  }
  .af-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 0.6rem;
    font-weight: 800;
    letter-spacing: 0.13em;
    color: #e6bf5e;
    padding-bottom: 7px;
    border-bottom: 1px solid rgba(235, 192, 86, 0.25);
  }
  .audit-folio.dark .af-head {
    color: #ff9c8e;
    border-bottom-color: rgba(232, 92, 82, 0.28);
  }
  .af-form {
    padding: 1px 6px;
    border-radius: 4px;
    border: 1px solid rgba(235, 192, 86, 0.35);
    background: rgba(235, 192, 86, 0.08);
    font-size: 0.56rem;
    letter-spacing: 0.1em;
  }
  .af-line1 {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 9px 0 4px;
  }
  .af-l1-left {
    min-width: 0;
  }
  .af-label {
    font-size: 0.6rem;
    text-transform: uppercase;
    letter-spacing: 0.09em;
    color: #b5a287;
    font-weight: 700;
  }
  .af-claimed {
    margin-top: 2px;
    font-size: 0.86rem;
    color: #d9cbb5;
  }
  .af-claimed b {
    font-size: 1.05rem;
    color: #f6e7c8;
    font-variant-numeric: tabular-nums;
  }
  .af-lost {
    font-size: 0.74rem;
    color: #e88a7f;
  }
  .af-stamp {
    flex: none;
    opacity: 0;
    transform: scale(2.3) rotate(-18deg);
    padding: 3px 9px;
    border-radius: 4px;
    border: 1.8px solid rgba(224, 98, 84, 0.85);
    color: #ff9487;
    background: rgba(140, 28, 24, 0.24);
    font-size: 0.68rem;
    font-weight: 900;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    box-shadow: inset 0 0 6px rgba(224, 98, 84, 0.22);
    transition: opacity 0.08s ease;
  }
  .af-stamp.slammed {
    opacity: 1;
    transform: rotate(-7deg);
    animation: notedSlam 0.28s cubic-bezier(0.2, 1.6, 0.4, 1);
  }
  @keyframes notedSlam {
    0% { opacity: 0; transform: scale(2.4) rotate(-20deg); }
    65% { opacity: 1; transform: scale(0.92) rotate(-5deg); }
    100% { opacity: 1; transform: scale(1) rotate(-7deg); }
  }
  .audit-folio.thump {
    animation: folioThump 0.24s ease-out;
  }
  @keyframes folioThump {
    0% { transform: translateY(0); }
    35% { transform: translateY(2px) scale(0.996); }
    100% { transform: translateY(0) scale(1); }
  }
  .rh-motes {
    position: absolute;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
  }
  .rh-motes span {
    position: absolute;
    bottom: -6px;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: #ffe89e;
    box-shadow: 0 0 8px #ffd86b;
    opacity: 0;
    animation: moteRise 2.8s ease-out infinite;
  }
  .rh-motes.dark span {
    background: #ff7b66;
    box-shadow: 0 0 8px #ff4d38;
  }
  @keyframes moteRise {
    0% { transform: translateY(0) scale(0.6); opacity: 0; }
    20% { opacity: 0.85; }
    100% { transform: translateY(-145px) scale(1.1); opacity: 0; }
  }
  .af-rule {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 7px 0;
  }
  .af-rule::before {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    top: 50%;
    height: 1px;
    background: linear-gradient(90deg, transparent, rgba(235, 192, 86, 0.45), transparent);
  }
  .af-rule span {
    position: relative;
    padding: 0 8px;
    font-size: 0.68rem;
    color: #e3b341;
    background: #201811;
  }
  .audit-folio.dark .af-rule span {
    color: #e8776c;
    background: #231011;
  }
  .af-audited {
    opacity: 0;
    transform: translateY(8px);
    transition: opacity 0.45s ease, transform 0.45s ease;
  }
  .af-audited.beat-show {
    opacity: 1;
    transform: none;
  }
  .af-ledger-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 8px;
  }
  .af-ledger-sub {
    font-size: 0.68rem;
    color: #8f7e69;
    font-style: italic;
  }
  .af-score {
    font-size: 1.55rem;
    font-weight: 900;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    color: #ffe28a;
    text-shadow: 0 0 12px rgba(246, 213, 122, 0.35);
  }
  .af-score.neg {
    color: #ff8070;
    text-shadow: 0 0 12px rgba(255, 100, 88, 0.35);
  }
  .af-truth-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 7px;
    margin-bottom: 8px;
  }
  .af-truth {
    padding: 7px 9px;
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .af-truth span {
    font-size: 0.63rem;
    font-weight: 700;
    color: #cfc1ae;
  }
  .af-truth b {
    font-size: 1.02rem;
    font-variant-numeric: tabular-nums;
  }
  .af-truth.good {
    background: rgba(111, 191, 115, 0.12);
    border: 1px solid rgba(111, 191, 115, 0.34);
  }
  .af-truth.good b { color: #8fe396; }
  .af-truth.harm {
    background: rgba(224, 86, 75, 0.12);
    border: 1px solid rgba(224, 86, 75, 0.34);
  }
  .af-truth.harm b { color: #ff9c8e; }
  .af-sched {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 5px;
    padding-top: 7px;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
  }
  .af-sched > div {
    min-width: 0;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.06);
    border-radius: 6px;
    padding: 5px 4px;
    text-align: center;
  }
  .af-sched span {
    display: block;
    font-size: 0.56rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #9e8d77;
  }
  .af-sched b {
    display: block;
    font-size: 0.74rem;
    color: #f4e6cf;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .af-exhibit {
    margin-top: 8px;
    padding: 7px 9px;
    border-radius: 8px;
    background: rgba(235, 192, 86, 0.08);
    border: 1px dashed rgba(235, 192, 86, 0.4);
    display: flex;
    align-items: baseline;
    gap: 7px;
    text-align: left;
    animation: fadeUp 0.35s ease-out;
  }
  .audit-folio.dark .af-exhibit {
    background: rgba(232, 92, 82, 0.1);
    border-color: rgba(232, 92, 82, 0.42);
  }
  .af-ex-tag {
    flex: none;
    font-size: 0.56rem;
    font-weight: 900;
    letter-spacing: 0.1em;
    color: #1a1106;
    background: #f0c962;
    padding: 1px 5px;
    border-radius: 4px;
  }
  .audit-folio.dark .af-ex-tag {
    background: #e86c61;
    color: #1c0909;
  }
  .af-ex-txt {
    font-size: 0.72rem;
    line-height: 1.35;
    color: #efe2cb;
    font-style: italic;
  }
  .af-verdict {
    margin-top: 9px;
    padding: 8px 10px;
    border-radius: 9px;
    text-align: center;
    animation: verdictPop 0.34s cubic-bezier(0.2, 1.5, 0.4, 1);
  }
  .af-verdict .af-v-lbl {
    display: block;
    font-size: 0.55rem;
    font-weight: 800;
    letter-spacing: 0.14em;
    opacity: 0.82;
    margin-bottom: 2px;
  }
  .af-verdict b {
    display: block;
    font-size: 0.8rem;
    font-weight: 900;
    letter-spacing: 0.05em;
    line-height: 1.25;
  }
  .af-verdict.admitted {
    background: linear-gradient(135deg, rgba(58, 138, 72, 0.32), rgba(227, 179, 65, 0.22));
    border: 1.5px solid #8fe396;
    color: #d8ffdc;
    box-shadow: 0 0 16px rgba(111, 191, 115, 0.28);
  }
  .af-verdict.special {
    background: linear-gradient(135deg, rgba(145, 92, 224, 0.32), rgba(227, 179, 65, 0.22));
    border: 1.5px solid #d6b4ff;
    color: #f3e6ff;
    box-shadow: 0 0 16px rgba(185, 130, 255, 0.3);
  }
  .af-verdict.limbo {
    background: linear-gradient(135deg, rgba(196, 138, 44, 0.28), rgba(88, 62, 24, 0.34));
    border: 1.5px solid #f0c05a;
    color: #ffe8b0;
  }
  .af-verdict.denied {
    background: linear-gradient(135deg, rgba(176, 36, 36, 0.42), rgba(68, 14, 16, 0.5));
    border: 1.5px solid #ff7062;
    color: #ffd6d0;
    box-shadow: 0 0 16px rgba(255, 82, 71, 0.32);
  }
  @keyframes verdictPop {
    0% { opacity: 0; transform: scale(0.92); }
    100% { opacity: 1; transform: scale(1); }
  }
  .beat-final {
    animation: fadeUp 0.4s ease-out;
  }
  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: none; }
  }
  .trophy-teaser {
    margin: 10px 0 6px;
    padding: 8px 11px;
    border-radius: 9px;
    background: rgba(227, 179, 65, 0.1);
    border: 1px solid rgba(227, 179, 65, 0.35);
    font-size: 0.76rem;
  }
  .tt-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 3px;
    color: var(--gold);
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
  .tt-hint {
    color: var(--text);
    line-height: 1.4;
  }
  .tt-hint b { color: #ffe8a3; }
  .tt-hint i { color: var(--muted); }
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
  /* ---- the reveal (Art Deco Press Your Luck game-show layout) ---- */
  .reveal { position: relative; }
  .rev-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 10px;
  }
  .rev-meta {
    min-width: 0;
    flex: 1;
  }
  .rev-meta h2 {
    margin: 2px 0 0;
    line-height: 1.15;
  }
  .k-live {
    color: #ff5247;
    animation: kBlink 0.45s ease-in-out infinite alternate;
  }
  .k-gold {
    color: #ffe894;
    animation: kBlink 0.35s ease-in-out infinite alternate;
  }
  .pyl-frame.bonus-mode {
    border-color: #ffe285;
    background: linear-gradient(180deg, #35250e, #1a1106);
    box-shadow:
      inset 0 2px 12px rgba(255, 224, 128, 0.16),
      0 0 28px rgba(246, 206, 98, 0.45);
  }
  .pyl-tile.bonus-tile {
    border-color: rgba(255, 224, 128, 0.45);
    background: linear-gradient(180deg, rgba(84, 62, 20, 0.78), rgba(32, 22, 9, 0.94));
    opacity: 0.65;
  }
  .pyl-tile.bonus-tile .pyl-lbl {
    color: #fae6a2;
  }
  .bonus-launch {
    padding: 9px 11px;
    margin-bottom: 10px;
    border-radius: 9px;
    background: linear-gradient(90deg, rgba(246, 206, 98, 0.22), rgba(111, 214, 132, 0.15));
    border: 1.5px solid #ffe082;
    font-size: 0.78rem;
    color: #fff6cf;
    box-shadow: 0 0 18px rgba(246, 206, 98, 0.24);
  }
  .bl-copy {
    display: flex;
    flex-direction: column;
    gap: 3px;
    line-height: 1.35;
  }
  .bl-copy b { color: #ffe488; }
  .bl-copy span { color: #f6ead2; font-size: 0.74rem; }
  .bonus-spin-btn {
    width: 100%;
    padding: 11px 16px;
    font-size: 0.92rem;
    font-weight: 800;
    letter-spacing: 0.03em;
    border-radius: 9px;
    background: linear-gradient(180deg, #ffe58f, #d69c24);
    color: #1c1205;
    border: 1px solid #fff0b8;
    box-shadow: 0 0 22px rgba(246, 206, 98, 0.45);
  }
  .bonus-won {
    padding: 8px 10px;
    margin-bottom: 10px;
    border-radius: 9px;
    background: linear-gradient(90deg, rgba(246, 206, 98, 0.2), rgba(111, 214, 132, 0.18));
    border: 1.5px solid rgba(255, 226, 133, 0.75);
    font-size: 0.8rem;
    line-height: 1.4;
    color: #fff7d6;
    animation: fadeQuick 0.25s ease-out;
  }
  .bonus-won b { color: #ffe488; }
  @keyframes kBlink { from { opacity: 0.35; } to { opacity: 1; } }
  .rev-badge {
    width: 60px;
    height: 60px;
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .rev-badge svg {
    width: 100%;
    height: 100%;
  }
  .rev-badge.ready svg {
    animation: badgePop 0.35s cubic-bezier(0.2, 1.4, 0.4, 1) forwards;
  }
  .spin-sun {
    animation: spinSlow 1.6s linear infinite;
  }
  @keyframes spinSlow { to { transform: rotate(360deg); } }
  @keyframes badgePop {
    from { opacity: 0.3; transform: scale(1.45) rotate(-10deg); }
    to { opacity: 1; transform: scale(1) rotate(0deg); }
  }
  .medallion.gold { filter: drop-shadow(0 0 12px rgba(250, 212, 108, 0.65)); }
  .medallion.crimson { filter: drop-shadow(0 0 12px rgba(224, 68, 56, 0.72)); }
  .rev-quote {
    margin: 0 0 10px;
    font-size: 0.9rem;
    line-height: 1.45;
    color: var(--text);
  }
  .rev-outcome {
    animation: fadeQuick 0.22s ease-out forwards;
  }
  .rev-outcome .sub {
    margin: 0 0 10px;
  }
  .rev-rolling {
    text-align: center;
    font-style: italic;
    font-size: 0.84rem;
    color: var(--gold);
    padding: 14px 0 8px;
    opacity: 0.9;
  }
  .pot-strip {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
    padding: 7px 10px;
    margin-bottom: 10px;
    border-radius: 8px;
    background: rgba(227, 179, 65, 0.09);
    border: 1px solid rgba(227, 179, 65, 0.3);
    font-size: 0.76rem;
    color: var(--text);
  }
  .pot-strip b { color: var(--gold); }
  .pot-strip small { color: #ffc896; font-size: 0.72rem; }
  .reveal.hit h2 { color: var(--gold); text-shadow: 0 0 16px rgba(227, 179, 65, 0.45); }
  .reveal.flop h2 { color: #ff7a6b; }
  .modal:has(.reveal.hit) { box-shadow: 0 0 56px rgba(227, 179, 65, 0.32); }
  .modal:has(.reveal.flop) { box-shadow: 0 0 56px rgba(224, 86, 75, 0.32); animation: settle 0.25s ease-out, flinch 0.36s ease-in-out; }
  @keyframes fadeQuick { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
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
  .pyl-frame {
    position: relative;
    padding: 7px 7px 8px;
    margin: 0 0 12px;
    border-radius: 12px;
    background: linear-gradient(180deg, #241912, #140e0b);
    border: 1.5px solid #8a6420;
    box-shadow:
      inset 0 2px 10px rgba(0, 0, 0, 0.75),
      0 6px 18px rgba(0, 0, 0, 0.45);
  }
  .pyl-frame.spinning {
    border-color: #e3b341;
    box-shadow:
      inset 0 2px 10px rgba(0, 0, 0, 0.75),
      0 0 20px rgba(227, 179, 65, 0.28);
  }
  .pyl-frame.busted {
    border-color: #d94136;
    background: linear-gradient(180deg, #2c1012, #15090a);
    box-shadow: 0 0 24px rgba(224, 60, 48, 0.38);
  }
  .pyl-bulbs {
    display: flex;
    justify-content: space-between;
    padding: 0 6px 6px;
  }
  .pyl-bulbs span {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: #59411b;
    transition: background 0.08s, box-shadow 0.08s;
  }
  .pyl-bulbs span.alt {
    background: #ffe899;
    box-shadow: 0 0 6px #fae094;
  }
  .pyl-frame.busted .pyl-bulbs span.alt {
    background: #ff6a57;
    box-shadow: 0 0 6px #ff453a;
  }
  .pyl-board {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 6px;
  }
  .pyl-tile {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    padding: 9px 3px 7px;
    border-radius: 8px;
    border: 1.5px solid rgba(227, 179, 65, 0.16);
    background: linear-gradient(180deg, rgba(44, 34, 24, 0.78), rgba(20, 14, 11, 0.92));
    opacity: 0.48;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
    transition: transform 0.06s ease, opacity 0.06s ease, box-shadow 0.08s ease;
  }
  .pyl-ico {
    font-size: 1.15rem;
    line-height: 1;
  }
  .pyl-lbl {
    font-size: 0.56rem;
    font-weight: 800;
    letter-spacing: 0.06em;
    color: var(--muted);
  }
  .pyl-tile.whammy {
    border-color: rgba(224, 72, 60, 0.55);
    background: repeating-linear-gradient(
      -45deg,
      rgba(95, 18, 18, 0.72),
      rgba(95, 18, 18, 0.72) 5px,
      rgba(55, 10, 12, 0.85) 5px,
      rgba(55, 10, 12, 0.85) 10px
    );
  }
  .pyl-tile.whammy .pyl-lbl {
    color: #ffb0a6;
  }
  .pyl-tile.miracle {
    border-color: rgba(250, 212, 108, 0.5);
    background: linear-gradient(180deg, rgba(105, 74, 18, 0.65), rgba(46, 30, 8, 0.88));
  }
  .pyl-tile.miracle .pyl-lbl {
    color: #ffe699;
  }
  .pyl-tile.lit {
    opacity: 1;
    transform: translateY(-2px) scale(1.06);
    border-color: #fff0b3;
    background: linear-gradient(180deg, rgba(246, 206, 98, 0.42), rgba(140, 96, 22, 0.62));
    box-shadow: 0 0 16px rgba(250, 212, 108, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.35);
  }
  .pyl-tile.lit .pyl-lbl {
    color: #fff;
  }
  .pyl-tile.whammy.lit {
    border-color: #ff7a6b;
    background: linear-gradient(180deg, rgba(224, 52, 40, 0.85), rgba(125, 18, 18, 0.95));
    box-shadow: 0 0 20px rgba(255, 72, 60, 0.88);
  }
  .pyl-tile.landed {
    opacity: 1;
    transform: scale(1.08);
    animation: pylPop 0.32s cubic-bezier(0.2, 1.4, 0.4, 1);
  }
  .redeem-banner {
    margin: 0 0 8px;
    padding: 7px 10px;
    border-radius: 9px;
    background: linear-gradient(90deg, rgba(111, 191, 115, 0.22), rgba(227, 179, 65, 0.22));
    border: 1px solid rgba(132, 224, 152, 0.55);
    color: #d7ffe0;
    font-size: 0.78rem;
    text-align: center;
    box-shadow: 0 0 14px rgba(111, 191, 115, 0.25);
  }
  .redeem-banner b {
    color: #fff3b8;
  }
  .redeem-hint {
    color: #a6f0b2 !important;
    margin-top: 2px;
  }
  @keyframes pylPop {
    0% { transform: scale(0.92); }
    55% { transform: scale(1.14); }
    100% { transform: scale(1.08); }
  }
  .pyl-actions {
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 4px;
  }
  .encore-btn {
    background: linear-gradient(180deg, #c94425, #8a1d1f);
    border: 1.5px solid #ffd26a;
    color: #fff9e6;
    font-weight: 800;
    box-shadow: 0 4px 14px rgba(201, 68, 37, 0.4);
    animation: encoreGlow 1.05s ease-in-out infinite alternate;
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
  .welcome-sub {
    margin: 4px 0 10px;
    font-size: 0.88rem;
  }
  .welcome-strip {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
    margin: 0 0 12px;
  }
  .welcome-strip > div {
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(227, 179, 65, 0.25);
    border-radius: 9px;
    padding: 8px 5px;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
  }
  .welcome-strip span {
    font-size: 1.2rem;
    line-height: 1.1;
  }
  .welcome-strip b {
    font-size: 0.72rem;
    color: #fae094;
  }
  .welcome-strip small {
    font-size: 0.62rem;
    color: var(--muted);
    line-height: 1.2;
  }
  .welcome-ask {
    margin: 0 0 8px;
    font-weight: 600;
    font-size: 0.86rem;
  }
  .welcome-note {
    margin-top: 8px;
    text-align: center;
    font-size: 0.68rem;
    color: var(--muted);
  }
  .tut-tip {
    margin: 6px 0 8px;
    padding: 6px 9px;
    border-radius: 8px;
    background: rgba(38, 29, 14, 0.9);
    border: 1px solid rgba(227, 179, 65, 0.55);
    font-size: 0.72rem;
    line-height: 1.35;
    color: #f6ead4;
    text-align: left;
  }
  .tut-tip b {
    color: #fae094;
  }
  .arc-banner {
    margin: -4px 0 10px;
    padding: 8px 11px;
    border-radius: 10px;
    background: linear-gradient(135deg, rgba(66, 48, 16, 0.92), rgba(28, 20, 12, 0.96));
    border: 1.2px solid rgba(246, 213, 122, 0.58);
  }
  .ab-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 3px;
  }
  .ab-tag {
    font-size: 0.6rem;
    font-weight: 900;
    letter-spacing: 0.1em;
    color: #1a1106;
    background: #f6d57a;
    padding: 1px 7px;
    border-radius: 4px;
  }
  .ab-dots {
    display: inline-flex;
    gap: 4px;
  }
  .ab-dots span {
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.16);
    border: 1px solid rgba(246, 213, 122, 0.45);
  }
  .ab-dots span.done {
    background: #6fbf73;
    border-color: #9be8b4;
  }
  .ab-dots span.now {
    background: #ffe082;
    box-shadow: 0 0 6px #ffe082;
  }
  .ab-who {
    font-size: 0.78rem;
    font-weight: 700;
    color: #fff3d2;
  }
  .arc-recap {
    margin: 0 0 10px;
    padding: 7px 10px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.04);
    border-left: 3px solid var(--gold);
    font-size: 0.76rem;
    font-style: italic;
    line-height: 1.4;
    color: #dfd0ba;
  }
  .ng-picker {
    margin-top: 10px;
    padding: 8px 10px;
    border-radius: 9px;
    background: rgba(255, 255, 255, 0.035);
    border: 1px solid rgba(227, 179, 65, 0.3);
  }
  .ng-k {
    font-size: 0.65rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--gold);
    margin-bottom: 6px;
  }
  .ng-pills {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 5px;
  }
  .ng-pill {
    padding: 6px 7px;
    border-radius: 7px;
    font-size: 0.74rem;
    font-weight: 700;
    border: 1px solid var(--line);
    background: var(--bg);
    color: var(--muted);
    text-align: center;
  }
  .ng-pill.on {
    border-color: var(--gold);
    background: rgba(227, 179, 65, 0.16);
    color: #fff3cf;
  }
  .ng-rule {
    margin-top: 6px;
    font-size: 0.72rem;
    line-height: 1.35;
    color: var(--muted);
  }
</style>
