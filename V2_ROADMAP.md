# Non-Prophet — v2.0 Roadmap (Mobile Idle, Story Unlocks, Universal Satire, Dynamic Reckoning)

> **Living plan.** Update checkboxes (`[ ]` → `[x]`) as each phase ships.  
> Core principles locked with Jeff (Dec 16, 2026):
> - **Keep 100% of existing mechanics** — don't cut depth; unlock features progressively through story/career milestones so new players aren't overwhelmed.
> - **True multi-session mobile idle pacing** — keep the full career arc (designed for players to return over multiple sessions and genuinely value QoL IAPs), while eliminating the boring mid-game lull with stronger offline progression and chapter unlocks.
> - **Universal "Spiritual Empire" satire** — keep *Non-Prophet*, *Sanctuary*, *Souls*, *Halo*, and the warm community-center heart, while dropping Christianity-specific attacks/scripture citations so the target is universal charismatic prosperity empires (and safe for iOS/Android App Store guidelines).
> - **Truthful, dynamic Reckoning** — the Gatekeeper reads back *what you actually did* (never mentioning a jet, shelter, or scandal you didn't have).

---

## Phase 1 — Dynamic, Truthful Reckoning Biography
*Replace canned ending scripts with a real biography generated from the player's actual run.*

- [ ] Track `deeds` on `State` (`src/game/state.svelte.ts`):
  - `boughtToys: string[]` (which luxury items you actually purchased across the entire life, even across prestiges: `watch`, `parsonage`, `suvs`, `jet`, `yacht`)
  - `builtCommunity: string[]` (which real community programs you actually funded: `soup`, `pantry`, `shelter`, `recovery`, `childcare`, `counsel`, `clinic`, `scholarship`, `hospital`)
  - `notableChoices: string[]` (short deadpan memory tags recorded when you make memorable Dilemma/Inbox choices — e.g., `"turned down the developer to keep the pantry"`, `"signed the streaming docuseries"`, `"drove the kid to the hospital"`, `"funded Dale's garage seltzer"`)
  - `apologies: number`, `maxTier: number`, `skimmedPeak: number`, `poachedCount` / `trapsTriggered`
- [ ] Build `composeReckoningLines(s, ending, netWorth)` in `src/game/content.ts`:
  - Dynamically weaves in **only** the actual toys you bought (never says *"Nice jet"* unless you owned a jet!), the actual community programs you built, up to 2–3 real dilemma moments from your run, your real apology/scandal count, and whether you skimmed the housing allowance.
- [ ] Update `Modal.svelte` to display the dynamic Gatekeeper biography cleanly (for both full-life endings and early-loss endings).
- [ ] Verify with `npm run check` and test multiple ending profiles.

---

## Phase 2 — Universal "Spiritual Empire" Tone Pass
*Broaden the satire beyond Christianity to prosperity movements, wellness gurus, stadium awakenings, and tax-exempt empires — keeping the heart, punch, and App-Store safety.*

- [ ] Audit & generalize `src/game/content.ts`:
  - Replace real Bible chapter/verse citations (`Malachi 3:10`, `Luke 6:38`, `Romans 13:1`, `Matthew 24:36`, etc.) with original satirical readings/aphorisms (*"The Principle of Overflow, Ch. 4"*, *"The Sacred Ledger, §12"*, *"Law of Magnetic Abundance, p. 11"*, *"Ancient Wisdom (Citation Needed)"*).
  - Replace Christian-only proper nouns & references (`St. Peter` → **The Gatekeeper** / **The Final Audit**, `Easter` / `Christmas Eve` → **Spring Awakening** / **Winter Gala**, `Lutheran` → **the quiet fellowship across town**, `Bible` → **the Good Book / the Manifesto**, `Baptistry` → **The Renewal Pool**, `Christian beef jerky` → **artisanal blessed beef jerky**, `Jesus/Christ` specific phrasing if any).
  - Keep the beloved *Non-Prophet* name, *Sanctuary*, *Souls*, *Halo*, *Adversary*, *Flock/Congregation*, and warm community-work heart intact!
- [ ] Audit & update `src/components/Modal.svelte`, `Pastor.svelte`, `Header.svelte`, `Mail.svelte`, `Blessings.svelte`, and `src/game/devilContent.ts` (`Amen` / `Hallelujah` buttons → `So be it` / `Onward` / `Magnificent`, `St. Peter` → `The Gatekeeper`).
- [ ] Verify zero awkward phrasing remains and `npm run check` passes.

---

## Phase 3 — Story-Driven Progressive Feature Unlocks
*Keep every single mechanic we built, unlocked organically in 5 story chapters so minute 1 is crystal-clear and every new chapter feels exciting.*

- [ ] Add `chapter: number` (1..5) and `featuresUnlocked` helper to `src/game/state.svelte.ts` (legacy/mid-run saves auto-unlock all chapters matching their current progress so nobody loses access; New Game+ keeps everything unlocked!).
- [ ] **Chapter 1 — The Storefront (Start):**
  - Visible: Header (`Souls Saved`, `Collection`, `Congregation`, `Faith` bar only), Sanctuary, Preach button, **Build → Venue** (Folding Chairs + Move Up card).
- [ ] **Chapter 2 — Word Gets Out (18 members):**
  - Unlocks: **Outreach** subtab, **Heat** bar, and **Weekly Gatherings (Sermons)**. Celebratory chapter toast!
- [ ] **Chapter 3 — Finding Your Voice (32 members):**
  - Unlocks: **Oratory** bar, **Staff** subtab, and **Mail / Inbox** tab.
- [ ] **Chapter 4 — A Real Sanctuary (Tier 1 Venue or 45 members):**
  - Unlocks: **Spend** tab (*Community* vs. *Lifestyle*), **Flying Swoopers** (Dove & Elite Drone), and **Profile / Board / Blessings** tab (including Rebrand / Prestige).
- [ ] **Chapter 5 — The Spotlight (Tier 2 Venue, Heat ≥ 25, or Temptation ≥ 10):**
  - Unlocks: **The Adversary** leaning on the fence, **Pulpit Traps** (Hot Mic & Moment of Silence), and **Passing Scene Events** (VIP SUV, Ambush Reporter, Smoky Envelope).
- [ ] Verify smooth progression from brand-new save (`Reset`) through Chapter 5 with zero soft-locks.

---

## Phase 4 — Mobile Idle Retention Loop & Mid-Game Pacing
*Make coming back hours later feel awesome and keep Years 15–45 engaging without shortening the career into a throwaway 10-minute flash game.*

- [ ] Upgrade `offline()` in `src/game/state.svelte.ts`:
  - Raise offline cap from **2 hours → 8 hours** (with **Stained-Glass Prism Halo** boosting offline efficiency from `50% → 80%` and extending cap to **12 hours**!).
  - Award offline **Collection cash**, **Congregation growth** (up to current building cap), **Souls Saved**, and queue **1–2 waiting Inbox letters** so returning feels rich and alive.
  - Upgrade the *"While you were away"* modal in `Modal.svelte` to show the full breakdown (Cash + Members + Souls + Inbox letters waiting).
- [ ] Add **Mid-Game Career Milestones (Years 15–45)** — chapter beats & unlock escalations tied to Tier 2, Tier 3, and Tier 4 so the second half of a life keeps surprising the player instead of stalling.
- [ ] Verify with Monte Carlo simulation that active, hybrid-mobile (short sessions + offline returns), and greedy playstyles all feel well-paced.

---

## Phase 5 — Beef Up Devil Mode
*Give Devil Mode the same satirical narrative richness and live scene play as Normal Mode.*

- [ ] Add **8–10 Sinister Devil Dilemmas** (`src/game/devilContent.ts` + modal in `DevilMode.svelte`) that pop 2–3 times during a 10-year Contract (*"Their accountant wants to talk off the record..."*, *"A rival wellness influencer offers a joint livestream..."*, *"The zoning commissioner owes you a favor..."*).
- [ ] Add **Live Scene Counter-Play** in `DevilMode.svelte`:
  - Floating speech bubbles when the AI Pastor Rebukes you or opens a Soup Kitchen.
  - Swooping **"Golden Prayer / Volunteer"** orbs that drift toward the target church to heal their Faith — tap them to **intercept** before they land (stealing Influence + stopping the heal!).
- [ ] Verify with `npm run check`, `npm run build`, and live playtest, then update `HANDOFF.md` & `DESIGN.md`.
