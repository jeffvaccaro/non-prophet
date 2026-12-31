# Non-Prophet — Handoff

> For whoever (or whatever) picks this up next. Read this, then `DESIGN.md`, then
> `src/game/content.ts`.

## What this is

**Non-Prophet** is a satirical idle/clicker game about building a church to
"save souls." The Souls Saved counter is huge and front-and-center; it is a
vanity metric. The money is real. Underneath, the game keeps honest numbers the
pastor would rather not look at, and a hidden moral **Ledger** that St. Peter
reads at the end.

- **Tone:** cheeky, not mean. The target is the *business model* of American
  televangelism, never believers. Congregants are sympathetic; the pastor's
  gender is the player's; the writing is pronoun-neutral.
- **Platform:** web now (Svelte 5 + Vite + TypeScript, localStorage saves,
  responsive desktop 2-column split + mobile-first compact layout, live on
  GitHub Pages at https://jeffvaccaro.github.io/non-prophet/). Capacitor wrap
  for iOS/Android is the intended route.
- **Owner:** Jeff (@jeffvaccaro). The project folder is
  `C:\Users\jeffv\source\non-prophet`.

## How we got here (context)

### Session 1 — Dec 14, 2026 (original prototype & systems)
1. Idle/clicker genre; televangelist parody; **hidden morality** revealed at the
   end; mobile target; "prototype first, then build it out."
2. Added **managers** (AdCap-style auto-preachers → the *Staff* tab) and
   activity bars that speed up as you buy more.
3. "Unlock" the manager feature; **more scandals and good things**, randomized.
4. Make it fun for **women and men, religious and not** → title picker, neutral
   writing, women as agents in dilemmas, sincere path genuinely viable.
5. **Halo** on Souls Saved, **pitchfork** for Souls Lost; you can **lose money**
   (upkeep, scandals, a gamble) and **lose souls** (scandals, exodus, low faith);
   **Soul Booms** (rare / milestone 8× tap windows) announced by *Miracles*.
6. Ambiguous age ("Year N", not "age 30"); life runs **50–65 game-years**. Jeff
   explicitly rejected shortening the lifespan; late-game pacing uses a **ramp**
   (more events/dilemmas after year 20, late-life dilemmas, aging notes, Retire
   button from year 25).
7. **Interact with the scene**, not just a big button → tappable pastor, crowd,
   news van, Adversary, buildings; a passing **Collection Plate** to catch.
8. **Prestige** fleshed out (Spiritual Gifts shop, Comeback choice);
   **in-app notifications** (toasts + unread badge); more cheeky good/evil content.
9. **Souls should be serious too** → the "real count": lives actually changed /
   people actually harmed, shown privately and read by St. Peter.
10. A **preaching skill (Oratory)** and a **gossip** layer (Mail → the Grapevine).
11. Sundays should have **chance** ("Whammies"): hidden odds, a halo/pitchfork
    reveal, driven by Oratory and Buzz.

### Session 2 — Dec 15, 2026 (balance, replayability, UI, live events, art)
12. **Full-life Monte Carlo balance pass & bug fixes:**
    - Fixed `Thick Skin` (3-Grace perk now actually halves scandal damage),
      `The Opportunity` crypto gamble (now pays real net profit on wins instead
      of breaking even / losing 70%), Staff tab visibility at 30 congregants for
      Homiletics, and `ItemList` displaying `+X oratory/yr (up to Y%)` & `MAX`.
    - Capped Pastoral items (5 watches, 3 parsonages, 3 Escalade fleets, 3 jets,
      2 yachts; combined max ~35×) to kill the `$1e100+` exponential yacht loop.
    - Switched Grace to a **log curve + high-water mark (`graceEarned`)** and
      **decoupled** total Grace earned (always powers `+25%` income/growth +
      remnant) from unspent Grace (purely your Spiritual Gifts budget). Added
      a one-time unlock toast at 50 congregants and clearer Pastor/Modal copy.
    - Kept **Oratory** across same-life prestiges (`−8` confidence hit on a
      scandalous collapse at Heat ≥ 60); resets only on New Game+.
    - Reworked **Oratory** (proportional rust up to 3× faster when Staff carry
      the church, diminishing practice returns near 100%, 6 training tiers with
      soft ceilings 50%→96% so only preaching reaches 100%) and **Sunday gamble**
      odds (`0.24 + 0.50 × oratory/100 + buzz × 0.045 + mood ± 0.30`, flop
      `< 0.25`, hit `> 0.75`) so even high-Oratory Sundays stay a real gamble.
    - Adjusted endings: `SKIM_THRESHOLD = $500K`, `RICH_THRESHOLD = $50M`,
      `LEDGER_REAL_DEAL = 2000` so all 5 endings (*Saint*, *Real Deal*,
      *Televangelist*, *Fraud*, *Mediocrity*) are cleanly reachable.
    - Suppressed duplicate toasts for modal-driven results (news, dilemmas,
      apologies, comebacks), queued Sunday gossip until the Reveal closes, and
      widened ambient leaks to 80–150 s.
13. **Build / Spend reorg & 14 new items (29 → 43 items):**
    - **Build** now holds **Church** (*Folding Chairs* max 10 → unlocks *Pews* →
      *Coffee Bar* → *Stage Lighting* → *Concert Sound* → *Parking Lot* →
      *Bookstore* → *Sanctuary Expansion* → *Satellite Campus* → *Worship Arena*),
      **Outreach** (*Door-to-Door Flyers* → *Praise Band* → *Jumbotron* →
      *Hotline* → *Devotional Podcast* → *Book Deal* → *TV Broadcast* → *24/7
      Faith Network*), and **Staff** (5 auto-preachers incl. *Campus Teaching
      Team* + 6 Oratory training tiers).
    - **Spend** is now the stark moral fork: **Ministry** (added capstone
      *Community Health Wing*) vs. **Pastoral** (added *Ministry Fleet*).
    - Removed decorative progress bars & icon wiggle from static **Church**
      items (and `Watch`); synced Staff bars to real `1 / preaches-per-sec`.
14. **UI scroll reduction:** Responsive **2-column split** on desktop (`≥ 840px`:
    sticky stage on left, scrollable shop/mail/pastor on right); compact header,
    horizontal pill Preach button, sticky Tabs+Wallet, and inline mini-Preach on
    mobile/narrow viewports.
15. **Sermons & choices replayability:**
    - Expanded catalog from **23 → 48 sermons** (including situational sermons
      for Jet, TV, Podcast, Parking, High Heat, Low Faith) with an 18-card
      anti-repeat deck, **10 Special Sunday Occasions** (~45% of Sundays:
      Easter, Christmas Eve, Rainy Sunday, Big Donor, Bring-a-Friend, Livestream,
      Reporter, Revival Night, Youth Takeover, Three-Day Weekend), and **tone
      fatigue** for preaching the same tone 3 Sundays running.
    - Hid pre-choice stat hints on **Dilemmas**, **Comebacks**, and **Inbox**
      replies so every choice reads like a real judgment call (showing visible
      fallout *after* you commit, just like Sundays).
16. **Actionable Mail (Pastor's Inbox):** 14 non-blocking inbox letters/emails/
    reviews with 2 inline reply choices at the top of Mail; Mail tab badge now
    counts unanswered inbox messages.
17. **Soul Boom PBs + live traps & passing scene events:**
    - Live tap counter & **`🏆 NEW PB!`** flash in the Soul Boom banner, with
      all-time Boom PB / peak CPS / lifetime preaches persisted on the Pastor tab.
    - Pulpit traps (**Hot Mic** 5 s red "don't tap!" & **Moment of Silence** 5 s
      indigo hold-still bonus), triggered sooner if sustained ≥14 taps/s detects
      an auto-clicker.
    - Passing scene events alongside the Collection Plate: **VIP Gold Sedan**
      (tap for cash + members), **Ambush Reporter** (Heat ≥ 25, tap to fend off
      or take +8 Heat), and **Smoky Bait Envelope** (Temptation ≥ 15, bait vs.
      resist).
18. **Scene art overhaul (Jeff approved all 5 tiers!):**
    - Generated 5 cohesive 16:9 WPA/Art Deco screenprint backdrops
      (`public/art/tier0.jpg` – `tier4.jpg`: Strip Mall → Chapel → Church →
      Megachurch → Mega-Campus) with live marquee text on Tier 0 and twin
      Jumbotron readouts on Tier 3.
    - Fixed crowd blinking on Preach (quantized bob tiers, keyed loops, removed
      live `feTurbulence` repaint) and upgraded all foreground SVG sprites
      (pastor with stole, 6 varied crowd styles with sidewalk shadows, News 4
      van, trench-coat reporter, dapper Adversary, swept-wing jet, yacht,
      outreach canopy).

### Session 2 (Wave 2) — Dec 15, 2026 (earned tiers, lose states, audio, swoopers, residences)
19. **Original irreverent megachurch content & UX polish:**
    - Added 100% original satire (no borrowed TV character names/quotes/plots):
      *Indoor Pyrotechnics* item (44 items total), 8 sermons (**56 total**), 5
      dilemmas (**26 total**), 5 scandals, 3 inbox templates (**17 total**), 3
      miracles, 4 church names, and punchier reveal buttons.
    - Moved Hot Mic / Moment of Silence / Soul Boom banners **below** the Preach
      button so tapping never shifts the button mid-click.
    - Tightened Oratory climb (starts at 25, slower trainings with 48%–94% caps,
      steeper diminishing headroom, stronger rust).
    - Upgraded Welcome screen: blank names blocked, `Enter` submits, `🎲` random
      stage-name generator (`STAGE_NAMES`), custom dark-gold dropdown with **20
      wilder gender-neutral titles**, and unified global sans-serif typography
      (`--font`) across the whole app.
20. **Pastor Residence art (5 of 6):**
    - Generated matching WPA/Art Deco residences (`public/art/home0..3.jpg`,
      `home5.jpg`) wired into `Pastor.svelte`; Tier 4 (*The Compound*) uses an
      Art Deco SVG fallback until image-gen quota resets.
21. **Egg, Inc.-style fast swoopers, modern VIP SUV & Souls Saved rebalance:**
    - Replaced slow floating plate with fast random-trajectory **Golden Carrier
      Dove** and **Elite Broadcast Drone** swoopers across 5 flight paths
      (sweeping arcs, top dive-bombs, rising diagonal launches, cubic S-curves,
      boomerang loops) with wide speed variance (`1.4s–4.8s`), dynamic easing,
      and weighted payout tiers (small pocket change up to rare **HUGE** &
      **MEGA JACKPOT** hits).
    - Replaced the old two-tone sedan with a **modern blacked-out luxury VIP
      SUV** (bidirectional entry + Whale donor rolls) and bidirectional Smoky
      Bait Envelopes.
    - Rebalanced Souls Saved to sublinear `1 + √congregation × 0.25`,
      `√milestoneMult` on soul stats, passive `0.02`, staff soul factor `0.4×`.
22. **Churchy Web Audio engine + studio coin/chime samples:**
    - Built procedural cathedral reverb (`ConvolverNode`), additive pipe-organ
      drawbars (escalating Tier 0→4), bronze church bells, and full **3-to-5
      chord progressions**: radiant high-octave Praise (`C5–C6` + sparkling
      bells) vs. low brooding Gothic D-minor Dark (`D2–D4` + funeral bells).
    - Added configurable **`🔊` Audio Settings** popover (Volume slider, Mute
      all, Organ, Bells/events, Preach clicks **OFF by default**, and Money sound
      picker: **Coins** / **Clink** via studio Mixkit samples in `public/audio/`,
      with **Chime** wired specifically to catching flying doves/drones).
23. **Four thematic lose conditions:**
    - **The Indictment (3 Strikes):** Forced Heat-100 collapses track strikes
      (`⚠ 1/3` → `⚠ FINAL`); a 3rd collapse triggers immediate federal indictment.
      (Voluntary clean prestiges never add a strike.)
    - **The Padlock (Foreclosure):** `$0` cash + negative net/s starts a 45 s
      countdown.
    - **Hostile Takeover:** 100% Temptation for 30 s hands the deed to the
      Adversary.
    - **The Closed Sign (Empty Room):** After Year 2 (peak ≥ 20), 0% Faith and
      ≤ 2 members for 30 s closes the church.
    - Live red warning countdowns render below Preach; losses play a 5-chord
      Requiem funeral march, log with a **`DEFEATED`** badge in Hall of Pastors,
      and keep unlocked Spiritual Gifts on *Start a new life*.
24. **Earned 5-tier Church Building progression (`BUILDING_TIERS`):**
    - Replaced passive `log10(capacity)` tier flipping with explicit venue
      upgrades (**Strip-Mall Storefront → Neighborhood Chapel → Brick Community
      Church → The Megachurch → Global Campus**).
    - Earned 5-tier Church Building progression (`BUILDING_TIERS`), 4 lose
      conditions, churchy audio, swoopers, VIP SUV, residence art, and GitHub
      Pages auto-deploy at https://jeffvaccaro.github.io/non-prophet/.

### Session 2 (Wave 3) — Dec 15, 2026 ("The Other Side", Leaderboard, Blessings Store)
25. **New Game+ — "The Other Side" (Rival Mode):**
    - Unlocks permanently after ending a life as **The Fraud**, **The
      Indictment**, or **Hostile Takeover** (launchable from the Reckoning
      screen or Pastor → Profile).
    - Run the flashy rival dome across the highway against an AI neighbor church
      (`Pastor Ruth`, `Rev. Miller`, `Sister Alvarez`, `Pastor Okafor`), with 3
      live poaching Exodus moves (`Highway Billboard`, `Counter-Program`, `Poach
      Band`), crimson-obsidian theme, Temptation boosting draw instead of
      draining/taking over, and 2 bespoke endings (**Regional Vice President**
      and **The Prodigal Rival**).
26. **Shared Leaderboard + Shareable Result Cards + Backend Kit:**
    - Added **Pastor → Board** (`src/components/Leaderboard.svelte`,
      `src/game/leaderboard.ts`) with 5 categories (*Most Saved*, *Real Deals*,
      *Most Kept*, *Most Lost*, *Fastest Crash*), Weekly / All-Time toggle,
      anonymous device ID, local + community-seeded fallback, and one-click
      clipboard **Share** cards on Reckoning, Hall of Pastors, and Leaderboard.
    - Connected live **Supabase** global leaderboard (`kxxrqfutsazddegvzjoi`)
      with RLS + explicit `anon` grants and `sb_publishable_` key support.
27. **Blessings Store (Earthly QoL Perks + Cosmetics) & Year-10 Collection Plate:**
    - Added **Pastor → Blessings** (`src/components/Blessings.svelte`,
      `src/game/cosmetics.svelte.ts`) with 8 permanent quality-of-life perks
      (active across all lives regardless of equipped visual look, never selling
      raw Grace, souls, or cash): **Neon Halo** (20% slower Doves/Drones +
      larger hitbox), **Sunburst Crown** (25s Soul Booms), **Prism Halo** (80%
      offline collection), **24K Gold Pitchfork** (instant *The Other Side*
      unlock + −20% Poach cooldowns), **Executive Obsidian Fork** (−25% Rebuke &
      Press Conference cooldowns), **Midnight Stained Glass** (−15% Faith decay
      + +15% Oratory gain), **Red Velvet Auditorium** (+15% Dove/Drone/VIP SUV
      payouts), and **Supporter Thank-You Note** (`1×/2×` Game Speed toggle in
      Header + certificate + `✨` badge + dry St. Peter roast line at Reckoning).
    - Added one-time Year-10 satirical **Collection Plate** modal (free preview
      unlock for friends; `checkoutUrl` ready for Stripe later).

Things Jeff said no to or that got reverted:
- Shortening the lifespan below 50 years.
- A URL `?reset` param — it wiped a live 35-year run on a reload. **Removed.**
  The footer Reset button (with confirm) is the only way to erase a save.
- Showing pre-choice stat spoilers on Sermons, Dilemmas, Comebacks, or Inbox
  replies.
- Progress bars on static Church building upgrades.
- Resetting Oratory on same-life prestige.

## Where the code is

```
public/art/
  tier0.jpg .. tier4.jpg  5 WPA/Art Deco painted sanctuary backdrops (16:9)
  home0..5.jpg            All 6 WPA/Art Deco painted Pastor residences (16:9)
public/audio/
  coins-short.mp3         Mixkit royalty-free Coins spend SFX (default)
  coins-clink.mp3         Mixkit royalty-free Clink spend SFX (alternate)
  coin-chime.mp3          Mixkit royalty-free Chime SFX for catching flying doves/drones
src/
  main.ts                 mount
  App.svelte              responsive 2-col desktop / compact mobile shell, tabs, wallet, mini-preach
  app.css                 global styles (+ ≥840px split & ≤340px narrow-panel rules, unified --font)
  game/
    types.ts              all content/data types (items, building tiers, sermons, occasions, inbox, flyers, endings)
    content.ts            ALL writing + numbers: 5 building tiers, 44 items, 56 sermons, 10 occasions, 17 inbox
                          templates, 26 dilemmas, 36 events, 11 perks, comebacks, 9 endings (5 full + 4 loss), etc.
    state.svelte.ts       Svelte 5 runes engine: tick loop, computeStats, building tiers, 4 lose states & timers,
                          live traps, swoopers, scene events, inbox, prestige, Sunday roll, reckoning, save/load
    sound.ts              Web Audio cathedral reverb, 3-5 chord Praise/Dark pipe organ, bells, AudioSettings prefs,
                          studio coin/chime sample loader
    ui.svelte.ts          shared tab state (Build: church/generator/staff; Spend: ministry/pastoral)
    format.ts             fmt / money / whole / pct
  components/
    Header.svelte         souls (halo) / souls lost (pitchfork) / cash / congregation / Faith·Heat(strikes)·Oratory + Audio popover
    Sanctuary.svelte      earned-tier backdrops + illustrated SVG sprites, fast swoopers, modern VIP SUV, hotspots
    Pulpit.svelte         Preach button, Boom PB, Hot Mic / Silence & red loss countdown banners (below button)
    ItemList.svelte       venue Move Up card (Church tab), shop rows, lock hints, smart cycle bars, MAX state
    Pastor.svelte         painted residence, net worth, real count, Oratory + PBs, decoupled Grace + Gifts, Hall (w/ DEFEATED badges)
    Mail.svelte           Pastor's Inbox (actionable letters) + Grapevine readout + filterable feed
    Modal.svelte          welcome (20 titles + randomizer), Sunday + Occasion, Reveal, dilemmas, news, forgive (w/ strikes), reckoning/loss
    Toasts.svelte         bottom-anchored notifications (queues while modals are open; suppresses dupes)
DESIGN.md                 design spec with current formulas and ending conditions (keep it current)
```

Commands: `npm run dev` (http://localhost:5173), `npm run check` (svelte-check +
tsc — run after every change), `npm run build`.

Dev hooks: `?speed=N` time multiplier; `window.np` is the game object in the
console (`np.s` state, `np.stats` derived). `np.content` has ITEMS/SERMONS/DILEMMAS/EVENTS.

## Core systems in one screen

- **Resources:** Souls Saved (vanity + small growth bonus), Souls Lost
  (Adversary's share), Cash, Congregation/Capacity, Faith (0–100, quadratic
  decay), Wallet (hidden avg giving), Heat (scandal pressure), Grace (prestige
  currency — `graceEarned` powers `+25%` multiplier & remnant; `grace` is spent
  on permanent Spiritual Gifts without lowering multiplier), Temptation (0–100),
  Oratory (0–100, proportional rust & soft training ceilings), Buzz (−3..+3),
  the hidden Ledger, and the real count: lives / harmed.
- **Loop:** tap or let staff preach → tithes → **Build** (Church / Outreach /
  Staff) → **Spend** (Ministry vs. Pastoral) → survive Heat, pulpit traps,
  passing scene events, and inbox letters → Ask Forgiveness (prestige at 50+
  congregants or forced at Heat 100) → Reckoning at year 50–65 or Retire from 25.
- **Sunday:** every 50 taps or 90 s. Three cards (distinct tones, 18-card
  anti-repeat memory, 48 sermons incl. situational ones), ~45% Special Occasion
  banner, no stat hints, tone fatigue at 3× same tone. Roll =
  `0.24 + 0.50 × oratory/100 + buzz × 0.045 + mood + occasion ± 0.30` → flop /
  fine / hit → stamp reveal. Adversary steals hits at Temptation ≥ 30. Rare
  face-down "Off the cuff" card.
- **Endings:** Fraud / Real Deal (`Ledger ≥ +2000`, `≥ $50M`, `< $500K` net
  worth) / Saint (`Ledger ≥ +500`, `< $500K` net worth) / Televangelist /
  Mediocrity.

## What's left / roadmap

### Shipped through v3.8 (Dec 20, 2026 — Feature-Complete Release Candidate!)
- **v3.8 — ✅ THEATRICAL ENDING OVERHAUL + INTERACTIVE OFFLINE + TELETHON + MATH FIX:**
  - **Lost Souls Redemption Math Fix:** Deferred `reclaimLostSouls()` to fire at the exact instant the 1.1s Press Your Luck spin lands (`commitRevealSound()`), eliminated stale cumulative banners across Encore chains, and added an exact 1-to-1 before→after receipt (`Souls Lost: X → Y (−Z won back!)`).
  - **Farewell Service & Theatrical 3-Beat Gatekeeper Ending:** Added a 3-choice **Farewell Service** crossroads (*Pass the Torch Quietly*, *One Last Global Stadium Broadcast*, *Liquidate & Belize*) before The Final Audit; painted full-bleed Art Deco Gatekeeper Audit Desk banners (`public/art/gates-good.jpg` & `gates-bad.jpg`); staggered 3-beat reveal with slamming **VERDICT STAMP**, plus Trophy Shelf `X/17` progress and a locked-ending teaser for the next life.
  - **Interactive Offline Welcome-Back & Smart Alerts:** Added 12 rotating Associate Pastor Status Notes, an optional **🎲 Press Your Luck (2× Cash!)** gamble on offline collections, a free **10-second Welcome-Back Soul Boom** when away ≥ 15 min, 100%-vault-full-only native reminders (`native.ts`), and an in-app **Offline vault-full alerts** toggle in `🔊`.
  - **Visual Prestige Preview & Late-Game Live Telethon:** Upgraded `Ask Forgiveness` modal with a clear Before→After `×Mult` / `+Grace` / kept-forever / next-gift preview card, and added a rare late-game **`📺 LIVE TELETHON`** 15-second pledge-thermometer burst event (Chapter 5 / Tier 2+) for massive cash, `−18 Heat`, and a 12s Boom.
- **v3.7–v3.7.2 — ✅ ILLUSTRATED SPRITE PACK + PAINTED CONGREGATION/SEATS + DEVIL MODE OVERHAUL + PLAY STORE KIT:**
  - **Illustrated Transparent Sprite Pack (`public/art/`):** Replaced flat SVG figures/fly-bys with cohesive painterly Art Deco transparent PNG cutouts matching `stage0–4.jpg`: `leader-idle.png` & `leader-preach.png` (swapping live on Preach taps behind the pulpit), `adversary.png`, `vip-donor.png`, `reporter.png`, `fly-dove.png`, `fly-drone.png`, and `fly-cam.png`.
  - **Devil Mode Visual Overhaul (`DevilMode.svelte`):** Custom-painted Crimson Backstage / Corrupted Sanctuary backdrop (`public/art/devil-stage.jpg`) + illustrated Adversary sprite + **60 FPS HTML5 `<canvas>` FX engine** (rising glowing embers, drifting dark crimson smoke, pulsing Adversary aura, and crimson-gold lightning strikes on Exodus Strikes!).
  - **Dev Sound Previews Hidden for Production (`Header.svelte`):** `Preview sermon` and `Preview music & endings` are now gated behind `import.meta.env.DEV` (or `?dev=1`), so Play Store & public players discover every reaction and Easter egg stinger as a genuine surprise.
  - **Google Play Store Launch Kit:** Hosted Privacy Policy (`public/privacy.html` → `https://jeffvaccaro.github.io/non-prophet/privacy.html`), exact `1024×500` Feature Graphic (`public/art/play-feature-graphic.jpg`), `android/app/build.gradle` release signing config (`keystore.properties` gitignored) + `versionCode 2` / `versionName "3.7.0"`, and complete step-by-step `PLAY_STORE_GUIDE.md`.

### Shipped through v3.6.1 (Dec 19, 2026)
- **v2.0 (`V2_ROADMAP.md`) — ✅ ALL 5 PHASES SHIPPED:** Dynamic truthful Gatekeeper Final Audit (`deeds` + `composeReckoningLines()`), universal Spiritual Empire tone pass, 5-chapter story progression, 8h/12h offline mobile loop, and Devil Mode dilemmas/orbs/callouts.
- **v2.1–v2.4 — ✅ MOBILE, FRIENDS, MONETIZATION & CLOUD APK:**
  - Universal golden Art Deco 8-pointed sunburst star symbology everywhere (`✦` / `🏛️`, custom sunburst app icon, splash screens, favicon, Sunday seal — zero crosses anywhere).
  - Private Group Leaderboards (`?room=CODE`), portable `NP1:...` Save Backup Export/Import, unified `billing.ts` (Apple 3.1.1 safe: native builds never fall back to Stripe/Preview), `$3.99` All-Access Bundle + Restore Purchases, full pre-mobile code review hardening, and Capacitor 7 Android/iOS packaging with automated GitHub Actions APK builds (`https://github.com/jeffvaccaro/non-prophet/releases/download/android-latest/Non-Prophet-debug.apk`).
- **v2.5 — ✅ S24 ULTRA PLAYABILITY & ENGAGEMENT:**
  - 4-finger strumming touch lock (`touch-action: none` + `preventDefault()`) & wide ergonomic Preach/Whisper bars; fixed false-positive anti-bot traps (`≥28/s` sustained 3s); 5 varied Pulpit Events (Hot Mic, Silence, Standing Ovation, Mic Feedback, Live Broadcast Cue); Fervor combo; Board Goals (`src/game/goals.ts`); Sermon Crowd Vibe ("Read the Room").
- **v2.6 — ✅ REAL AUDIO & CROWD REACTIONS:**
  - Bundled 12 compressed Mixkit SFX clips (`public/audio/`): venue-scaled Hit applause & arena roar, 15s continuous Fine applause, 3 rotating Flop comedy reveals (throat clear + 2 soft distant crickets, sad trombone + cough + tiny chirp, gothic lament + slow clap), vinyl record scratch for Stolen Hits, per-tone Hit stingers, and Fervor/Pulpit cues. (Removed procedural background ambience per Jeff's feedback.)
- **v3.0–v3.1 — ✅ LIVING INTERIOR SANCTUARY + 60 FPS CANVAS FX:**
  - 5 custom-painted interior stages (`public/art/stage0.jpg`–`stage4.jpg`: Strip Mall → Chapel → Sanctuary → Megachurch Arena → Global Mega-Campus Dome).
  - 60 FPS HTML5 `<canvas>` soft feathered volumetric spotlights, stage mist, dust motes, Preach radial sunburst bloom, and physics spark-particle pyro fountains.
  - Growing seating rows (folding chairs → wooden pews → plush arena benches + balcony crowd) with backlit golden rim-lit audience silhouettes & animated gesturing leader.
  - 3 indoor swooping fly-bys (`dove`, `drone`, `cam`) with 3 color-coded reward types: **Cash** (`$`), **PR Heat-Drop + Cash** (`🧊 −9..−20 Heat`), and **Revival Souls Surge + Cash** (`✦`).
- **v3.2–v3.2.1 — ✅ TIMED 2:00 DEVIL HEIST + LIVE HAUNTS + ×5 FERVOR:**
  - Shortened & rebalanced Devil Mode into an electric **2:00 timed arcade heist** (`CONTRACT_SECONDS = 120`, pulsing urgent countdown under `0:20`).
  - Added Supabase `public.devil_raids` table (RLS enabled, 0 security lints) + 1-hour per-target anti-grief cooldown, 24h **`🔱 Haunted by [You]`** leaderboard stamps, 1-tap **`🔱 Raid`** buttons, and incoming friend raid alerts.
  - Extended Fervor combo up to **`×5 MAX!`** (`×1.5 → ×2 → ×3 → ×4 → ×5`) with rising musical pitch every tier.
- **v3.3–v3.4.1 — ✅ PRESS YOUR LUCK SERMONS + SONG EASTER EGGS + 19 ENDINGS:**
  - Rebuilt Sunday Reveal into an Art Deco **"No Whammies!" Press Your Luck** 5-tile studio marquee board with chasing bulbs, game-show ticks, diagonal hazard WHAMMY tiles, Safe Pot banner, and **`🎲 Encore!`** double-or-nothing spins (`2× → 3.5× → 6× + 16s Boom`).
  - Added original satirical song homages: **Tenacious D (*Tribute*)** (`"Just a Tribute"` sermon + `"The Shiny Stranger on the Highway"` dilemma + `headliner` ending) and **Taylor Swift (*Patient Zero*)** (`"Patient Zero"` sermon + `"Under the Halo"` dilemma + custom Halo+Shoulder-Devil medallion + `patient_zero` ending).
  - Expanded Gatekeeper Endings from **9 → 17 collectible endings (19 `EndingId`s incl. Other Side)** with dynamic `composeReckoningLines()` and tap-to-reveal Trophy Shelf riddles on `Pastor.svelte`.
- **v3.5–v3.5.2 — ✅ 3-TRACK GOALS + AUTO-FOCUS TOASTS + LIVE `⚡ BOOM CLICKS` BOARD:**
  - Expanded Board Goals (`src/game/goals.ts`) to **3 simultaneous tracks** (48 handcrafted goals + endless stretch scaling across *Pulpit & Action*, *Empire & Stage*, and *Wildcards & Soul*), tap-to-expand **Goals Drawer**, and **Every-5-Goals Board Milestone Bonus**.
  - Interactive toasts & live events (VIP SUV, Ambush Reporter, Adversary Takeover, Soul Boom, Foreclosure, Empty Pews, actionable Pulpit Moments) now **auto-scroll smoothly back up to the Sanctuary & Preach button**, actionable toasts support **tap-to-jump**, and the sticky mobile wallet shows pulsing **`↑ VIP!`** / **`↑ PRESS!`** / **`↑ CATCH!`** jump pills when scrolled down.
  - Added live **`⚡ Boom Clicks`** Leaderboard backed by Supabase `public.boom_records` (RLS enabled, 0 security lints, posts mid-run on new Boom records or 35+ click Booms), expanded `public.leaderboard` ending CHECK constraint to all 19 endings, and replaced cryptic `"PB"` copy with clear **`Best Boom` / `New Soul Boom Record!`** labels.
- **v3.6–v3.6.1 — ✅ DISTINCT ORIGINAL MUSIC STINGERS + MIRACLE SOUL REDEMPTION:**
  - Added 4 completely distinct, zero-overlap original musical stingers (`src/game/sound.ts`) with leak-proof `stopStings()` tracking all oscillators + samples:
    - **`🤘 Tribute`** (*Tenacious D rock-opera vibe*): Acoustic strums → snare fill → overdriven electric power chords + `guitarRiff` + stadium crowd (zero choir/bells).
    - **`😇😈 Halo`** (*Taylor Swift "Patient Zero" vibe*): Glassy modern pop synth plucks & finger snaps → vinyl cut → heavy 808 sub-bass drops + dark synth stabs + trap hi-hats (zero choir/guitars/bells).
    - **`✨ Choir`** (*Heartfelt endings*): Exclusive owner of `choirShine` + cathedral pipe organ + carillon bells.
    - **`🎺 Finale`** (*Showbiz/empire endings*): Pure brass fanfare (`fanfareHorns` + `brassTriumph`) + stadium applause.
  - Wired all 19 Gatekeeper endings to play their matching musical finale (`endingStinger()`), plus dev audition buttons in `🔊` (`Header.svelte`).
  - Added **Miracle Soul Redemption** on Press Your Luck sermons: landing a **`MIRACLE`** wins back **Lost Souls** straight into **Souls Saved** (`15%` initial → `25%` Encore #1 → `45%` Encore #2 → `75%` / `100%` Encore #3 Total Redemption!).

### Prioritized Next Steps (Post-Cooldown Art Pass & Google Play Store Launch)
1. **Illustrated Transparent Sprite Pack (image-gen quota resets ~3:28 PM MST / `22:28Z` Dec 19, 2026):**
   - Paint matching transparent PNG cutouts in the exact graphic-novel style of `stage0–4.jpg`:
     - **Leader Sprites (3 poses):** Charismatic idle, arms-thrown-wide preaching (swaps live on taps), and wide-eyed Hot Mic panic.
     - **Progressive Illustrated Crowd & Seat Layers:** 3–4 painted row layers (folding chairs → wooden pews → packed cheering arena rows) revealing progressively as seats & congregation grow.
     - **Painted Floating Objects & Swoopers:** Replace flat SVG fly-bys with shaded illustrated cutouts for Release Dove, Golden Offering Drone, Broadcast Spider-Cam, VIP Donor, Ambush Reporter, and Prayer Orbs + Canvas sparkle trails.
2. **Devil Mode Visual Overhaul:**
   - Paint a dedicated **Crimson Backstage / Corrupted Rival Sanctuary** backdrop + 60 FPS Canvas rising embers, drifting crimson smoke, thunder flashes on Scandals, and an illustrated sharp-suited Adversary sprite.
3. **⚠️ Pre-Launch Cleanup (REQUIRED before public Play Store / web launch!):**
   - **Hide Sound Preview Buttons in `Header.svelte`:** Jeff explicitly wants to **keep** the `Preview sermon` and `Preview music & endings` buttons in `🔊` while developing, and **hide them before going live** (e.g. gate behind `import.meta.env.DEV` or remove for production) so players discover the sermon reactions & Tribute/Halo/Ending music as a surprise!
   - **Verify `PRESS` button feel:** Jeff is testing the stationary `PRESS` photographer as-is (single tap, 60s cooldown) — only tweak if he asks after playtesting.
4. **Google Play Store Launch Path:**
   - Generate a release upload keystore (`.jks`, kept safely outside git) and configure Android release signing + versionCode/versionName bump (`android/app/build.gradle`) to build a signed **`.aab` (Android App Bundle)**.
   - Wire real **Google Play Billing** product SKUs in `src/game/billing.ts` (e.g. via `@revenuecat/purchases-capacitor` or Capacitor Play Billing plugin) for Blessings Store items + `$3.99` All-Access Bundle + Restore Purchases.
   - Prepare Google Play Console assets: 1024×500 Feature Graphic (matching Art Deco sunburst style), 4–6 phone screenshots (S24 Ultra / 1080×2400), public Privacy Policy page (can host at `jeffvaccaro.github.io/non-prophet/privacy.html`), Data Safety form (anonymous device ID + Supabase leaderboard scores), and IARC content rating questionnaire.
   - Start with Google Play **Closed Testing** (12 testers × 14 days for personal Play Console accounts), then promote to Production!

### Current Status (Dec 30, 2026): Live on Google Play, itch.io & Web!
- **Legal Entity & Branding:** `webdad3 Solutions LLC` (D&B legal name: `webdad3 Solutions L.L.C.`, D-U-N-S `138750269`, package/bundle ID `com.webdad3solutionsllc.nonprophet`), contact email `webdadsolutionsllc@gmail.com`, live company site `https://webdad3solutions.com` (Home, `/privacy`, `/support` all live on Google Sites; GitHub Pages `privacy.html` & `support.html` also synced).
- **Google Play Store (Android, LIVE across 178 regions!):**
  - https://play.google.com/store/apps/details?id=com.webdad3solutionsllc.nonprophet
  - `v3.14.0` (`versionCode 18`) is **LIVE** (approved in 24 min Dec 30); **`v3.15.2` (`versionCode 19`)** submitted & **In review** (Challenge Modes, PNG Audit/Roast Cards, Idle Strategy Balance, labeled `⏸ Pause` pill, and slower pause-aware readable toasts).
  - Merchant account + Ally bank verified, **15% service fee enrolled**, **License testing** enabled, HTTPS Website & Privacy URLs live, and all **9 One-Time Products (IAPs)** active via direct `@capgo/native-purchases@7.19.3`.
- **itch.io (LIVE & Playable In-Browser!):**
  - https://jeffvaccaro.itch.io/non-prophet (`v3.15.2` HTML5 embed with live Supabase leaderboard, cover image, 3 screenshots, and Google Play Android download link).
- **Web Preview (GitHub Pages, auto-deploys on `main`):**
  - https://jeffvaccaro.github.io/non-prophet/ (live at `v3.15.2`).
- **Apple App Store (iOS):**
  - **Apple Developer Organization ACTIVE Dec 31, 2026!** Team ID **`846B4GS29G`** (`webdad3 Solutions L.L.C.`, D-U-N-S `138750269`, Bundle ID `com.webdad3solutionsllc.nonprophet`, App Store Connect App ID **`6854858581`**, public Company Name `webdad3 Solutions LLC`, work email `jeff@webdad3solutions.com` -> `webdadsolutionsllc@gmail.com`).
  - **Signed iOS Build `3.15.2 (16)`** built on `macos-26` + **Xcode 26 (iOS 26 SDK)** via `.github/workflows/ios-testflight.yml` (all 7 signing & ASC API GitHub Secrets configured, private keys backed up locally in `C:\Users\jeffv\.nonprophet-apple-certs\`).
  - **App Store Connect Submission Ready (`Items Ready to Submit: 10`):** iOS Version **`3.15.2 (16)`** + all **9 Non-Consumable IAPs** (`np_bundle_all` through `np_theme_velvet`), 6 iPhone 6.9" screenshots, Age Rating `9+`, App Privacy Published, EU DSA Active, U.S. Form W-9 Active, Bank Account Processing, 174 countries/regions (China mainland excluded). Next: enroll in Apple Small Business Program (15% fee).

### Planned Post-Launch Multi-Version Roadmap
1. **Update 1 — `v3.12.3` (First Post-Approval Store Update + Apple Day-1 Launch — READY!):**
   - Already built in `v3.12.1`: 7-Step Rewarded Guided Tour, `🚨 Heat` clarity & tappable stat explainers, `?` Field Guide, scannable upgrade chips, and **Visual Ending Trophy Shelf** (Collector Hook).
   - **Built (`v3.12.2`–`v3.12.3`):** Unified Art Deco **Celestial Stewardship Audit (Form 1040-G)** folio in `src/components/Modal.svelte` with choreographed **3-beat courtroom reveal** (wood-and-ink `NOTED` rubber stamp slam + sound, mechanical odometer roll-up of Official Ledger / Lives Changed / People Harmed, rising celestial shimmer motes, and a dynamic personalized **`EXHIBIT A`** career highlight line!).
   - **Post-approval Play Console metadata update:** Switch Privacy Policy URL to `https://webdad3solutions.com/privacy` and Website URL to `https://webdad3solutions.com` (HTTPS).
2. **Update 2 — `v3.13.0` (Recurring Mini-Storylines — BUILT!):**
   - 3 connected, branching 3-part storylines in `src/game/storyArcs.ts` woven into the existing Dilemma + Mail + Form 1040-G `EXHIBIT A` pipeline (zero new menus, zero em dashes):
     - *The Beat Reporter* (Maya Lin · County Chronicle: Years 6, 16, 27)
     - *Rival Across the Highway* (Pastor Vance · Apex Life Center: Years 10, 20, 31, including an interactive 12s Revival Showdown Soul Boom!)
     - *The Whistleblower Accountant* (Arthur Pendelton, CPA: Years 12, 23, 35)
   - Dynamic *"Previously..."* recaps on Parts 2 & 3 react to your earlier choices, with chapter progress dots (`PART X OF 3`) and custom `EXHIBIT A` finale callouts!
3. **Update 3 — `v3.14.0` (Visual Polish & Stage Payoff — BUILT Dec 30, 2026 on `main`):**
   - 2.5-second **Venue Grand-Opening Reveal** (`ui.triggerGrandOpening` + `Sanctuary.svelte`): non-blocking ceremonial crimson ribbon snip, Art Deco Grand Opening marquee plaque, sweeping golden spotlights, and 72-piece Canvas confetti celebration on every `upgradeBuilding()`.
   - **Stage Visuals Reflecting Your Soul** (`Sanctuary.svelte`): Ministry (`ministry >= 2..3`) hangs twin Art Deco Community Outreach Banners, stacks wooden Care Crates on the stage edge, and adds warm golden sanctuary radiance when `ledger >= 75`; Pastoral (`pastoral >= 1..4`) adds gold-plated lectern trim, brass-and-crimson velvet VIP stanchion ropes, and periodic upper-window paparazzi camera flashes on Canvas (both appear together for *Patient Zero* contrast!).
   - **Devil Mode Visual Escalation** (`DevilMode.svelte`): 4-stage escalation at **25% / 50% / 75% Claimed** (`🔥 25% CORRUPTING`, `⚡ 50% FRACTURING`, `🌋 75% INFERNO`) with threshold lightning flash + stage tremor, pulsing crimson furnace floor underglow, progressive glowing molten stage fissures (`2 -> 4 -> 6` cracks), denser/faster rising embers, and periodic automatic crimson rafters lightning arcs at 75%+.
4. **Update 4 (`v3.15.0` to `v3.15.2`): Replayability, Share Cards & Calm Idle Pacing (BUILT & SUBMITTED Dec 30, 2026):**
   - Optional **New Game+ Challenge Modes** (`src/game/challenges.ts`, `state.svelte.ts`, `Pastor.svelte`, `Modal.svelte`, `Header.svelte`, `ItemList.svelte`):
     - *⏱️ 20-Year Sprint*: Final Audit at Year 20 (early Retire at Year 12), 1.8x crowd growth, 1.5x faster sermon cadence.
     - *🕊️ Vow of Poverty*: Pastoral luxuries & Pastor Cut locked at 0%, 1.5x Ministry Ledger & Lives Changed, +35% Heat cool-down.
     - *🎰 High Roller*: 2x Cash Income & 2x Heat Gain from scandals, grifts, and luxuries.
   - **Shareable PNG Image Cards** (`src/game/shareCard.ts` + `shareImageCard()`): offline-ready 1080x1350 Art Deco Canvas PNG renderer for both **Form 1040-G Celestial Audit Cards** (`🖼️ Share Card` on Final Reckoning) and **Devil Heist Roast Receipt Cards** (`🖼️ Roast Card` on Devil Mode endings), sharing via native OS share sheet or instant PNG download.
   - **Idle Strategy Balance & Reading Pace (`v3.15.1` to `v3.15.2`):** Buffed passive church tithes (`+67%`) & Staff auto-preach while moderating manual tap cash so upgrades drive the main economy; added labeled **`⏸ Pause` / `▶ Paused`** pill + gold Paused strip in `Header.svelte`, Mail Quiet Mode, 30s post-modal breather, slower dynamic 8 to 11.5s pause-aware queued toasts with inline `⏸` button (`Toasts.svelte`).
5. **Update 5 (`v3.16.0`): Upgrade Combos & The Rodney Homage (PLANNED):**
   - **Homage to Rodney (The Beer-Conversation Origin Easter Egg):** A special mid-game cameo Dilemma / Mail beat (around Year 8 or Tier 2) where your old bar-buddy **Rodney** texts you a photo of your church billboard (*"Wait, you actually did it?! Where's my 10%?"*) with 3 deadpan choices (name the parking lot after Rodney, make him Head of "Hospitality," or buy him a round and swear him to secrecy) plus a fun Form 1040-G `EXHIBIT A` nod.
   - **5 Discovery Upgrade Synergies ("Church Combos"):** Rewarding combo bonuses when specific pairs of upgrades are owned together (e.g., *Lobby Coffee Bar + Recovery Group* -> 2x Lives Changed; *Parking Lot + Youth Pastor* -> +35% Crowd Draw; *Private Jet + TV Broadcast* -> *"The Gemstone Package"* +25% Plate & +Heat; *Soup Kitchen + Food Pantry* -> extra Heat cool-down & Ledger; *Stage Lighting + Praise Band* -> faster Sermon charge), surfaced with a subtle active-combo badge so players feel rewarded for clever builds.
6. **Update 6 (`v3.17.0`): Optional Opt-In Rewarded Ads ("A Word From Our Sponsors", Post-Review Evaluation):**
   - Strictly **100% voluntary rewarded video ads only** (zero banners, zero forced popups), gated behind real download & review volume after launch.
   - Fits the satire naturally (*"A quick word from our local sponsors..."*): optional 2x offline cash button on Welcome Back, or optional 15-min Sponsor Break for a free 15s Soul Boom / -15 Heat. Supporters who own the All-Access Bundle claim bonuses ad-free.
   - Compliance checklist when enabled: flip *"Contains ads: Yes"* in Play Console & App Store Connect, add `app-ads.txt` to `webdad3solutions.com`, update Data Safety + iOS ATT consent + `privacy.html` + Year 10 Collection Plate copy.

### Supabase Database (`kxxrqfutsazddegvzjoi`)
- `public.leaderboard` — end-of-life Pastor & Other Side runs (`ending` CHECK supports all 19 `EndingId`s; RLS enabled, 0 security lints).
- `public.devil_raids` — 2:00 Devil Heist raids & 24h Leaderboard Haunts (RLS enabled, 0 security lints).
- `public.boom_records` — live mid-run `⚡ Boom Clicks` leaderboard records (RLS enabled, 0 security lints).

Smaller polish follow-ups:
- Save-version is 4; `load()` merges over `fresh()`, so adding fields stays safe.
  Bump `SAVE_VERSION` if changing field semantics.
- Consider an optional sound/settings drawer (mute, reduced motion, export/import
  save string for backup).
- Add a lightweight Playwright smoke test or keep the Monte Carlo balance sim
  script in-repo (`scripts/sim.ts`) for regression checks after future tweaks.

## Gotchas learned the hard way

- **Windows + PowerShell + non-ASCII:** piping text through PowerShell mangles
  emoji and em-dashes (`??`, `Ã—`, `âˆ’`). Write files from Node with
  `fs.writeFileSync(..., 'utf8')` or use the editor; never `Set-Content`.
- **Mixed CRLF/LF:** multi-line string replaces can miss on CRLF files;
  single-line anchors or regex `\r?\n` in Node scripts are safe.
- **Svelte HMR + engine state:** editing `state.svelte.ts` can leave a stale
  engine instance (`window.np` vs. components); always hard-reload (`Ctrl+Shift+R`).
- **Pause invariant:** simulation pauses while any modal is open. Keep that.
- **600 ms modal arming guard:** unprompted modals ignore taps for 600 ms so
  fast-tappers don't pick by accident.
- **No live SVG `feTurbulence` filters or unquantized CSS animation durations:**
  changing `animation-duration` on every tap resets CSS animations and causes
  the crowd to blink. Keep `bob` quantized and avoid per-frame filter repaints.

## Voice guide for new writing

Short sentences. Deadpan. Specific nouns (a beagle, a popcorn machine, four guys
named Josh). **Never use em dashes in game copy, UI labels, or store listings**
(use periods, commas, colons, parentheses, or middle dots `·` instead). Every item has a public *blurb* and a *truth* line; the gap is the
joke. The good options are never preachy — they're quiet and usually cost
money. The bad options are tempting and funny, and the consequence lands a beat
later. Mrs. Alvarez, Ruth, the Joshes, Dale, Dwayne, Brother Sky, and the man in
the very good suit are recurring; feel free to reuse them.

## Monetization Strategy

| IAP Type | Description | Price Range |
|----------|-------------|-------------|
| **Collection Plate / Tithe Jar** | One-time unlock or tip jar with minor cosmetic rewards | $0.99–$2.99 |
| **Blessings Store** | Cosmetic and flavor customization (themes, skins, halos) | $0.99–$1.99 |
| **Content Expansions** | New modes and packs (e.g., The Other Side, Election Year Pack) | $1.99–$2.99 |
| **All-Access Bundle** | One-time purchase for all current cosmetics and expansions | $3.99–$4.99 |

> **Note:** Never sell Grace, souls, or cash — it would contradict the thesis.
