# Non-Prophet — v2.0 Roadmap (Mobile Idle, Story Unlocks, Universal Satire, Dynamic Reckoning)

> **Living plan.** Update checkboxes (`[ ]` → `[x]`) as each phase ships.  
> Core principles locked with Jeff (Dec 16, 2026):
> - **Keep 100% of existing mechanics** — don't cut depth; unlock features progressively through story/career milestones so new players aren't overwhelmed.
> - **True multi-session mobile idle pacing** — keep the full career arc (designed for players to return over multiple sessions and genuinely value QoL IAPs), while eliminating the boring mid-game lull with stronger offline progression and chapter unlocks.
> - **Universal "Spiritual Empire" satire** — keep *Non-Prophet*, *Sanctuary*, *Souls*, *Halo*, and the warm community-center heart, while dropping Christianity-specific attacks/scripture citations so the target is universal charismatic prosperity empires (and safe for iOS/Android App Store guidelines).
> - **Truthful, dynamic Reckoning** — the Gatekeeper reads back *what you actually did* (never mentioning a jet, shelter, or scandal you didn't have).

---

## Phase 1 — Dynamic, Truthful Reckoning Biography ✅ DONE
*Replace canned ending scripts with a real biography generated from the player's actual run.*

- [x] Track `deeds` on `State` (`src/game/state.svelte.ts`):
  - `toys: string[]` (which luxury items you actually purchased across the entire life, even across prestiges: `watch`, `parsonage`, `suvs`, `jet`, `yacht`)
  - `community: string[]` (which real community programs you actually funded: `soup`, `pantry`, `shelter`, `recovery`, `childcare`, `counsel`, `clinic`, `scholarship`, `hospital`)
  - `choices: string[]` (short deadpan memory tags recorded when you make memorable Dilemma choices)
  - `apologies: number`, `maxTier: number`, `maxCut: number`
- [x] Build `composeReckoningLines(input)` in `src/game/content.ts`:
  - Dynamically weaves in **only** the actual toys you bought (never says *"Nice jet"* unless you owned a jet!), the actual community programs you built, up to 2 real dilemma moments from your run, your real apology/scandal count, and whether you skimmed the housing allowance.
- [x] Update `Modal.svelte` to display the dynamic Gatekeeper biography cleanly (for both full-life endings and early-loss endings).
- [x] Verify with `npm run check` and `npm run build` (0 errors, 0 warnings).

---

## Phase 2 — Universal "Spiritual Empire" Tone Pass ✅ DONE
*Broaden the satire beyond Christianity to prosperity movements, wellness gurus, stadium awakenings, and tax-exempt empires — keeping the heart, punch, and App-Store safety.*

- [x] Audit & generalize `src/game/content.ts`:
  - Replaced all 56 real Bible chapter/verse citations with original satirical universal prosperity principles (*"Law of Overflow, §4"*, *"The Multiplier Principle"*, *"Manifestation 101"*, *"The Golden Rule"*, etc.).
  - Replaced Christian-only proper nouns & references (`St. Peter` → **The Gatekeeper** / **The Final Audit**, `Easter` / `Christmas Eve` → **Spring Awakening** / **Winter Gala**, `Lutheran` → **quiet fellowship across town**, `Bible` → **ceremonial handbook / hardcover book**, `Baptistry` → **The Renewal Pool**, `Christian beef jerky` → **blessed artisan beef jerky**, `3:16` → **11:11**).
  - Kept the beloved *Non-Prophet* name, *Sanctuary*, *Souls*, *Halo*, *Adversary*, *Flock/Congregation*, and warm community-work heart intact!
- [x] Audit & update `src/components/Modal.svelte`, `Pastor.svelte`, `src/game/cosmetics.svelte.ts`, and `src/game/devilContent.ts` (`Amen` / `Hallelujah` / `Praise be` → `So be it` / `Onward` / `Magnificent` / `Back to work`, `St. Peter` → `The Gatekeeper`).
- [x] Verify zero awkward phrasing remains and `npm run check` passes.

---

## Phase 3 — Story-Driven Progressive Feature Unlocks ✅ DONE
*Keep every single mechanic we built, unlocked organically in 5 story chapters so minute 1 is crystal-clear and every new chapter feels exciting.*

- [x] Add `chapter: number` (1..5), `computeChapter()`, and chapter unlock getters to `src/game/state.svelte.ts` (legacy/mid-run saves auto-unlock matching chapters so nobody loses access; New Game+ keeps all 5 chapters unlocked!).
- [x] **Chapter 1 — The Storefront (Start):**
  - Visible: Header (`Souls Saved`, `Collection`, `Congregation`, `Faith` bar only), Sanctuary, Preach button, **Build → Venue** (Folding Chairs + Move Up card) + sleek chapter-goal banner.
- [x] **Chapter 2 — Word Gets Out (16 members or 2 Folding Chairs):**
  - Unlocks: **Outreach** subtab, **Heat** bar, and **Weekly Gatherings (Sermons)**. Celebratory chapter toast!
- [x] **Chapter 3 — Finding Your Voice (28 members, 4 chairs, or 75 taps):**
  - Unlocks: **Oratory** bar, **Staff** subtab, and **Mail / Inbox** tab.
- [x] **Chapter 4 — A Real Sanctuary (Tier 1 Venue or 40 members):**
  - Unlocks: **Spend** tab (*Ministry* vs. *Pastoral*), **Flying Swoopers** (Dove & Elite Drone), and **Pastor** tab (*Profile / Board / Blessings* + *Ask forgiveness*).
- [x] **Chapter 5 — The Spotlight (Tier 2 Venue, 120 members, Heat ≥ 25, or Temptation ≥ 10):**
  - Unlocks: **The Adversary** leaning on the fence (Temptation drift gated until Ch 5), **Pulpit Traps** (Hot Mic & Moment of Silence), and **Passing Scene Events** (VIP SUV, Ambush Reporter, Smoky Envelope).
- [x] Verified smooth progression from brand-new save through Chapter 5 with simulation and zero soft-locks.

---

## Phase 4 — Mobile Idle Retention Loop & Mid-Game Pacing ✅ DONE
*Make coming back hours later feel awesome and keep Years 15–45 engaging without shortening the career into a throwaway 10-minute flash game.*

- [x] Upgraded `offline()` in `src/game/state.svelte.ts`:
  - Raised offline cap from **2 hours → 8 hours** (with **Stained-Glass Prism Halo** boosting offline efficiency from `50% → 80%` and extending cap to **12 hours**!).
  - Awards offline **Collection cash** (plus personal skim if set), **Congregation growth** (up to current building cap), **Souls Saved**, and queues **1–2 waiting Inbox letters** so returning feels rich and alive.
  - Upgraded the *"While you were away"* modal in `Modal.svelte` to a clean 2×2 breakdown card (Collection + New Members + Souls Saved + Inbox Waiting).
- [x] Added **Mid-Game Career Crossroads (Years 15–48)** in `src/game/content.ts` (*The Franchise Offer*, *The Streaming Docuseries*, *The Center for Abundance*, *The Heritage Wing*, plus Year 44 & 48 aging beats) so the second half of a life stays engaging.
- [x] Verified pacing and offline economics via simulation + `npm run check` & `npm run build` (0 warnings).

---

## Phase 5 — Beef Up Devil Mode ✅ DONE
*Give Devil Mode the same satirical narrative richness and live scene play as Normal Mode.*

- [x] Added **9 Sinister Devil Dilemmas** (`DEVIL_DILEMMAS` in `src/game/devilContent.ts`, engine in `src/game/devil.svelte.ts`, tap-protected modal in `src/components/DevilMode.svelte`) that pop 2–3 times during a 10-year Contract (*The Nervous Accountant*, *The Wellness Collab*, *The Zoning Commissioner*, *The Leaked Group Chat*, *The 72-Hour Test Drive*, *The AV Tech's Password*, *The Corner Brunch Bistro*, *The Ghostwriter's Advance*, *The Restricted Mega-Gift*).
- [x] Added **Live Scene Counter-Play** in `src/game/devil.svelte.ts` & `src/components/DevilMode.svelte`:
  - Floating speech callouts over the target church whenever the AI Pastor Rebukes you, holds a Revival Sunday, opens a Soup Kitchen shift, or delivers a Tearful Apology.
  - Interceptable swooping **Golden Prayer Orbs** (`🕊️`) flying toward the target church to heal their Faith — tap mid-air to shatter them (+Influence, −6 Target Faith, +Temptation) before they land!
- [x] Verified with `npm run check` and `npm run build` (0 errors, 0 warnings); running full live browser playthrough next.
