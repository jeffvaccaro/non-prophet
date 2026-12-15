# Non-Prophet — Handoff

> For whoever (or whatever) picks this up next. Read this, then `DESIGN.md`, then
> `src/game/content.ts`. Everything is committed on `main`; working tree is clean.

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
  mobile-first layout). Capacitor wrap for iOS/Android is the intended route.
- **Owner:** Jeff (@jeffvaccaro). The project folder is
  `C:\Users\jeffv\source\non-prophet`.

## How we got here (context)

One long design-and-build session, Dec 14 2026. Decisions Jeff made along the way,
in order, so you don't relitigate them:

1. Idle/clicker genre; televangelist parody; **hidden morality** revealed at the
   end; mobile target; "prototype first, then build it out."
2. Added **managers** (AdCap-style auto-preachers → the *Staff* tab) and asked for
   activity graphics that speed up as you buy more.
3. "Unlock" the manager feature; **more scandals and good things**, randomized.
4. Make it fun for **women and men, religious and not** → title picker, neutral
   writing, women as agents in dilemmas, sincere path genuinely viable.
5. **Halo** on Souls Saved, **pitchfork** for Souls Lost; you can **lose money**
   (upkeep, scandals, a gamble) and **lose souls** (scandals, exodus, low faith);
   **Soul Booms** (rare / milestone 8× tap windows) announced by *Miracles*.
6. Ambiguous age ("Year N", not "age 30"); life runs **50–65 game-years**. Jeff
   explicitly rejected shortening the lifespan; the fix for late-game boredom was
   a **ramp** (more events/dilemmas after year 20, late-life dilemmas, aging
   notes, a Retire button from year 25).
7. **Interact with the scene**, not just a big button → tappable pastor, crowd,
   news van, Adversary, buildings; a passing **Collection Plate** to catch.
8. **Prestige** fleshed out (Spiritual Gifts shop, Comeback choice);
   **in-app notifications** (toasts + unread badge); more cheeky good/evil content.
9. **Souls should be serious too** → the "real count": lives actually changed /
   people actually harmed, shown privately and read by St. Peter.
10. A **preaching skill (Oratory)** and a **gossip** layer (Mail → the Grapevine).
11. Sundays should have **chance** ("Whammies"): hidden odds, a halo/pitchfork
    reveal, driven by Oratory and Buzz.
12. Art: Jeff found the first SVG scene "childish"; it was restyled as a **vintage
    revival-poster / Art Deco** look (ink/sepia/cream/gold/plum, silhouettes,
    sunburst, day/night, grain). He later said figures were unreadable "dark
    objects" → they got skin tones and clothes. He has not yet said he loves it.

Things Jeff said no to or that got reverted:
- Shortening the lifespan below 50 years.
- A URL `?reset` param — it wiped a live 35-year run on a reload. **Removed.** The
  footer Reset button (with confirm) is the only way to erase a save. Don't add
  it back.

## Where the code is

```
src/
  main.ts                 mount
  App.svelte              shell: header, scene, pulpit, tabs, wallet strip, footer, modal, toasts
  app.css                 global styles (+ narrow-panel @media ≤340px)
  game/
    types.ts              all content/data types
    content.ts            ALL writing + numbers: items, sermons, gossip, dilemmas, events,
                          perks, comebacks, apologies, leaks, endings, tiers, miracles
    state.svelte.ts       the engine (Svelte 5 runes class). tick loop, computeStats,
                          actions, prestige, events, Sunday roll, reckoning, save/load
    ui.svelte.ts          shared tab state so the scene can deep-link into shops
    format.ts             fmt / money / whole / pct
  components/
    Header.svelte         souls (halo) / souls lost (pitchfork) / cash / congregation / Faith·Heat·Oratory bars
    Sanctuary.svelte      the animated SVG scene + hotspots + collection plate
    Pulpit.svelte         Preach button, boom banner, floating numbers
    ItemList.svelte       shop rows (icons, lock hints, activity bars, staff output)
    Pastor.svelte         residence, net worth, real count, Oratory, Grace + Spiritual Gifts,
                          the Pastor's Cut slider, rename, Retire, Hall of Pastors
    Mail.svelte           the Grapevine: "What they're saying", filters, sourced entries
    Modal.svelte          welcome, Sunday cards, Reveal, dilemmas, news, forgive/apology/comeback,
                          offline, reckoning
    Toasts.svelte         bottom-anchored notifications parsed from Mail
DESIGN.md                 the design spec with formulas and ending conditions (keep it current)
```

Commands: `npm run dev` (http://localhost:5173), `npm run check` (svelte-check +
tsc — run after every change; it has caught real bugs), `npm run build`.

Dev hooks: `?speed=N` time multiplier; `window.np` is the game object in the
console (`np.s` state, `np.stats` derived). `np.content` has ITEMS/SERMONS/DILEMMAS/EVENTS.

## Core systems in one screen

