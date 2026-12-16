# Non-Prophet — Devil Mode ("The Other Side") Plan

> **Living plan.** Update the checkboxes (`[ ]` → `[x]`) and status notes as each phase ships.  
> Replaces the initial "Other Side" reskin with a genuinely distinct, asymmetric **Play as the Adversary** mode where you corrupt real #1 pastors pulled straight from the live Supabase Leaderboard.

---

## Core Fantasy & Loop

Instead of building another church and preaching sermons, you **are the man in the very good suit leaning on their fence**.

1. **Pick Your Mark (Live Leaderboard Bosses):**
   - On launch, fetch real finished churches from the **live Supabase Leaderboard** (`fetchLeaderboard`).
   - Show the **#1 Pastor** as the featured mark plus selectable friends/entries from the board (with curated AI fallback bosses if offline or board is empty).
   - **Read-only ghost:** Corrupting a friend's church never alters their real save or leaderboard entry — it spawns an AI opponent scaled to their real run stats!
   - **Boss Archetypes (from their actual ending):**
     - `saint` / `realdeal` → **🛡️ Tough Boss** (high Faith regen, strong Ministry armor, frequent **Rebukes** that push back your Temptation, harder to break, high prestige reward).
     - `televangelist` / `fraud` / `indicted` → **🔥 Juicy Mark** (massive Soul pool to siphon, lower Faith armor, easily baited into scandals and luxury spending).
     - `mediocrity` / other → **⚖️ Balanced Mark** (steady resistance, vulnerable to steady Exodus pressure).

