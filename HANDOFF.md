# Non-Prophet — Handoff

> For whoever (or whatever) picks this up next. Read this, then `DESIGN.md`, then
> `src/game/content.ts`. *(Note: Dec 15 changes are currently uncommitted in the
> working tree — run `git status` before committing.)*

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
  responsive desktop 2-column split + mobile-first compact layout). Capacitor
  wrap for iOS/Android is the intended route.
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
      (pastor with stole, 6 varied crowd styles with sidewalk shadows, hammered
      brass collection plate with velvet/bills, sculpted VIP sedan, News 4 van,
      trench-coat reporter, dapper Adversary, swept-wing jet, yacht, outreach
      canopy).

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
src/
  main.ts                 mount
  App.svelte              responsive 2-col desktop / compact mobile shell, tabs, wallet, mini-preach
  app.css                 global styles (+ ≥840px split & ≤340px narrow-panel rules)
  game/
    types.ts              all content/data types (items, sermons, occasions, inbox, live events)
    content.ts            ALL writing + numbers: 43 items, 48 sermons, 10 occasions, 14 inbox
                          templates, 21 dilemmas, 31 events, 11 perks, comebacks, endings, etc.
    state.svelte.ts       Svelte 5 runes engine: tick loop, computeStats, actions, live traps,
                          scene events, inbox, prestige, Sunday roll, reckoning, save/load
    ui.svelte.ts          shared tab state (Build: church/generator/staff; Spend: ministry/pastoral)
    format.ts             fmt / money / whole / pct
  components/
    Header.svelte         souls (halo) / souls lost (pitchfork) / cash / congregation / Faith·Heat·Oratory bars
    Sanctuary.svelte      painted tier backdrops + illustrated SVG sprites, hotspots, passing events
    Pulpit.svelte         Preach button, Soul Boom PB banner, Hot Mic / Silence banners, floating text
    ItemList.svelte       shop rows (icons, lock hints, smart cycle bars, oratory caps, MAX state)
    Pastor.svelte         residence, net worth, real count, Oratory + Pulpit Records, decoupled Grace
                          + Spiritual Gifts, Pastor's Cut slider, rename, Retire, Hall of Pastors
    Mail.svelte           Pastor's Inbox (actionable letters) + Grapevine readout + filterable feed
    Modal.svelte          welcome, Sunday + Occasion banner, Reveal, dilemmas, news, forgive/apology/
                          comeback, offline, reckoning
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

Prioritized next steps:

1. **Commit & full human playthrough.** Commit the Dec 15 pass cleanly, then run
   a full 50-year human playthrough (and one greedy / prestige run) to feel out
   the new Oratory pacing, Hot Mic / Moment of Silence cadence, Inbox rhythm,
   and Tier 0→4 progression.
2. **Sound design.** Still completely silent. Web Audio synthesized SFX (no
   heavy files needed) for preach taps, collection plate clink, VIP horn, Hot
   Mic feedback buzz, Sunday reveal organ chord (getting richer/more expensive
   as you grow!), and Soul Boom fanfare — plus a mute toggle in Header/Footer.
3. **Matching art for Pastor Residences & Modals.** The 5 Sanctuary tiers now
   look illustrated, while the 6 Pastor residence tiers (`Pastor.svelte`: studio
   over laundromat → starter home → colonial → gated estate → Compound →
   undisclosed location) are still simple SVG rectangles. Matching WPA/Art Deco
   painted cards for the residences would unify the whole app.
4. **Prestige & New Game+ depth ("The Other Side").** Spiritual Gifts and
   visible-Ledger toggle exist; nothing yet makes a *second life* feel
   mechanically distinct. Proposal on the table: after a Fraud ending, unlock
   **The Other Side** (play the rival across the highway; exodus events become
   your moves against an AI pastor).
5. **Shared leaderboard.** Smallest viable backend: Supabase or Cloudflare
   Worker with one table matching `HallEntry` (name, church, ending, souls,
   lost, lives, harmed, personal, years, scandals), anonymous device id, weekly
   boards for Most Saved / Most Lost / Most Kept / Real Deals.
6. **Monetization.** Free through ~Year 10, then "The Collection Plate comes
   around once" ($0.99 one-time forever unlock framed like seed faith) +
   optional cosmetic **Blessings Store** (halo styles, steeple skins, thank-you
   note). Hard rule: **never sell Grace, souls, or cash.**
7. **Mobile packaging (Capacitor).** Wrap for iOS/Android, tune safe-area /
   haptic feedback on taps & Boom PBs, add local push notifications for offline
   collection / inbox letters, and audit touch targets on real phones.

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
named Josh). Every item has a public *blurb* and a *truth* line; the gap is the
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