- **Resources:** Souls Saved (vanity + small growth bonus), Souls Lost
  (Adversary's share), Cash, Congregation/Capacity, Faith (0–100, quadratic
  decay), Wallet (hidden avg giving), Heat (scandal pressure), Grace (prestige
  currency), Temptation (0–100, the Adversary's foothold), Oratory (0–100,
  preaching skill), Buzz (−3..+3, Sunday momentum), the hidden Ledger, and the
  real count: lives / harmed.
- **Loop:** tap or let staff preach → tithes → buy generators/staff → spend on
  Ministry (good, costs forever) / Church (neutral) / Pastoral (greedy; income
  multipliers, heat, temptation) → survive heat → Ask Forgiveness (prestige) →
  Reckoning at year 50–65 or Retire from 25.
- **Sunday:** every 50 taps or 90 s. Three cards (no two same tone), no stat
  hints, one grapevine "tell". Roll = oratory/100 + buzz×0.04 + mood(tone) ± 0.25
  → flop / fine / hit → stamp reveal (pitchfork / seal / halo). Adversary can
  steal a hit at Temptation ≥ 30. Rare face-down "Off the cuff" card.
- **Events:** dilemmas (3-option moral forks, 21 of them, some late-life only),
  random scandals / blessings / exodus (Adversary), Soul Booms + Miracles.
- **Endings:** Fraud / Real Deal / Saint / Televangelist / Mediocrity. See
  DESIGN.md for exact thresholds. Skimming ≥ $500K personal net worth blocks
  Saint/Real Deal.

## Known gaps / where we are going

Nearest-term (Jeff's stated interests, roughly in priority):

1. **Playtest & balance.** Almost no human playthrough of the current build has
   finished a life. Bot sims were done on the early prototype only. Things to
   feel out: toast volume, Grace economy (perk costs 1–5), Oratory pacing
   (start 20, +1/Sunday, rusts 0.006/s above 10), Buzz swing, flop frequency at
   low Oratory, late-game ramp.
2. **Scene art.** Jeff still finds it only okay. Options discussed: AI-generated
   painted layers composited in the same positions, or a real artist. The SVG
   is structured by tier (`tier` 0–4 from capacity) so swapping in raster
   layers is feasible. Keep the poster palette if going that route.
3. **Prestige depth.** Spiritual Gifts exist; nothing yet makes a *second life*
   (New Game+) feel different beyond carried perks and a visible-Ledger toggle.
   Idea on the table: **The Other Side** — after a Fraud ending, play the rival
   (cult / shinier church across the highway); exodus events become your moves.
4. **Satellite Campus** (Church tab, unlocks with TV): literal multi-church.
   Proposed, not built.
5. **Shared leaderboard.** Needs a backend (Supabase/Cloudflare Worker, one
   table). Local Hall of Pastors already has the row shape (name, church,
   ending, souls, lost, lives, harmed, kept, years).
6. **Monetization.** Jeff's idea: free to play, then $1 after a few years.
   Proposed framing: "The Collection Plate comes around once" — a single $0.99
   forever-unlock pitched like seed faith. Optional cosmetic "Blessings Store".
   Hard rule we agreed: **never sell Grace, souls, or cash** — it would
   contradict the thesis.
7. **Mobile wrap** with Capacitor; native push for the notifications.
8. **Sound.** Nothing yet. A single organ chord that gets more expensive as you
   buy things was the joke on the table.

Smaller follow-ups:
- `DESIGN.md` "Sermons" section still lists the old visible-hint behaviour
  alongside the new gamble section; tidy.
- Save-version is 4; `load()` merges over `fresh()`, so adding fields is safe.
  Bump the version if you change semantics.
- Toasts parse Mail text by pattern; if you add new `post()` call sites, give
  them a `kind` and `from` so the toast titles stay clean.
- There is duplication between the footer "Ask forgiveness" and the Pastor tab
  one; fine for now.

## Gotchas learned the hard way

- **Windows + PowerShell + non-ASCII:** piping text through PowerShell mangled
  emoji and em-dashes twice (`??`, `Ã—`, `âˆ’`). Write files from Node with
  `fs.writeFileSync(..., 'utf8')` or use the editor; never `Set-Content` on
  these sources. `session-state/.../unmangle.cjs` was a one-off fixer.
- Files are mixed CRLF/LF; multi-line string replaces from scripts miss on
  CRLF files. Single-line replaces are safe.
- Svelte HMR can leave a stale engine instance (`np` vs. the one components
  hold) after editing `state.svelte.ts`; do a hard reload before trusting a
  test.
- The simulation **pauses while any modal is open** (a Sunday left open
  overnight once aged a run 1,800 years). Keep that invariant.
- Modal choices are inert for 600 ms after an *unprompted* popup to stop
  fast-tappers choosing by accident; modals that follow a click are live.

## Voice guide for new writing

Short sentences. Deadpan. Specific nouns (a beagle, a popcorn machine, four guys
named Josh). Every item has a public *blurb* and a *truth* line; the gap is the
joke. The good options are never preachy — they're quiet and usually cost
money. The bad options are tempting and funny, and the consequence lands a beat
later. Mrs. Alvarez, Ruth, the Joshes, Dale, Dwayne, Brother Sky, and the man in
the very good suit are recurring; feel free to reuse them.