2. **Different Verbs & Resources:**
   - **Primary Tap — `Whisper`:** Slip doubts into the pews → earns **Influence** (your spend currency), nudges target **Temptation** up, and siphons target souls into **🔱 Souls Claimed**.
   - **Target Meters (the opponent's state):**
     - **Target Souls Remaining** (starts from their leaderboard `souls`, scaled sensibly so runs feel exciting)
     - **Target Temptation (0–100%)** — hit **100%** for an instant **Hostile Takeover Victory**!
     - **Target Heat (0–100%)** — hit **100%** for an instant **Scandal Collapse Victory**!
     - **Target Faith (0–100%)** — high Faith slows your soul drain and lets the AI Pastor **Rebuke** you; driving Faith low accelerates soul siphoning!
   - **Contract Clock:** **10 game-years** (~10 min at `1×`, ~5 min at `2×` with Supporter speed toggle). Tight, punchy, arcade-strategy session!

3. **Temptation Shop (Spend Influence on Traps for *Their* Church):**
   - `catalog` — **Luxury Watch Catalog** (left on their desk: passive +Greed / +Heat/s)
   - `dale` — **Brother Dale's Crypto Pitch** (passive +Influence/s + occasional cash drain on target)
   - `reporter` — **Investigative Reporter** (camps on the steps: steady +Heat/s & −Faith/s)
   - `rival` — **Flashier Church Across the Highway** (passive soul siphon/s + flock drain)
   - `broker` — **Private Jet Broker** (spikes target Temptation/s + Heat/s)
   - `envelope` — **Smoky Envelope Runner** (auto-whispers/s — your "Staff" equivalent!)
   - `assessor` — **Tax Assessor Tip** (heavy +Heat/s, weakens Faith armor)
   - `docuseries` — **Streaming Docuseries Producer** (massive +Temptation/s, +Heat/s, +Souls Claimed/s)

4. **Active Exodus Strikes (The Events That Used to Hurt You!):**
   - 🎰 **Open a Casino Across the Highway** — big burst of Souls Claimed + Faith drop
   - 🧘 **Launch a Sunday "Yoga Gathering"** — chunks Target Faith + slows Faith regen
   - 🎙️ **Drop Episode 12 of the Exposé Podcast** — huge Heat spike + scandal burst
   - 🎸 **Poach the Four Joshes (Worship Band)** — massive Temptation + Soul siphon surge

5. **AI Pastor Counter-Moves (The Target Fights Back!):**
   - Periodically (every ~20–35s, faster for Saint/Real Deal bosses), the AI Pastor reacts:
     - **✋ Rebuke at the Fence** — knocks back Temptation (`−6` to `−12`) and briefly chills Influence gain.
     - **🍲 Soup Kitchen Blitz** — restores Target Faith and shaves Heat (`−8`).
     - **🙏 Revival Sunday** — bursts Target Faith upward (counter it with Yoga Gathering or Whispering!).
     - **😢 Tearful Apology** (Televangelists at high Heat) — drops Heat by 20 but spikes Temptation +12!

6. **Contract Endings & Leaderboard / Share Payoff:**
   - **🏆 Hostile Takeover (Victory):** Temptation or Heat reaches **100%** before Year 10.
   - **😈 Solid Quarter (Partial Win):** Contract ends at Year 10 with **≥ 30%** of target's souls claimed.
   - **⛪ Rebuked at the Fence (Defeat):** Target Pastor survives Year 10 with Faith intact and < 30% souls claimed.
   - Submits finished Devil Mode runs to Supabase (`other_side: true`) and generates a hilarious roast Share Card:
     > `🔱 Non-Prophet [Devil Mode] — Corrupted Pastor Dave's #1 church (The Glory Dome) in Year 6! Claimed 340K souls · Hostile Takeover`

---

## Implementation Phases

### Phase 1 — Isolated Devil Engine & Content (`src/game/devilContent.ts`, `src/game/devil.svelte.ts`) — ✅ DONE
- [x] Create `src/game/devilContent.ts`:
  - `DevilUpgrade` list (8 traps/generators with Influence costs, growth, effects, blurbs & satirical truths)
  - `ExodusStrike` list (4 active cooldown abilities: Casino, Yoga, Podcast Ep. 12, Poach the Joshes)
  - `PastorCounter` definitions & boss archetype modifiers (`saint`, `televangelist`, `balanced`)
  - Fallback AI boss targets + 3 Devil Contract endings (`devil_takeover`, `devil_quarter`, `devil_rebuked`)
- [x] Create `src/game/devil.svelte.ts`:
  - Separate localStorage save (`non-prophet-devil-save`) so Devil Mode never wipes or corrupts your ongoing Pastor save!
  - `startContract(target: DevilTarget)` — initializes 10-year contract, boss stats from leaderboard row
  - `tick(dt)` — Influence/s, Soul Claiming/s, Target Temptation/Heat/Faith dynamics, AI Pastor counter-move timer, win/loss detection
  - `whisper()` — main tap action (returns floating pop numbers, plays dark subtle cue)
  - `buyUpgrade(u)` and `fireStrike(strike)` — spends Influence, triggers `sound.buy()` / `sound.scandal()`
  - `finishContract(outcome)` — plays dark fanfare/funeral audio, logs to Hall/Supabase, opens Devil Reckoning modal
- [x] Verify Phase 1 with `npm run check`.

### Phase 2 — Target Picker & Devil Mode UI (`src/components/DevilMode.svelte`, `src/components/DevilTargetModal.svelte`)
- [ ] Build **Choose Your Mark** modal (`DevilTargetModal.svelte`):
  - Fetches live Supabase leaderboard rows (with fallback AI bosses)
  - Displays each mark's Name, Church, Souls, Ending, and Boss Difficulty badge (`🔥 Juicy Mark` / `🛡️ Tough Saint` / `⚖️ Balanced`)
  - Clicking a mark launches the 10-year Contract immediately
- [ ] Build **Devil Mode Screen** (`DevilMode.svelte`):
  - Crimson-obsidian header: **🔱 Souls Claimed**, **Influence** (+/s), Target's **Temptation / Heat / Faith** bars, Contract clock (`Year X / 10`), and `"← Back to Pastor Mode"` exit button (preserving your Pastor save!)
  - Target Sanctuary visual stage (shows target church's tier art + glowing Adversary at the fence + live counter-move toasts)
  - **`Whisper`** main button + **4 Active Exodus Strike** buttons directly below it (button never shifts!)
  - **Temptations Shop** tab (8 traps) + **Contract Feed** tab (live log of your schemes & the AI Pastor's counter-moves)
- [ ] Verify Phase 2 with `npm run check` & `npm run build`.

### Phase 3 — Endings, Share Card & Leaderboard Hook
- [ ] Build Devil Contract Reckoning modal (outcome, Souls Claimed, Years taken, Target broken or survived, **📋 Share Roast Card** button, **Pick Another Mark** button, **Return to Pastor Mode** button).
- [ ] Update `backend/supabase-schema.sql` & `src/game/leaderboard.ts` (add Devil endings if needed or map cleanly to `overlord`/`abandoned` + optional `target_name` / Devil roast share text).
- [ ] Add a dedicated **"😈 Devils"** (or **"Most Claimed"**) filter on **Pastor → Board** showing top Devil Mode runs!
- [ ] Verify live Supabase submission & `npm run check`.

### Phase 4 — Wire Entry Points, Clean Up Legacy Reskin & Ship
- [ ] Wire **Pastor → Profile ("Play The Other Side")** and **Reckoning ("🔱 Play The Other Side")** to open `DevilTargetModal` (and enter `DevilMode.svelte`) instead of restarting the normal church save.
- [ ] Keep **24K Gold Pitchfork** perk (`cosmetics.has('fork-gold')`) granting instant Devil Mode unlock + **−20% Exodus Strike cooldowns** (and Supporter `1×/2×` speed working in Devil Mode too!).
- [ ] Remove legacy `otherSide` church-poach clutter from normal `Pulpit.svelte` / `state.svelte.ts` so Normal Mode stays crisp and Devil Mode is a true standalone experience.
- [ ] Full playtest against both a Tough Saint boss and a Juicy Televangelist boss, update `HANDOFF.md` & `DESIGN.md`, commit, and push live to GitHub Pages.

---

## Notes & Constraints
- **Never touch or modify a friend's real save or leaderboard row** — targets are read-only ghost copies.
- **Never overwrite the player's active Pastor save** when entering Devil Mode (stored separately under `non-prophet-devil-save`, so you can jump in and out anytime!).
- **Reuse existing art (`public/art/tier0..4.jpg`), Web Audio engine (`src/game/sound.ts`), and Supabase client (`src/game/leaderboard.ts`)** so bundle size stays tiny and visual quality stays cohesive.
- **No stolen IP** — 100% original *Non-Prophet* characters and satire (Brother Dale, the Four Joshes, Mrs. Alvarez, the man in the very good suit).
